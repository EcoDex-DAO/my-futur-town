import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { Schedule, ScheduleStop, ScheduleTrip } from "../bus/shared/bus-simulation";
import type { SibraData } from "../bus/shared/sibra";
import { directRoutes, type DirectRoute } from "./destination-routes";
import { connectionOptions, findConnections, groupConnectionLines, selectedTransferDepartures } from "./connections";

const origin = { id: "A", name: "Pôle", coordinates: [6, 45] as [number, number] };
const station = { id: "B", name: "Gare", coordinates: [6.01, 45] as [number, number] };
const nearby = { id: "C", name: "Quai voisin", coordinates: [6.0105, 45] as [number, number] };
const stop = (stopId: string, time: number): ScheduleStop => ({ stopId, arrival: time, departure: time, progress: 0 });
const trip = (id: string, lineId: string, variantId: string, serviceId: string, stops: ScheduleStop[]): ScheduleTrip => ({ id, lineId, variantId, serviceId, directionId: "0", stops });
const route = { lineId: "p", variantId: "aller", from: origin, to: station } as DirectRoute;
const network = { lines: [{ id: "m", shortName: "M", variants: [{ id: "direction", headsign: "Centre", stops: [station, nearby, origin] }] }] } as SibraData;
const dates = { "2026-12-03": ["s"], "2026-12-04": ["s"], "2026-12-05": ["s"] };
const schedule = (trips: ScheduleTrip[], serviceDates = dates): Schedule => ({ metadata: { validFrom: "2026-12-03", validTo: "2026-12-05", timeZone: "Europe/Paris" }, serviceDates, trips });
const option = connectionOptions(network, station.coordinates, 5, 5)[0];

describe("correspondances entre courses existantes", () => {
  it("regroupe tous les sens d’une ligne et reprend les anciens choix par variante", () => {
    const reverse = { ...option, id: "m|retour", variantId: "retour", headsign: "Retour" };
    const other = { ...option, id: "n|aller", lineId: "n", line: "N" };
    const grouped = groupConnectionLines([option, reverse, other], [option.id]);
    expect(grouped.lines).toHaveLength(2);
    expect(grouped.lines[0].options.map((item) => item.variantId)).toEqual(["direction", "retour"]);
    expect(grouped.selectedLineIds).toEqual(["m"]);
    expect(groupConnectionLines([option, reverse, other], ["line:m"]).selectedLineIds).toEqual(["m"]);
    expect(groupConnectionLines([other], ["line:m"]).unavailableIds).toEqual(["line:m"]);
  });
  it("retient le premier départ avec au moins deux minutes après la marche", () => {
    const data = schedule([
      trip("aller", "p", "aller", "s", [stop("A", 3500), stop("B", 3600)]),
      trip("trop-tot", "m", "direction", "s", [stop("B", 3719), stop("A", 4000)]),
      trip("juste", "m", "direction", "s", [stop("B", 3720), stop("A", 4000)]),
    ]);
    const { rows } = findConnections(data, "2026-12-04", route, option, 5);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ arrival: 3600, connectingDeparture: 3720, walkSeconds: 0, waitSeconds: 120 });
  });
  it("ajoute la marche entre quais avant la marge", () => {
    const onlyNearby = { ...option, stops: [nearby] };
    const data = schedule([trip("aller", "p", "aller", "s", [stop("A", 3500), stop("B", 3600)]), trip("r1", "m", "direction", "s", [stop("C", 3740), stop("A", 4000)]), trip("r2", "m", "direction", "s", [stop("C", 3780), stop("A", 4000)])]);
    const result = findConnections(data, "2026-12-04", route, onlyNearby, 5);
    expect(result.rows[0].connectingDeparture).toBe(3780);
    expect(result.rows[0].waitSeconds).toBeGreaterThanOrEqual(120);
  });
  it("utilise les services de la veille et du lendemain et signale les calendriers manquants", () => {
    const data = schedule([trip("nuit", "p", "aller", "s", [stop("A", 1700), stop("B", 1900)]), trip("apres-minuit", "m", "direction", "s", [stop("B", 88200), stop("A", 89000)])]);
    const result = findConnections(data, "2026-12-04", route, option, 5);
    expect(result.rows[0].connectingDeparture).toBe(88200);
    expect(findConnections({ ...data, serviceDates: { "2026-12-04": ["s"] } }, "2026-12-04", route, option, 5).incompleteCalendar).toBe(true);
  });
  it("conserve les passages après minuit du service choisi et du lendemain", () => {
    const data = schedule([
      trip("nuit", "m", "direction", "s1", [stop("B", 86700), stop("A", 87000)]),
      trip("lendemain", "m", "direction", "s2", [stop("B", 600), stop("A", 900)]),
    ], { "2026-12-03": [], "2026-12-04": ["s1"], "2026-12-05": ["s2"] });
    const result = selectedTransferDepartures(data, "2026-12-04", route, [option], 5);
    expect(result.complete).toBe(true);
    expect(result.transfers.map((item) => item.departureSeconds)).toEqual([86700, 87000]);
    expect(result.transfers.map((item) => [item.tripId, item.serviceDate])).toEqual([["nuit", "2026-12-04"], ["lendemain", "2026-12-05"]]);
    delete data.serviceDates["2026-12-05"];
    expect(selectedTransferDepartures(data, "2026-12-04", route, [option], 5).complete).toBe(false);
  });
  it("ne prend ni le même bus ni une ligne ou direction différente", () => {
    const same = { ...route, lineId: "m", variantId: "direction" };
    const data = schedule([trip("meme", "m", "direction", "s", [stop("A", 3500), stop("B", 3600), stop("B", 3800), stop("A", 4000)]), trip("autre", "m", "autre-sens", "s", [stop("B", 3800), stop("A", 4000)])], { "2026-12-03": [], "2026-12-04": ["s"], "2026-12-05": [] });
    expect(findConnections(data, "2026-12-04", same, option, 5).rows[0].connectingDeparture).toBeNull();
  });
  it("associe les courses du jeu local et respecte la marge pour chaque départ trouvé", () => {
    const realNetwork = JSON.parse(readFileSync("public/data/sibra.json", "utf8")) as SibraData;
    const realSchedule = JSON.parse(readFileSync("public/data/sibra-schedule.json", "utf8")) as Schedule;
    const destination: [number, number] = [6.12157, 45.90108];
    const selected = directRoutes(realNetwork, realSchedule, "2026-11-18", [6.1305, 45.8959], destination, 5, 5)[0];
    const options = connectionOptions(realNetwork, destination, 5, 5).filter((item) => item.lineId !== selected.lineId);
    const results = options.map((item) => findConnections(realSchedule, "2026-11-18", selected, item, 5));
    const matched = results.flatMap((result) => result.rows).filter((row) => row.connectingDeparture !== null);
    expect(matched.length).toBeGreaterThan(0);
    expect(matched.every((row) => row.waitSeconds !== null && row.waitSeconds >= 120)).toBe(true);
  });
});
