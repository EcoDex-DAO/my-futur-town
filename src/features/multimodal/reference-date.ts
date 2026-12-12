import type { Schedule } from "../bus/shared/bus-simulation";

export function referenceDate(schedule: Schedule): string {
  const counts = new Map<string, number>();
  for (const trip of schedule.trips) counts.set(trip.serviceId, (counts.get(trip.serviceId) ?? 0) + 1);
  const candidates = Object.keys(schedule.serviceDates).sort().filter((d) => { const stamp = Date.parse(`${d}T00:00:00Z`); const previous = new Date(stamp - 86400000).toISOString().slice(0, 10), next = new Date(stamp + 86400000).toISOString().slice(0, 10); return new Date(stamp).getUTCDay() === 3 && schedule.serviceDates[d].length > 0 && Object.hasOwn(schedule.serviceDates, previous) && Object.hasOwn(schedule.serviceDates, next); });
  candidates.sort((a, b) => schedule.serviceDates[b].reduce((sum, id) => sum + (counts.get(id) ?? 0), 0) - schedule.serviceDates[a].reduce((sum, id) => sum + (counts.get(id) ?? 0), 0));
  return candidates[0] ?? "";
}
