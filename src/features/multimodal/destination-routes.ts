import type { Schedule } from "../bus/shared/bus-simulation";
import type { SibraData, SibraStop } from "../bus/shared/sibra";

export type Coordinate = [number, number];
export type DirectRoute = { id: string; lineId: string; variantId: string; line: string; headsign: string; from: SibraStop; to: SibraStop; mean: number; min: number; max: number; available: number; samples: (number | null)[]; walkInMeters: number; walkOutMeters: number; geometry: Coordinate[] };

export function distanceMeters(a: Coordinate, b: Coordinate): number {
  const rad = Math.PI / 180;
  const dLat = (b[1] - a[1]) * rad, dLon = (b[0] - a[0]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLon / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Profil indicatif : départ à chaque heure du jour de service, sans correspondance. */
export function directRoutes(network: SibraData, schedule: Schedule, date: string, origin: Coordinate, destination: Coordinate, radiusMinutes: number, speedKmh: number, limit = 3): DirectRoute[] {
  if (!Number.isFinite(speedKmh) || speedKmh < 1 || speedKmh > 10 || !Number.isFinite(radiusMinutes) || radiusMinutes < 2 || radiusMinutes > 5 || !Object.hasOwn(schedule.serviceDates, date)) return [];
  const services = new Set(schedule.serviceDates[date]);
  const previousDate = new Date(Date.parse(`${date}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
  const previousServices = new Set(schedule.serviceDates[previousDate] ?? []);
  const walkSeconds = (a: Coordinate, b: Coordinate) => distanceMeters(a, b) / (speedKmh * 1000 / 3600);
  const radius = radiusMinutes * 60;
  const routes: DirectRoute[] = [];
  for (const line of network.lines) for (const variant of line.variants) {
    const trips = schedule.trips.filter((trip) => trip.lineId === line.id && trip.variantId === variant.id && (services.has(trip.serviceId) || previousServices.has(trip.serviceId)));
    if (!trips.length) continue;
    for (let i = 0; i < variant.stops.length - 1; i++) {
      const from = variant.stops[i], walkIn = walkSeconds(origin, from.coordinates);
      if (walkIn > radius) continue;
      for (let j = i + 1; j < variant.stops.length; j++) {
        const to = variant.stops[j], walkOut = walkSeconds(to.coordinates, destination);
        if (walkOut > radius) continue;
        const journeys: { departure: number; arrival: number }[] = [];
        for (const trip of trips) {
          for (let k = 0; k < trip.stops.length - 1; k++) {
            if (trip.stops[k].stopId !== from.id) continue;
            const end = trip.stops.slice(k + 1).find((stop) => stop.stopId === to.id);
            if (end) {
              if (services.has(trip.serviceId)) journeys.push({ departure: trip.stops[k].departure, arrival: end.arrival });
              if (previousServices.has(trip.serviceId)) journeys.push({ departure: trip.stops[k].departure - 86400, arrival: end.arrival - 86400 });
            }
          }
        }
        const samples: (number | null)[] = [];
        for (let hour = 0; hour < 24; hour++) {
          const start = hour * 3600;
          const best = journeys.filter((journey) => journey.departure >= start + walkIn && journey.departure < 86400).reduce((min, journey) => Math.min(min, journey.arrival + walkOut - start), Infinity);
          samples.push(Number.isFinite(best) ? best / 60 : null);
        }
        const available = samples.filter((sample): sample is number => sample !== null);
        if (!available.length) continue;
        routes.push({ id: `${line.id}|${variant.id}|${i}|${j}`, lineId: line.id, variantId: variant.id, line: line.shortName, headsign: variant.headsign, from, to, mean: available.reduce((a, b) => a + b, 0) / available.length, min: Math.min(...available), max: Math.max(...available), available: available.length, samples, walkInMeters: distanceMeters(origin, from.coordinates), walkOutMeters: distanceMeters(to.coordinates, destination), geometry: variant.coordinates });
      }
    }
  }
  return routes.sort((a, b) => a.mean - b.mean || a.id.localeCompare(b.id)).slice(0, limit);
}
