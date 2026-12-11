import { calculateCaptureModes, captureRateValid, incomingProfileStatus, movementStatus, type Roundabout } from "./roundabout";

/** A value is unknown until it has been supplied and validated for its half-hour. */
export type TravelTimes = { outbound: (number | null)[]; inbound: (number | null)[]; source: string; date: string };
export const emptyTravelTimes = (): TravelTimes => ({ outbound: Array(48).fill(null), inbound: Array(48).fill(null), source: "", date: "" });

/** Bus demand per road minute. Empty capture and modal shares follow the existing model (zero). */
export function demandPerMinute(model: Roundabout): (number | null)[] {
  const modes = model.captureModes;
  const people = modes?.peoplePerCar?.trim() ? Number(modes.peoplePerCar) : null;
  const bus = modes?.bus?.trim() ? Number(modes.bus) : 0;
  if (calculateCaptureModes(model).error || people === null || !Number.isFinite(people) || people < 0 || people > 20 || !Number.isFinite(bus) || bus < 0 || bus > 100) return Array(1440).fill(null);
  if (people === 0 || bus === 0) return Array(1440).fill(0);
  const slots = Array.from({ length: 12 }, (_, slot) => {
    let total = 0;
    for (const origin of model.branches) {
      const volume = origin.volume.trim() ? Number(origin.volume) : NaN;
      if (!Number.isFinite(volume) || volume < 0) return null;
      if (volume === 0) continue;
      if (incomingProfileStatus(origin.incomingProfile) !== "valid" || movementStatus(origin, model.branches) !== "valid") return null;
      const exits = model.branches.filter((exit) => exit.id !== origin.id);
      if (exits.reduce((sum, exit) => sum + Number(origin.movements?.[exit.id] || 0), 0) < 100 - 1e-6) return null;
      const profile = Number(origin.incomingProfile!.shares[slot] || 0) / 100;
      for (const exit of exits) {
        const rate = exit.outgoingCapture?.rate ?? "";
        if (!captureRateValid(rate)) return null;
        total += volume * profile * Number(origin.movements?.[exit.id] || 0) / 100 * Number(rate || 0) / 100 * people * bus / 100 / 120;
      }
    }
    return total;
  });
  return Array.from({ length: 1440 }, (_, minute) => slots[Math.floor(minute / 120)]);
}

/** Uniform road flow shifted by the walk, including fractional minutes. */
export function stopDemandPerMinute(model: Roundabout, walkMinutes = 3): (number | null)[] {
  const road = demandPerMinute(model);
  if (!Number.isFinite(walkMinutes) || walkMinutes < 0) return Array(1440).fill(null);
  return road.map((_, minute) => {
    const from = minute - walkMinutes, to = from + 1;
    if (from < 0 || to > 1440) return null;
    const first = Math.floor(from), last = Math.ceil(to) - 1;
    let total = 0;
    for (let index = first; index <= last; index++) {
      const value = road[index];
      if (value === null || value === undefined) return null;
      total += value * (Math.min(to, index + 1) - Math.max(from, index));
    }
    return total;
  });
}

export type Transfer = { departureSeconds: number; walkSeconds: number; label: string };
export type FleetDeparture = { minute: number; transfers: string[]; seats: number | null; seatsUpperBound: number | null; cycleSeconds: number | null };

/** Latest whole-minute departure for each selected connection; equal departures are shared. */
export function calculateFleet(transfers: Transfer[], times: TravelTimes, minimum: number, maximum: number, arrivals: (number | null)[], loadingSeconds: number | null = 18, calendarComplete = true): { departures: FleetDeparture[]; unmatched: number; unknown: number; vehicles: number | null; inDayConcurrent: number | null } {
  if (!Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum < 0 || maximum < minimum || arrivals.length !== 1440) return { departures: [], unmatched: 0, unknown: transfers.length, vehicles: null, inDayConcurrent: null };
  const validTime = (n: number | null | undefined): n is number => n !== null && n !== undefined && Number.isFinite(n) && n >= 0;
  const byMinute = new Map<number, string[]>();
  let unmatched = 0;
  let unknown = 0;
  for (const transfer of transfers.filter((item) => item.departureSeconds >= 0 && item.departureSeconds < 172800)) {
    let chosen = -1;
    let missing = false;
    for (let minute = Math.min(1439, Math.floor(transfer.departureSeconds / 60)); minute >= 0; minute--) {
      const outbound = times.outbound[Math.floor(minute / 30)];
      if (!validTime(outbound)) { missing = true; continue; }
      const wait = transfer.departureSeconds - minute * 60 - outbound * 60 - transfer.walkSeconds;
      if (wait >= minimum * 60 && wait <= maximum * 60) { chosen = minute; break; }
    }
    if (missing) { unknown++; continue; }
    if (chosen < 0) { if (transfer.departureSeconds < 86400) unmatched++; continue; }
    byMinute.set(chosen, [...(byMinute.get(chosen) ?? []), transfer.label]);
  }
  const minutes = [...byMinute.keys()].sort((a, b) => a - b);
  const departures = minutes.map((minute, index): FleetDeparture => {
    const previous = minutes[index - 1];
    const demand = previous === undefined ? [] : arrivals.slice(previous, minute);
    const knownDemand = previous === undefined || demand.some((value) => value === null) ? null : Math.ceil(demand.reduce<number>((sum, value) => sum + (value ?? 0), 0));
    const seats = calendarComplete && unknown === 0 ? knownDemand : null;
    // Missing connections can add departures between two known departures, reducing
    // their load. The accumulated demand is only an upper bound in that case.
    const seatsUpperBound = !calendarComplete || unknown > 0 ? knownDemand : null;
    const outbound = times.outbound[Math.floor(minute / 30)];
    const returnMinute = validTime(outbound) && validTime(loadingSeconds) ? minute + outbound + loadingSeconds / 60 : NaN;
    const inbound = Number.isFinite(returnMinute) && returnMinute < 1440 ? times.inbound[Math.floor(returnMinute / 30)] : null;
    return { minute, transfers: byMinute.get(minute)!, seats, seatsUpperBound, cycleSeconds: validTime(outbound) && validTime(inbound) && validTime(loadingSeconds) ? (outbound + inbound) * 60 + loadingSeconds : null };
  });
  // Half-open cycles prevent counting a vehicle twice at a shared boundary.
  const inDayConcurrent = !calendarComplete || unmatched || unknown || departures.some((d) => d.cycleSeconds === null) ? null : departures.length === 0 ? 0 : Math.max(...departures.map((d) => departures.filter((other) => other.minute <= d.minute && other.minute * 60 + other.cycleSeconds! > d.minute * 60).length));
  // The preceding day may contain vehicles still in service; no full fleet total can be inferred.
  return { departures, unmatched, unknown, vehicles: null, inDayConcurrent };
}


/** Mean planned in-vehicle time of compatible trips departing in each half-hour. */
export function scheduledTravelTimes(schedule: import("../bus/shared/bus-simulation").Schedule, date: string, route: import("./destination-routes").DirectRoute): (number | null)[] {
  const stamp = Date.parse(`${date}T00:00:00Z`);
  if (!Number.isFinite(stamp) || !Object.hasOwn(schedule.serviceDates, date)) return Array(48).fill(null);
  const slots: number[][] = Array.from({ length: 48 }, () => []);
  for (const offset of [-1, 0]) {
    const day = new Date(stamp + offset * 86400000).toISOString().slice(0, 10);
    if (!Object.hasOwn(schedule.serviceDates, day)) continue;
    const services = new Set(schedule.serviceDates[day]);
    for (const trip of schedule.trips) {
      if (!services.has(trip.serviceId) || trip.lineId !== route.lineId || trip.variantId !== route.variantId) continue;
      for (let i = 0; i < trip.stops.length - 1; i++) {
        const start = trip.stops[i];
        if (start.stopId !== route.from.id) continue;
        const end = trip.stops.slice(i + 1).find((stop) => stop.stopId === route.to.id);
        const departure = start.departure + offset * 86400;
        if (end && departure >= 0 && departure < 86400 && end.arrival >= start.departure) slots[Math.floor(departure / 1800)].push((end.arrival - start.departure) / 60);
      }
    }
  }
  const means = slots.map((values) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);
  return means.map((value, index) => {
    if (value !== null) return value;
    let before = index - 1;
    let after = index + 1;
    while (before >= 0 && means[before] === null) before--;
    while (after < means.length && means[after] === null) after++;
    if (before < 0) return after < means.length ? means[after] : null;
    if (after >= means.length) return means[before];
    return means[before]! + (means[after]! - means[before]!) * (index - before) / (after - before);
  });
}
