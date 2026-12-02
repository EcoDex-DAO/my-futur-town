import { initialTrafficProfiles, TRAFFIC_DAYS, type TrafficDay } from "./traffic-profile";

export const trafficKey = (projectId: string) => `mft-traffic-v1:${projectId}`;
export const DIRECTIONS = ["forward", "reverse"] as const;
export type TrafficDirection = typeof DIRECTIONS[number];
export const PLACES = ["unknown", "annecy", "outskirts", "outside"] as const;
export type TrafficPlace = typeof PLACES[number];
export type TrafficDayData = {
  volume: string; date: string; dayType: string; modes: string; source: string;
  provenance: "unknown" | "assumption" | "estimate" | "measurement";
  unit: string; profile: string[]; origin: TrafficPlace; destination: TrafficPlace;
  throughByCar: "unknown" | "yes" | "no";
};
export type TrafficRoad = { id: string; name: string; orientation?: TrafficDirection; directions: Record<TrafficDirection, Record<TrafficDay, TrafficDayData>> };
export type TrafficStore = { version: 1; roads: TrafficRoad[] };

export function newTrafficRoad(id: string, name: string, orientation: TrafficDirection = "forward"): TrafficRoad {
  const directions = Object.fromEntries(DIRECTIONS.map((direction) => {
    const profiles = initialTrafficProfiles();
    return [direction, Object.fromEntries(TRAFFIC_DAYS.map((day) => [day, {
      volume: "", date: "", dayType: day, modes: "", source: "", provenance: "unknown",
      unit: "véhicules/jour", profile: profiles[day].map(String), origin: "unknown", destination: "unknown", throughByCar: "unknown",
    }]))];
  })) as TrafficRoad["directions"];
  return { id, name, orientation, directions };
}

export function readTraffic(raw: string | null): TrafficStore {
  if (raw === null) return { version: 1, roads: [] };
  const value = JSON.parse(raw) as TrafficStore;
  if (!value || value.version !== 1 || !Array.isArray(value.roads)) throw Error("Données de trafic incompatibles");
  const valid = value.roads.every((road) => road && typeof road.id === "string" && !!road.id && typeof road.name === "string" && (road.orientation === undefined || DIRECTIONS.includes(road.orientation)) && DIRECTIONS.every((direction) => TRAFFIC_DAYS.every((day) => {
    const entry = road.directions?.[direction]?.[day];
    return entry && [entry.volume, entry.date, entry.dayType, entry.modes, entry.source, entry.unit].every((v) => typeof v === "string") && ["unknown", "assumption", "estimate", "measurement"].includes(entry.provenance) && PLACES.includes(entry.origin) && PLACES.includes(entry.destination) && ["unknown", "yes", "no"].includes(entry.throughByCar) && Array.isArray(entry.profile) && entry.profile.length === 6 && entry.profile.every((v) => typeof v === "string");
  })));
  if (!valid || new Set(value.roads.map((road) => road.id)).size !== value.roads.length) throw Error("Données de trafic incompatibles");
  return value;
}

export function saveTraffic(storage: Storage, key: string, snapshot: string | null, store: TrafficStore): string {
  const raw = JSON.stringify(store);
  readTraffic(raw);
  if (storage.getItem(key) !== snapshot) throw Error("Conflit entre onglets");
  storage.setItem(key, raw);
  return raw;
}

/** Empty input is unknown; malformed numbers remain invalid. */
export function trafficNumber(value: string): number | null {
  if (!value.trim()) return null;
  return Number(value);
}
