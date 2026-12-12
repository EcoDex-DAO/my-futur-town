import { describe, expect, it } from "vitest";
import { newRoundabout } from "./roundabout";
import { calculateFleet, demandPerMinute, emptyTravelTimes, hourlyTransfers, nextTransfers, scheduledTravelTimes, stopDemandPerMinute } from "./fleet";

function model() {
  const data = newRoundabout();
  data.branches.forEach((branch, index) => {
    branch.volume = index === 0 ? "1200" : "0";
    branch.incomingProfile = { shares: ["100", ...Array(11).fill("")], source: "hypothèse" };
    branch.movements = Object.fromEntries(data.branches.filter((other) => other.id !== branch.id).map((other, i) => [other.id, i === 0 ? "100" : "0"]));
    branch.outgoingCapture = { rate: "50", source: "hypothèse" };
  });
  data.captureModes = { peoplePerCar: "2", bus: "50", bike: "0", walking: "0" };
  return data;
}

describe("demande pour la flotte", () => {
  it("répartit la captation et les parts modales uniformément puis décale la marche", () => {
    const data = model();
    expect(demandPerMinute(data)[0]).toBe(5);
    expect(demandPerMinute(data)[120]).toBe(0);
    expect(stopDemandPerMinute(data).slice(0, 4)).toEqual([null, null, null, 5]);
    expect(stopDemandPerMinute(data)[122]).toBe(5);
    expect(stopDemandPerMinute(data)[123]).toBe(0);
  });
  it("décale le flux selon la marche saisie, y compris les fractions de minute", () => {
    const data = model();
    expect(stopDemandPerMinute(data, 0)[0]).toBe(5);
    expect(stopDemandPerMinute(data, 3.5)[3]).toBeNull();
    expect(stopDemandPerMinute(data, 3.5)[4]).toBe(5);
    expect(stopDemandPerMinute(data, 3.5)[123]).toBe(2.5);
    expect(stopDemandPerMinute(data, NaN)[10]).toBeNull();
  });
  it("distingue inconnue et zéro sans changer les données", () => {
    const data = model();
    data.branches[0].incomingProfile = undefined;
    const before = JSON.stringify(data);
    expect(demandPerMinute(data)[0]).toBeNull();
    expect(JSON.stringify(data)).toBe(before);
    data.captureModes!.bus = "0";
    expect(demandPerMinute(data)[0]).toBe(0);
  });
});


describe("départs et cycles", () => {
  it("compte chaque course une fois par heure, ligne et sens", () => {
    const one = { departureSeconds: 8 * 3600 + 60, walkSeconds: 0, label: "a", line: "1", lineId: "1", directionId: "0", headsign: "Nord", tripId: "x", serviceDate: "jour" };
    expect(hourlyTransfers([one, { ...one }, { ...one, tripId: "y" }, { ...one, tripId: "z", directionId: "1", headsign: "Sud" }, { ...one, tripId: "autre", departureSeconds: 9 * 3600 }], 8)).toEqual([
      { line: "1", direction: "Nord", count: 2 }, { line: "1", direction: "Sud", count: 1 },
    ]);
    expect(hourlyTransfers([{ ...one, directionId: "" }, { ...one, tripId: "z", directionId: "", headsign: "Sud" }], 8)).toHaveLength(2);
  });
  it("retient le prochain passage accessible après la marche, par ligne et sens", () => {
    const transfers = [
      { departureSeconds: 100, walkSeconds: 20, label: "A vers nord" },
      { departureSeconds: 119, walkSeconds: 20, label: "A vers nord" },
      { departureSeconds: 140, walkSeconds: 20, label: "A vers nord" },
      { departureSeconds: 130, walkSeconds: 20, label: "A vers nord" },
      { departureSeconds: 125, walkSeconds: 10, label: "A vers sud" },
    ];
    expect(nextTransfers(transfers, 100).map((item) => item.departureSeconds)).toEqual([125, 130]);
  });
  it("retient la dernière minute compatible, regroupe et compte les places sans affectation par ligne", () => {
    const times = emptyTravelTimes(); times.outbound.fill(10); times.inbound.fill(15);
    const result = calculateFleet([
      { departureSeconds: 8 * 3600, walkSeconds: 120, label: "A" },
      { departureSeconds: 8 * 3600, walkSeconds: 120, label: "B" },
      { departureSeconds: 8 * 3600 + 600, walkSeconds: 120, label: "C" },
    ], times, 3, 5, Array(1440).fill(0.5));
    expect(result.departures.map((d) => d.minute)).toEqual([465, 475]);
    expect(result.departures.map((d) => d.seats)).toEqual([null, 5]);
    expect(result.departures.map((d) => d.seatsUpperBound)).toEqual([null, null]);
    expect(result.departures[0].cycleSeconds).toBe(1518);
    expect(result.departures[0].transfers).toEqual(["A", "B"]);
    expect(result.inDayConcurrent).toBe(2);
    expect(result.vehicles).toBe(2);
  });
  it("prend en compte une correspondance après minuit sans inventer le retour du lendemain", () => {
    const times = emptyTravelTimes(); times.outbound.fill(10); times.inbound.fill(15);
    const result = calculateFleet([{ departureSeconds: 86400 + 5 * 60, walkSeconds: 0, label: "A" }], times, 0, 0, Array(1440).fill(1));
    expect(result.departures[0].minute).toBe(1435);
    expect(result.departures[0].cycleSeconds).toBeNull();
    expect(result.vehicles).toBeNull();
    expect(result.inDayConcurrent).toBeNull();
  });
  it("ne compte pas deux fois un véhicule disponible à la limite du cycle", () => {
    const times = emptyTravelTimes(); times.outbound.fill(0); times.inbound.fill(1.7);
    const transfers = [120, 240].map((departureSeconds) => ({ departureSeconds, walkSeconds: 0, label: "A" }));
    const result = calculateFleet(transfers, times, 0, 0, Array(1440).fill(1));
    expect(result.departures.map((d) => d.cycleSeconds)).toEqual([120, 120]);
    expect(result.inDayConcurrent).toBe(1);
    expect(result.vehicles).toBe(1);
  });
  it("compte au moins un bus pour un départ même si le cycle indiqué est nul", () => {
    const times = emptyTravelTimes(); times.outbound.fill(0); times.inbound.fill(0);
    const result = calculateFleet([{ departureSeconds: 120, walkSeconds: 0, label: "A" }], times, 0, 0, Array(1440).fill(0), 0);
    expect(result.inDayConcurrent).toBe(1);
  });
  it("calcule les bus des cycles connus même si une correspondance est impossible", () => {
    const times = emptyTravelTimes(); times.outbound.fill(10); times.inbound.fill(15);
    const transfers = [300, 1200, 1800].map((departureSeconds) => ({ departureSeconds, walkSeconds: 0, label: "A" }));
    const result = calculateFleet(transfers, times, 0, 0, Array(1440).fill(1));
    expect(result.unmatched).toBe(1);
    expect(result.vehicles).toBe(2);
    expect(result.inDayConcurrent).toBeNull();
  });
  it("ne compte que les cycles aux durées complètes lorsque le retour manque", () => {
    const times = emptyTravelTimes(); times.outbound.fill(0); times.inbound[0] = 15;
    const transfers = [600, 2400].map((departureSeconds) => ({ departureSeconds, walkSeconds: 0, label: "A" }));
    const result = calculateFleet(transfers, times, 0, 0, Array(1440).fill(1));
    expect(result.departures.map((item) => item.cycleSeconds)).toEqual([918, null]);
    expect(result.vehicles).toBe(1);
  });
  it("choisit la durée retour après les 18 secondes de déchargement", () => {
    const times = emptyTravelTimes(); times.outbound.fill(0.8); times.inbound.fill(2);
    times.inbound[1] = 5;
    const result = calculateFleet([{ departureSeconds: 1800, walkSeconds: 0, label: "A" }], times, 0, 1, Array(1440).fill(1));
    expect(result.departures[0].minute).toBe(29);
    expect(result.departures[0].cycleSeconds).toBe(366);
  });
  it("utilise le temps de chargement fourni et conserve les départs si ce temps est inconnu", () => {
    const times = emptyTravelTimes(); times.outbound.fill(0); times.inbound.fill(2);
    const transfers = [{ departureSeconds: 1800, walkSeconds: 0, label: "A" }];
    expect(calculateFleet(transfers, times, 0, 0, Array(1440).fill(1), 30).departures[0].cycleSeconds).toBe(150);
    const unknown = calculateFleet(transfers, times, 0, 0, Array(1440).fill(1), null);
    expect(unknown.departures[0].minute).toBe(30);
    expect(unknown.inDayConcurrent).toBeNull();
  });
  it("affiche les départs connus sans inventer les passagers ou la flotte si le calendrier est incomplet", () => {
    const times = emptyTravelTimes(); times.outbound.fill(0); times.inbound.fill(2);
    const transfers = [1800, 2400].map((departureSeconds) => ({ departureSeconds, walkSeconds: 0, label: "A" }));
    const result = calculateFleet(transfers, times, 0, 0, Array(1440).fill(1), 18, false);
    expect(result.departures.map((departure) => departure.minute)).toEqual([30, 40]);
    expect(result.departures.map((departure) => departure.seats)).toEqual([null, null]);
    expect(result.departures.map((departure) => departure.seatsUpperBound)).toEqual([null, null]);
    expect(result.inDayConcurrent).toBeNull();
  });
  it("regroupe des correspondances à des minutes différentes dans une fenêtre commune", () => {
    const times = emptyTravelTimes(); times.outbound.fill(10); times.inbound.fill(15);
    const transfers = [0, 120].map((offset, index) => ({ departureSeconds: 8 * 3600 + offset, walkSeconds: 120, label: `Ligne ${index + 1}` }));
    const result = calculateFleet(transfers, times, 3, 5, Array(1440).fill(1));
    expect(result.departures).toHaveLength(1);
    expect(result.departures[0].minute).toBe(465);
    expect(result.departures[0].connections).toEqual(transfers);
    for (const transfer of result.departures[0].connections) {
      const wait = transfer.departureSeconds - result.departures[0].minute * 60 - 10 * 60 - transfer.walkSeconds;
      expect(wait).toBeGreaterThanOrEqual(180); expect(wait).toBeLessThanOrEqual(300);
    }
  });
  it("sépare les correspondances lorsqu’aucune minute ne peut toutes les couvrir", () => {
    const times = emptyTravelTimes(); times.outbound.fill(10); times.inbound.fill(15);
    const transfers = [0, 120, 240].map((offset, index) => ({ departureSeconds: 8 * 3600 + offset, walkSeconds: 120, label: `Ligne ${index + 1}` }));
    const result = calculateFleet(transfers, times, 3, 5, Array(1440).fill(1));
    expect(result.departures).toHaveLength(2);
    expect(result.departures.flatMap((item) => item.connections).map((item) => item.label).sort()).toEqual(["Ligne 1", "Ligne 2", "Ligne 3"]);
    for (const departure of result.departures) for (const transfer of departure.connections) {
      const wait = transfer.departureSeconds - departure.minute * 60 - 10 * 60 - transfer.walkSeconds;
      expect(wait).toBeGreaterThanOrEqual(180); expect(wait).toBeLessThanOrEqual(300);
    }
  });
  it("cale les passages rares avec les fréquents tout en couvrant chaque course", () => {
    const times = emptyTravelTimes(); times.outbound.fill(0); times.inbound.fill(0);
    const frequent = Array.from({ length: 10 }, (_, index) => ({ departureSeconds: (8 * 60 + 2 + 6 * index) * 60, walkSeconds: 0, label: "Fréquente", lineId: "F", tripId: `F${index}` }));
    const rare = [5, 47].map((minute, index) => ({ departureSeconds: (8 * 60 + minute) * 60, walkSeconds: 0, label: "Rare", lineId: "R", tripId: `R${index}` }));
    const result = calculateFleet([...frequent, ...rare], times, 0, 3, Array(1440).fill(1));
    expect(result.departures).toHaveLength(10);
    expect(result.departures.flatMap((departure) => departure.connections)).toHaveLength(12);
    for (const id of ["R0", "R1"]) expect(result.departures.some((departure) => departure.connections.some((item) => item.tripId === id) && departure.connections.some((item) => item.lineId === "F"))).toBe(true);
  });
  it("conserve un passage rare même sans fenêtre commune avec la ligne fréquente", () => {
    const times = emptyTravelTimes(); times.outbound.fill(0); times.inbound.fill(0);
    const transfers = [
      { departureSeconds: 8 * 3600, walkSeconds: 0, label: "Fréquente", lineId: "F" },
      { departureSeconds: 8 * 3600 + 300, walkSeconds: 0, label: "Fréquente", lineId: "F" },
      { departureSeconds: 8 * 3600 + 600, walkSeconds: 0, label: "Rare", lineId: "R" },
    ];
    const result = calculateFleet(transfers, times, 0, 0, Array(1440).fill(1));
    expect(result.departures).toHaveLength(3);
    expect(result.departures.flatMap((departure) => departure.connections)).toHaveLength(3);
  });
  it("ne donne aucune borne lorsque le flux de l’intervalle est inconnu", () => {
    const times = emptyTravelTimes(); times.outbound.fill(0); times.inbound.fill(2);
    const arrivals: (number | null)[] = Array(1440).fill(1); arrivals[35] = null;
    const transfers = [1800, 2400].map((departureSeconds) => ({ departureSeconds, walkSeconds: 0, label: "A" }));
    const result = calculateFleet(transfers, times, 0, 0, arrivals, 18, false);
    expect(result.departures[1].seatsUpperBound).toBeNull();
  });
  it("conserve un seul cycle traversant deux tranches routières", () => {
    const times = emptyTravelTimes(); times.outbound.fill(0); times.inbound.fill(2.8);
    const result = calculateFleet([7140, 7260].map((departureSeconds) => ({ departureSeconds, walkSeconds: 0, label: "A" })), times, 0, 0, Array(1440).fill(1));
    expect(result.departures.map((d) => d.minute)).toEqual([119, 121]);
    expect(result.departures[1].seats).toBe(2);
    expect(result.inDayConcurrent).toBe(2);
  });
  it("signale une correspondance du lendemain si les durées manquent", () => {
    const result = calculateFleet([{ departureSeconds: 86400 + 300, walkSeconds: 0, label: "A" }], emptyTravelTimes(), 0, 5, Array(1440).fill(1));
    expect(result.unknown).toBe(1);
    expect(result.inDayConcurrent).toBeNull();
  });
  it("calcule un départ connu même si le retour manque", () => {
    const times = emptyTravelTimes(); times.outbound[16] = 10;
    const result = calculateFleet([{ departureSeconds: 8 * 3600 + 1200, walkSeconds: 0, label: "A" }], times, 0, 5, Array(1440).fill(1));
    expect(result.departures[0].minute).toBe(490);
    expect(result.departures[0].cycleSeconds).toBeNull();
    expect(result.vehicles).toBeNull();
  });
  it("laisse les résultats inconnus sans temps et respecte le zéro renseigné", () => {
    const times = emptyTravelTimes();
    const transfer = [{ departureSeconds: 600, walkSeconds: 0, label: "A" }];
    expect(calculateFleet(transfer, times, 0, 0, Array(1440).fill(0)).vehicles).toBeNull();
    times.outbound.fill(0); times.inbound.fill(0);
    const result = calculateFleet(transfer, times, 0, 0, Array(1440).fill(0));
    expect(result.departures[0].minute).toBe(10);
    expect(result.departures[0].cycleSeconds).toBe(18);
  });
});


describe("durées SIBRA", () => {
  it("moyenne les courses et estime les demi-heures sans course à partir des durées voisines", () => {
    const route = { lineId: "L", variantId: "V", from: { id: "A" }, to: { id: "B" } } as import("./destination-routes").DirectRoute;
    const trip = (id: string, start: number, duration: number) => ({ id, lineId: "L", variantId: "V", directionId: "0", serviceId: "S", stops: [{ stopId: "A", arrival: start, departure: start, progress: 0 }, { stopId: "B", arrival: start + duration, departure: start + duration, progress: 1 }] });
    const schedule: import("../bus/shared/bus-simulation").Schedule = { metadata: { validFrom: "2026-01-01", validTo: "2026-01-02", timeZone: "Europe/Paris" }, serviceDates: { "2026-01-01": ["S"], "2026-01-02": ["S"] }, trips: [trip("a", 28800, 600), trip("b", 29400, 900), trip("c", 32400, 1350)] };
    const times = scheduledTravelTimes(schedule, "2026-01-02", route);
    expect(times[16]).toBe(12.5);
    expect(times[17]).toBe(17.5);
    expect(times[0]).toBe(12.5);
    expect(times[47]).toBe(22.5);
    delete schedule.serviceDates["2026-01-01"];
    expect(scheduledTravelTimes(schedule, "2026-01-02", route)[16]).toBe(12.5);
  });
});
