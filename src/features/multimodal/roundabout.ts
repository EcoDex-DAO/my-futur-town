import { initialTrafficProfiles, TRAFFIC_DAYS, TRAFFIC_INTERVALS, type TrafficDay } from "./traffic-profile";

export const USERS = ["travail", "études", "loisirs", "transit", "résidents", "inconnu"] as const;
export type UserKind = typeof USERS[number];
export type Branch = {
  id: string; name: string; volume: string; source: string; period: string;
  users: Record<UserKind, string>; destinations: Record<string, string>;
  profiles: Record<UserKind, Record<TrafficDay, string[]>>;
};
export type Roundabout = { version: 1; branches: Branch[]; initialOccupancy: string };
export const roundaboutKey = (projectId: string) => `mft-roundabout-v1:${projectId}`;
/** A separate namespace prevents collisions with any user project identifier. */
export const ROUNDABOUT_EXAMPLE_KEY = "mft-roundabout-example-v1";

/** Derive two-hour intervals by uniform distribution within each agreed illustrative interval. */
export function defaultProfile(day: TrafficDay): string[] {
  const values = initialTrafficProfiles()[day];
  const slots = Array<number>(12).fill(0);
  let start = 0;
  TRAFFIC_INTERVALS.forEach((interval, index) => {
    const end = start + interval.minutes;
    for (let slot = 0; slot < 12; slot++) {
      const overlap = Math.max(0, Math.min(end, (slot + 1) * 120) - Math.max(start, slot * 120));
      slots[slot] += values[index] * overlap / interval.minutes;
    }
    start = end;
  });
  return slots.map((value) => String(Math.round(value * 1e8) / 1e8));
}
export function newBranch(id: string, name: string): Branch {
  return { id, name, volume: "", source: "", period: "", users: Object.fromEntries(USERS.map((user) => [user, ""])) as Branch["users"], destinations: {}, profiles: Object.fromEntries(USERS.map((user) => [user, Object.fromEntries(TRAFFIC_DAYS.map((day) => [day, defaultProfile(day)]))])) as Branch["profiles"] };
}
export function newRoundabout(): Roundabout {
  return { version: 1, branches: [newBranch("sevrier", "Sévrier"), newBranch("annecy", "Centre Annecy"), newBranch("peripherie", "Périphérie")], initialOccupancy: "" };
}
export function sumPercent(values: string[]): "unknown" | "invalid" | "valid" {
  if (values.some((v) => !v.trim())) return "unknown";
  const n = values.map(Number);
  if (n.some((v) => !Number.isFinite(v) || v < 0 || v > 100) || Math.abs(n.reduce((a, b) => a + b, 0) - 100) > 1e-6) return "invalid";
  return "valid";
}
export function outgoing(model: Roundabout, branchId: string): number | null {
  let total = 0;
  for (const branch of model.branches) {
    if (branch.id === branchId) continue;
    const keys = [...model.branches.filter((item) => item.id !== branch.id).map((item) => item.id), "parking", "unknown"];
    const values = keys.map((key) => branch.destinations[key] ?? "");
    const volume = branch.volume.trim() ? Number(branch.volume) : NaN;
    if (!Number.isFinite(volume) || volume < 0 || sumPercent(values) !== "valid" || (volume > 0 && Number(branch.destinations.unknown) > 0)) return null;
    total += volume * Number(branch.destinations[branchId]) / 100;
  }
  return total;
}
export function readRoundabout(raw: string | null): Roundabout {
  if (raw === null) return newRoundabout();
  const value = JSON.parse(raw) as Roundabout;
  const valid = value?.version === 1 && Array.isArray(value.branches) && typeof value.initialOccupancy === "string" && value.branches.length > 0 && value.branches.every((b) => b && typeof b.id === "string" && !!b.id && typeof b.name === "string" && [b.volume, b.source, b.period].every((v) => typeof v === "string") && b.users && USERS.every((u) => typeof b.users[u] === "string" && TRAFFIC_DAYS.every((d) => Array.isArray(b.profiles?.[u]?.[d]) && b.profiles[u][d].length === 12 && b.profiles[u][d].every((x) => typeof x === "string"))) && b.destinations && typeof b.destinations === "object" && Object.values(b.destinations).every((v) => typeof v === "string"));
  if (!valid || value.branches.some((b) => ["parking", "unknown"].includes(b.id)) || new Set(value.branches.map((b) => b.id)).size !== value.branches.length) throw Error("Données du giratoire incompatibles");
  return value;
}
export function saveRoundabout(storage: Storage, key: string, snapshot: string | null, model: Roundabout): string {
  const raw = JSON.stringify(model);
  readRoundabout(raw);
  if (storage.getItem(key) !== snapshot) throw Error("Conflit entre onglets");
  storage.setItem(key, raw);
  return raw;
}
