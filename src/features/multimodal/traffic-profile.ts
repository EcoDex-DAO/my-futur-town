/** Illustrative assumptions, not observations or calibrated values for Annecy. */
export const TRAFFIC_INTERVALS = [
  { label: "00–06", minutes: 360 },
  { label: "06–09", minutes: 180 },
  { label: "09–12", minutes: 180 },
  { label: "12–16", minutes: 240 },
  { label: "16–19", minutes: 180 },
  { label: "19–24", minutes: 300 },
] as const;

export const TRAFFIC_DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"] as const;
export type TrafficDay = typeof TRAFFIC_DAYS[number];

/** Each call and each day receives its own editable array. */
export function initialTrafficProfiles(): Record<TrafficDay, number[]> {
  return Object.fromEntries(TRAFFIC_DAYS.map((day) => [day,
    day === "samedi" ? [5, 10, 18, 28, 24, 15]
      : day === "dimanche" ? [5, 7, 18, 30, 25, 15]
        : [4, 22, 17, 20, 25, 12],
  ])) as Record<TrafficDay, number[]>;
}

export type TrafficProfileResult =
  | { status: "unknown" }
  | { status: "invalid"; reason: "volume" | "profile" }
  | { status: "valid"; minutes: number[] };

/** A null volume is unknown; zero is a known value. */
export function calculateTrafficMinutes(volume: number | null, percentages: readonly number[]): TrafficProfileResult {
  if (volume !== null && (!Number.isFinite(volume) || volume < 0)) return { status: "invalid", reason: "volume" };
  if (percentages.length !== TRAFFIC_INTERVALS.length || percentages.some((value) => !Number.isFinite(value) || value < 0 || value > 100) || Math.abs(percentages.reduce((sum, value) => sum + value, 0) - 100) > 1e-8) return { status: "invalid", reason: "profile" };
  if (volume === null) return { status: "unknown" };
  return { status: "valid", minutes: TRAFFIC_INTERVALS.flatMap((interval, index) => Array<number>(interval.minutes).fill(volume * percentages[index] / 100 / interval.minutes)) };
}
