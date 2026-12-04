import type { Schedule } from "../bus/shared/bus-simulation";

export type StationPassage = { tripId: string; lineId: string; variantId: string; directionId: string; fromStop: string; toStop: string; departure: number; arrival: number };
export type StationServiceResult =
  | { status: "ok"; passages: StationPassage[] }
  | { status: "invalid_selection" | "out_of_coverage" | "calendar_missing"; passages: null };

/** Jour de service GTFS : l'heure 25 désigne 01 h le lendemain, sans inclure automatiquement la veille. */
export function stationService(schedule: Schedule, selection: { date: string; fromStops: string[]; stationStops: string[]; startHour: number; durationHours: number; viaStops?: string[] }): StationServiceResult {
  const { date, fromStops, stationStops, startHour, durationHours, viaStops = [] } = selection;
  const timestamp = /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(`${date}T00:00:00Z`) : NaN;
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== date ||
      !fromStops.length || !stationStops.length || fromStops.some((id) => !id) || stationStops.some((id) => !id) ||
      !Number.isInteger(startHour) || startHour < 0 || startHour > 47 || !Number.isInteger(durationHours) || durationHours < 1 || startHour + durationHours > 48) return { status: "invalid_selection", passages: null };
  if (date < schedule.metadata.validFrom || date > schedule.metadata.validTo) return { status: "out_of_coverage", passages: null };
  if (!Object.hasOwn(schedule.serviceDates, date)) return { status: "calendar_missing", passages: null };
  const services = new Set(schedule.serviceDates[date]);
  const from = new Set(fromStops), stations = new Set(stationStops);
  const start = startHour * 3600, end = (startHour + durationHours) * 3600;
  const passages: StationPassage[] = [];
  for (const trip of schedule.trips) {
    if (!services.has(trip.serviceId)) continue;
    for (let i = 0; i < trip.stops.length; i++) {
      const boarding = trip.stops[i];
      if (!from.has(boarding.stopId) || boarding.departure < start || boarding.departure >= end) continue;
      let next = i + 1;
      for (const id of viaStops) {
        const found = trip.stops.findIndex((stop, index) => index >= next && stop.stopId === id);
        if (found < 0) { next = trip.stops.length; break; }
        next = found + 1;
      }
      const destination = trip.stops.slice(next).find((stop) => stations.has(stop.stopId));
      if (!destination) continue;
      passages.push({ tripId: trip.id, lineId: trip.lineId, variantId: trip.variantId, directionId: trip.directionId, fromStop: boarding.stopId, toStop: destination.stopId, departure: boarding.departure, arrival: destination.arrival });
      break;
    }
  }
  return { status: "ok", passages: passages.sort((a, b) => a.departure - b.departure || a.tripId.localeCompare(b.tripId)) };
}
