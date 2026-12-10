import type { Schedule } from "../bus/shared/bus-simulation";
import type { SibraData, SibraStop } from "../bus/shared/sibra";
import { distanceMeters, type Coordinate, type DirectRoute } from "./destination-routes";

export type ConnectionOption = { id: string; lineId: string; variantId: string; line: string; headsign: string; stops: SibraStop[] };
export type ConnectionLine = { id: string; line: string; options: ConnectionOption[] };
export type ConnectionRow = { tripId: string; originDeparture: number; arrival: number; connectingDeparture: number | null; connectingStop: SibraStop | null; walkSeconds: number | null; waitSeconds: number | null };
export type ConnectionResult = { rows: ConnectionRow[]; incompleteCalendar: boolean };

/** Proposer les arrêts où une montée est possible dans la variante, près du repère. */
export function connectionOptions(network: SibraData, destination: Coordinate, radiusMinutes: number, speedKmh: number): ConnectionOption[] {
  if (!Number.isFinite(speedKmh) || speedKmh < 1 || speedKmh > 10 || !Number.isFinite(radiusMinutes) || radiusMinutes < 2 || radiusMinutes > 5) return [];
  const radiusMeters = radiusMinutes * speedKmh * 1000 / 60;
  return network.lines.flatMap((line) => line.variants.flatMap((variant) => {
    const stops = variant.stops.slice(0, -1).filter((stop) => distanceMeters(destination, stop.coordinates) <= radiusMeters);
    return stops.length ? [{ id: `${line.id}|${variant.id}`, lineId: line.id, variantId: variant.id, line: line.shortName, headsign: variant.headsign, stops }] : [];
  }));
}

/** Une ligne est choisie globalement ; les anciens choix par variante restent reconnus. */
export function groupConnectionLines(options: ConnectionOption[], selectedIds: string[]): { lines: ConnectionLine[]; selectedLineIds: string[]; unavailableIds: string[] } {
  const grouped = new Map<string, ConnectionLine>();
  for (const option of options) {
    const line = grouped.get(option.lineId) ?? { id: option.lineId, line: option.line, options: [] };
    line.options.push(option);
    grouped.set(option.lineId, line);
  }
  const lines = [...grouped.values()];
  const selectedLineIds = lines.filter((line) => selectedIds.includes(`line:${line.id}`) || line.options.some((option) => selectedIds.includes(option.id))).map((line) => line.id);
  const unavailableIds = selectedIds.filter((id) => !lines.some((line) => id === `line:${line.id}` || line.options.some((option) => option.id === id)));
  return { lines, selectedLineIds, unavailableIds };
}

/** Associe chaque course de l'aller au prochain départ après marche et marge de deux minutes. */
export function findConnections(schedule: Schedule, date: string, route: DirectRoute, option: ConnectionOption, speedKmh: number): ConnectionResult {
  const stamp = /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(`${date}T00:00:00Z`) : NaN;
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== date || !Number.isFinite(speedKmh) || speedKmh < 1 || speedKmh > 10 || !Object.hasOwn(schedule.serviceDates, date)) return { rows: [], incompleteCalendar: true };
  const dates = [-1, 0, 1].map((offset) => ({ date: new Date(stamp + offset * 86400000).toISOString().slice(0, 10), offset: offset * 86400 }));
  const incompleteCalendar = dates.some(({ date: d }) => !Object.hasOwn(schedule.serviceDates, d));
  const arrivals: { tripId: string; serviceDate: string; originDeparture: number; arrival: number }[] = [];
  const departures: { tripId: string; serviceDate: string; departure: number; stop: SibraStop; walkSeconds: number }[] = [];
  const stops = new Map(option.stops.map((stop) => [stop.id, stop]));
  for (const serviceDay of dates) {
    const services = new Set(schedule.serviceDates[serviceDay.date] ?? []);
    for (const trip of schedule.trips) {
      if (!services.has(trip.serviceId)) continue;
      if (trip.lineId === route.lineId && trip.variantId === route.variantId) {
        for (let i = 0; i < trip.stops.length - 1; i++) {
          const start = trip.stops[i];
          if (start.stopId !== route.from.id) continue;
          const end = trip.stops.slice(i + 1).find((stop) => stop.stopId === route.to.id);
          const originDeparture = start.departure + serviceDay.offset;
          if (end && originDeparture >= 0 && originDeparture < 86400) arrivals.push({ tripId: trip.id, serviceDate: serviceDay.date, originDeparture, arrival: end.arrival + serviceDay.offset });
        }
      }
      if (trip.lineId === option.lineId && trip.variantId === option.variantId) {
        trip.stops.slice(0, -1).forEach((stop) => {
          const match = stops.get(stop.stopId);
          if (!match) return;
          const departure = stop.departure + serviceDay.offset;
          if (departure >= 0 && departure < 172800) departures.push({ tripId: trip.id, serviceDate: serviceDay.date, departure, stop: match, walkSeconds: distanceMeters(route.to.coordinates, match.coordinates) / (speedKmh * 1000 / 3600) });
        });
      }
    }
  }
  departures.sort((a, b) => a.departure - b.departure);
  arrivals.sort((a, b) => a.originDeparture - b.originDeparture);
  const rows = arrivals.map((arrival) => {
    const connection = departures.find((departure) => (departure.tripId !== arrival.tripId || departure.serviceDate !== arrival.serviceDate) && departure.departure >= arrival.arrival + departure.walkSeconds + 120);
    return { ...arrival, connectingDeparture: connection?.departure ?? null, connectingStop: connection?.stop ?? null, walkSeconds: connection?.walkSeconds ?? null, waitSeconds: connection ? connection.departure - arrival.arrival - connection.walkSeconds : null };
  });
  return { rows, incompleteCalendar };
}
