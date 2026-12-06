import { initialTrafficProfiles, TRAFFIC_DAYS, TRAFFIC_INTERVALS, type TrafficDay } from "./traffic-profile";

export const USERS = ["travail", "études", "loisirs", "transit", "résidents", "inconnu"] as const;
export type UserKind = typeof USERS[number];
export type Branch = {
  id: string; name: string; volume: string; source: string; period: string;
  users: Record<UserKind, string>; destinations: Record<string, string>;
  profiles: Record<UserKind, Record<TrafficDay, string[]>>;
  movements?: Record<string, string>;
  movementProfiles?: Record<string, { shares: string[]; source: string }>;
  incomingProfile?: { shares: string[]; source: string };
  capture?: { rate: string; source: string };
  outgoingCapture?: { rate: string; source: string };
};
export type ParkingDesign = { pmrPercent: string; pmrArea: string; rampWidth: string; rampSlope: string; accessArea: string };
export type ParkingSizing = { coefficient: string; areaPerLevel: string; areaPerSpace: string; levelHeight: string; design?: ParkingDesign };
export type CaptureModes = { peoplePerCar: string; bus: string; bike: string; walking: string };
export type Roundabout = { version: 1; branches: Branch[]; initialOccupancy: string; parkingSizing?: ParkingSizing; captureModes?: CaptureModes };
export const defaultParkingDesign = (): ParkingDesign => ({ pmrPercent: "2", pmrArea: "33", rampWidth: "3.5", rampSlope: "15", accessArea: "50" });
/** Propositions exploratoires ; la surface provient du projet, jamais d'une emprise inventée. */
export function defaultParkingSizing(zoneArea: number | null): ParkingSizing {
  return { coefficient: "0.5", areaPerLevel: zoneArea !== null && Number.isFinite(zoneArea) && zoneArea > 0 ? String(Math.round(zoneArea * 0.8 * 100) / 100) : "", areaPerSpace: "25", levelHeight: "3", design: defaultParkingDesign() };
}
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
export function incomingProfileStatus(profile: Branch["incomingProfile"]): "unknown" | "invalid" | "valid" {
  if (!profile) return "unknown";
  const supplied = profile.shares.filter((value) => value.trim() !== "").map(Number);
  if (supplied.some((value) => !Number.isFinite(value) || value < 0 || value > 100) || supplied.reduce((sum, value) => sum + value, 0) > 100 + 1e-6) return "invalid";
  const total = supplied.reduce((sum, value) => sum + value, 0);
  return Math.abs(total - 100) <= 1e-6 ? "valid" : "unknown";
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
  if (value?.branches?.some((b) => (b.movements && (typeof b.movements !== "object" || Object.values(b.movements).some((v) => typeof v !== "string"))) || (b.movementProfiles && (typeof b.movementProfiles !== "object" || Object.values(b.movementProfiles).some((p) => !p || typeof p.source !== "string" || !Array.isArray(p.shares) || p.shares.length !== 12 || p.shares.some((v) => typeof v !== "string")))))) throw Error("Données du giratoire incompatibles");
  if (value?.branches?.some((b) => b.capture !== undefined && (!b.capture || typeof b.capture.rate !== "string" || typeof b.capture.source !== "string"))) throw Error("Données du giratoire incompatibles");
  if (value?.branches?.some((b) => (b.outgoingCapture !== undefined && (!b.outgoingCapture || typeof b.outgoingCapture.rate !== "string" || typeof b.outgoingCapture.source !== "string")) || (b.incomingProfile !== undefined && (!b.incomingProfile || typeof b.incomingProfile.source !== "string" || !Array.isArray(b.incomingProfile.shares) || b.incomingProfile.shares.length !== 12 || b.incomingProfile.shares.some((v) => typeof v !== "string"))))) throw Error("Données du giratoire incompatibles");
  if (value?.parkingSizing !== undefined && (!value.parkingSizing || [value.parkingSizing.coefficient, value.parkingSizing.areaPerLevel, value.parkingSizing.areaPerSpace, value.parkingSizing.levelHeight].some((v) => typeof v !== "string"))) throw Error("Données du giratoire incompatibles");
  if (value?.parkingSizing?.design !== undefined && (!value.parkingSizing.design || [value.parkingSizing.design.pmrPercent, value.parkingSizing.design.pmrArea, value.parkingSizing.design.rampWidth, value.parkingSizing.design.rampSlope, value.parkingSizing.design.accessArea].some((v) => typeof v !== "string"))) throw Error("Données du giratoire incompatibles");
  if (value?.captureModes !== undefined && (!value.captureModes || [value.captureModes.peoplePerCar, value.captureModes.bus, value.captureModes.bike, value.captureModes.walking].some((v) => typeof v !== "string"))) throw Error("Données du giratoire incompatibles");
  if (!valid || value.branches.some((b) => ["parking", "unknown"].includes(b.id)) || new Set(value.branches.map((b) => b.id)).size !== value.branches.length) throw Error("Données du giratoire incompatibles");
  return value;
}

export function captureRateValid(rate: string): boolean {
  return rate.trim() === "" || Number.isFinite(Number(rate)) && Number(rate) >= 0 && Number(rate) <= 100;
}
/** Ancienne API sans contexte du carrefour : elle ne peut pas calculer les sorties. */
export function captureEstimate(_branch: Branch): number | null {
  return null;
}
export function outgoingCaptureEstimate(model: Roundabout, branch: Branch): number | null {
  const rate = branch.outgoingCapture?.rate ?? "";
  const volume = movementOutgoing(model, branch.id);
  if (!captureRateValid(rate)) return null;
  if (!rate.trim() || Number(rate) === 0) return 0;
  if (volume === null) return null;
  const result = volume * Number(rate) / 100;
  return Number.isFinite(result) ? result : null;
}
export function captureTotal(model: Roundabout): number | null {
  const estimates = model.branches.map((branch) => outgoingCaptureEstimate(model, branch));
  return estimates.some((value) => value === null) ? null : estimates.reduce<number>((sum, value) => sum + (value ?? 0), 0);
}

export function calculateCaptureSizing(model: Roundabout): { spaces: number | null; levels: number | null; height: number | null; error: string | null; ordinary?: number | null; pmr?: number | null; rampLength?: number | null; rampArea?: number | null } {
  const assumptions = model.parkingSizing;
  const total = captureTotal(model);
  const parse = (value: string | undefined, min: number, max: number): number | null | "invalid" => {
    if (!value?.trim()) return null;
    const n = Number(value);
    return Number.isFinite(n) && n >= min && n <= max ? n : "invalid";
  };
  const coefficient = parse(assumptions?.coefficient, 0, 100);
  const area = parse(assumptions?.areaPerLevel, Number.MIN_VALUE, 1_000_000);
  const perSpace = parse(assumptions?.areaPerSpace, Number.MIN_VALUE, 1_000);
  const levelHeight = parse(assumptions?.levelHeight, Number.MIN_VALUE, 20);
  if ([coefficient, area, perSpace, levelHeight].includes("invalid")) return { spaces: null, levels: null, height: null, error: "Vérifiez les hypothèses : coefficient de 0 à 100 et surfaces et hauteur strictement positives dans les limites indiquées." };
  const spaces = total === null || coefficient === null ? null : Math.ceil(total * (coefficient as number));
  if (spaces !== null && !Number.isSafeInteger(spaces)) return { spaces: null, levels: null, height: null, error: "La capacité calculée dépasse les limites du modèle." };
  if (assumptions?.design) {
    const design = assumptions.design;
    const pmrPercent = parse(design.pmrPercent || "0", 0, 100), pmrArea = parse(design.pmrArea, Number.MIN_VALUE, 1000);
    const rampWidth = parse(design.rampWidth, Number.MIN_VALUE, 30), rampSlope = parse(design.rampSlope, Number.MIN_VALUE, 100);
    const accessArea = parse(design.accessArea, 0, 1_000_000);
    const empty = { spaces, levels: null, height: null, ordinary: null, pmr: null, rampLength: null, rampArea: null };
    if ([pmrPercent, pmrArea, rampWidth, rampSlope, accessArea].includes("invalid") || (typeof pmrArea === "number" && typeof perSpace === "number" && pmrArea < perSpace)) return { ...empty, error: "Vérifiez les hypothèses : surfaces et dimensions positives, part PMR entre 0 et 100 %, et surface PMR au moins égale à la surface ordinaire." };
    const pmr = spaces === null || pmrPercent === null ? null : Math.ceil(spaces * (pmrPercent as number) / 100);
    const ordinary = spaces === null || pmr === null ? null : spaces - pmr;
    const rampLength = typeof levelHeight === "number" && typeof rampSlope === "number" ? levelHeight * 100 / rampSlope : null;
    const rampArea = rampLength !== null && typeof rampWidth === "number" ? rampLength * rampWidth : null;
    const partial = { ...empty, ordinary, pmr, rampLength, rampArea };
    if (spaces === null || ordinary === null || pmr === null || area === null || perSpace === null || pmrArea === null || accessArea === null) return { ...partial, error: null };
    if (spaces === 0) return { ...partial, levels: 0, height: 0, error: null };
    const available = (area as number) - (accessArea as number);
    if (available <= 0) return { ...partial, error: "La surface d’accès occupe toute la surface disponible par niveau." };
    for (let levels = 1; levels <= 100; levels++) {
      if (levels > 1 && rampArea === null) return { ...partial, error: null };
      const usable = available - (levels > 1 ? rampArea! : 0);
      if (usable <= 0) return { ...partial, error: "La rampe et les accès occupent toute la surface disponible par niveau." };
      // Répartir les places adaptées aussi régulièrement que possible entre niveaux.
      const perLevel = Math.floor(pmr / levels), larger = pmr % levels;
      const smallRemaining = usable - perLevel * (pmrArea as number);
      const largeRemaining = usable - (perLevel + 1) * (pmrArea as number);
      if (smallRemaining < 0 || (larger > 0 && largeRemaining < 0)) continue;
      const ordinaryCapacity = (levels - larger) * Math.floor(smallRemaining / (perSpace as number)) + (larger ? larger * Math.floor(largeRemaining / (perSpace as number)) : 0);
      if (ordinaryCapacity >= ordinary) return { ...partial, levels, height: levelHeight === null ? null : levels * (levelHeight as number), error: null };
    }
    return { ...partial, error: "Plus de 100 niveaux seraient nécessaires : hors limites du modèle." };
  }
  const levels = spaces === null ? null : spaces === 0 ? 0 : area === null || perSpace === null ? null : Math.ceil(spaces * (perSpace as number) / (area as number));
  if (levels !== null && (!Number.isSafeInteger(levels) || levels > 100)) return { spaces, levels: null, height: null, error: "Plus de 100 niveaux seraient nécessaires : hors limites du modèle." };
  return { spaces, levels, height: levels === null ? null : levels === 0 ? 0 : levelHeight === null ? null : levels * (levelHeight as number), error: null };
}

export function calculateCaptureModes(model: Roundabout): { people: number | null; bus: number | null; bike: number | null; walking: number | null; remaining: number | null; error: string | null } {
  const modes = model.captureModes;
  const parse = (text: string | undefined, max: number): number | null | "invalid" => {
    if (!text?.trim()) return null;
    const n = Number(text);
    return Number.isFinite(n) && n >= 0 && n <= max ? n : "invalid";
  };
  const peoplePerCar = parse(modes?.peoplePerCar, 20);
  const shares = [parse(modes?.bus || "0", 100), parse(modes?.bike || "0", 100), parse(modes?.walking || "0", 100)];
  if (peoplePerCar === "invalid" || shares.includes("invalid") || shares.reduce<number>((sum, value) => sum + (typeof value === "number" ? value : 0), 0) > 100 + 1e-9) return { people: null, bus: null, bike: null, walking: null, remaining: null, error: "Vérifiez les hypothèses : personnes par voiture entre 0 et 20, parts entre 0 et 100 %, pour un total ne dépassant pas 100 %." };
  const total = captureTotal(model);
  const people = total === null || peoplePerCar === null ? null : total * peoplePerCar;
  const count = (index: number) => people === null || shares[index] === null ? null : people * (shares[index] as number) / 100;
  const remaining = people === null || shares.some((value) => value === null) ? null : people * Math.max(0, 100 - shares.reduce<number>((sum, value) => sum + (value as number), 0)) / 100;
  return { people, bus: count(0), bike: count(1), walking: count(2), remaining, error: null };
}
export function saveRoundabout(storage: Storage, key: string, snapshot: string | null, model: Roundabout): string {
  const raw = JSON.stringify(model);
  readRoundabout(raw);
  if (storage.getItem(key) !== snapshot) throw Error("Conflit entre onglets");
  storage.setItem(key, raw);
  return raw;
}

/** New movements are independent of legacy final destinations and user profiles. */
export function movementStatus(branch: Branch, branches: Branch[]): "unknown" | "invalid" | "valid" {
  const values = branches.filter((b) => b.id !== branch.id).map((b) => branch.movements?.[b.id] ?? "");
  const supplied = values.filter((v) => v.trim() !== "");
  if (supplied.some((v) => !Number.isFinite(Number(v)) || Number(v) < 0 || Number(v) > 100)) return "invalid";
  if (supplied.reduce((sum, v) => sum + Number(v), 0) > 100 + 1e-6) return "invalid";
  return supplied.length === 0 ? "unknown" : "valid";
}
export function movementOutgoing(model: Roundabout, branchId: string): number | null {
  let total = 0;
  for (const branch of model.branches) {
    if (branch.id === branchId) continue;
    if (branch.volume.trim() === "" || !Number.isFinite(Number(branch.volume)) || Number(branch.volume) < 0 || movementStatus(branch, model.branches) === "invalid") return null;
    if (Number(branch.volume) === 0) continue;
    const values = model.branches.filter((b) => b.id !== branch.id).map((b) => branch.movements?.[b.id] ?? "");
    const allocated = values.reduce((sum, v) => sum + (v.trim() ? Number(v) : 0), 0);
    if (allocated < 100 - 1e-6) return null;
    // Once 100% is allocated, any empty movement contributes zero without changing saved data.
    total += Number(branch.volume) * Number(branch.movements?.[branchId] ?? "") / 100;
  }
  return total;
}
