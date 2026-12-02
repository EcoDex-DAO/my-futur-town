import { describe, expect, it } from "vitest";
import { newTrafficRoad, readTraffic, saveTraffic, trafficKey, trafficNumber } from "./traffic-store";
import { calculateTrafficMinutes } from "./traffic-profile";

function storage(initial: Record<string, string> = {}): Storage {
  const values = new Map(Object.entries(initial));
  return { get length() { return values.size; }, clear: () => values.clear(), getItem: (key) => values.get(key) ?? null, key: (index) => [...values.keys()][index] ?? null, removeItem: (key) => { values.delete(key); }, setItem: (key, value) => { values.set(key, value); } };
}

describe("trafic par projet", () => {
  it("conserve sens, jours et origines/destinations indépendants", () => {
    const road = newTrafficRoad("segment", "Rue");
    road.directions.forward.lundi.volume = "0";
    road.directions.forward.lundi.origin = "annecy";
    road.directions.forward.lundi.destination = "outside";
    road.directions.forward.lundi.profile[0] = "10";
    expect(road.directions.forward.mardi.profile[0]).toBe("4");
    expect(road.directions.reverse.lundi.profile[0]).toBe("4");
    expect(road.directions.reverse.lundi.volume).toBe("");
    expect(road.directions.reverse.lundi.origin).toBe("unknown");
    expect(road.directions.forward.lundi.destination).toBe("outside");
    expect(calculateTrafficMinutes(trafficNumber(road.directions.forward.lundi.volume), road.directions.forward.lundi.profile.map(Number)).status).toBe("invalid");
  });
  it("isole les projets et préserve les anciens stockages", () => {
    const local = storage({ "mft-tresums-projects-v1": "anciens projets", "mft-access-reference-v1:p": "anciens accès" });
    expect(readTraffic(null)).toEqual({ version: 1, roads: [] });
    const raw = saveTraffic(local, trafficKey("p"), null, { version: 1, roads: [newTrafficRoad("a", "Rue")] });
    expect(readTraffic(raw).roads).toHaveLength(1);
    expect(local.getItem(trafficKey("other"))).toBeNull();
    expect(local.getItem("mft-tresums-projects-v1")).toBe("anciens projets");
    expect(local.getItem("mft-access-reference-v1:p")).toBe("anciens accès");
  });
  it("conserve les tronçons séparément sans déduire un nombre de trajets", () => {
    const first = newTrafficRoad("a", "Rue A"), second = newTrafficRoad("b", "Rue B");
    first.directions.forward.lundi.volume = "100";
    second.directions.forward.lundi.volume = "100";
    const restored = readTraffic(JSON.stringify({ version: 1, roads: [first, second] }));
    expect(restored.roads.map((road) => road.directions.forward.lundi.volume)).toEqual(["100", "100"]);
    expect(Object.keys(restored).sort()).toEqual(["roads", "version"]);
  });
  it("refuse les conflits et erreurs de stockage sans écraser", () => {
    const local = storage({ [trafficKey("p")]: "valeur concurrente" });
    expect(() => saveTraffic(local, trafficKey("p"), null, { version: 1, roads: [] })).toThrow("Conflit");
    expect(local.getItem(trafficKey("p"))).toBe("valeur concurrente");
    local.setItem = () => { throw Error("quota"); };
    expect(() => saveTraffic(local, trafficKey("p"), "valeur concurrente", { version: 1, roads: [] })).toThrow("quota");
    local.getItem = () => { throw Error("lecture interdite"); };
    expect(() => saveTraffic(local, trafficKey("p"), null, { version: 1, roads: [] })).toThrow("lecture interdite");
    expect(() => readTraffic('{"version":2,"roads":[]}')).toThrow();
  });
});

describe("sens de référence du tronçon", () => {
  it("conserve l'orientation choisie sans toucher aux données de trafic", () => {
    const road = newTrafficRoad("a", "Rue", "reverse");
    road.directions.forward.lundi.volume = "123";
    const restored = readTraffic(JSON.stringify({ version: 1, roads: [road] }));
    expect(restored.roads[0].orientation).toBe("reverse");
    expect(restored.roads[0].directions.forward.lundi.volume).toBe("123");
  });
  it("accepte les anciens tronçons sans orientation et refuse une valeur inconnue", () => {
    const road = newTrafficRoad("a", "Rue");
    delete road.orientation;
    expect(readTraffic(JSON.stringify({ version: 1, roads: [road] })).roads[0].orientation).toBeUndefined();
    expect(() => readTraffic(JSON.stringify({ version: 1, roads: [{ ...road, orientation: "other" }] }))).toThrow();
  });
});
