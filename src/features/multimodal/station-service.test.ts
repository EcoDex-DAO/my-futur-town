import { describe, expect, it } from "vitest";
import type { Schedule, ScheduleStop, ScheduleTrip } from "../bus/shared/bus-simulation";
import { stationService } from "./station-service";
import { readFileSync } from "node:fs";
import { parseSchedule } from "../bus/shared/bus-simulation";

const stop = (stopId: string, time: number): ScheduleStop => ({ stopId, arrival: time, departure: time, progress: 0 });
const trip = (id: string, stops: ScheduleStop[], serviceId = "weekday"): ScheduleTrip => ({ id, lineId: "26", variantId: id, directionId: "1", serviceId, stops });
const schedule: Schedule = { metadata: { validFrom: "2026-12-01", validTo: "2026-12-10", timeZone: "Europe/Paris" }, serviceDates: { "2026-12-04": ["weekday"], "2026-12-05": [] }, trips: [
  trip("aller", [stop("TRE", 28800), stop("GARE", 29400)]),
  trip("retour", [stop("GARE", 28800), stop("TRE", 29400)]),
  trip("sans-gare", [stop("TRE", 28900), stop("AUTRE", 29500)]),
  trip("limite", [stop("TRE", 36000), stop("GARE", 36600)]),
  trip("nuit", [stop("TRE", 90000), stop("GARE", 90600)]),
  trip("exception", [stop("TRE", 28830), stop("GARE", 29430)], "holiday"),
] };
const selection = { date: "2026-12-04", fromStops: ["TRE"], stationStops: ["GARE"], startHour: 8, durationHours: 2 };

describe("desserte de la gare", () => {
  it("retient uniquement les courses dans le bon ordre et la plage de départ", () => {
    expect(stationService(schedule, selection)).toEqual({ status: "ok", passages: [{ tripId: "aller", lineId: "26", variantId: "aller", directionId: "1", fromStop: "TRE", toStop: "GARE", departure: 28800, arrival: 29400 }] });
    expect(stationService(schedule, { ...selection, fromStops: ["GARE"], stationStops: ["TRE"] })).toMatchObject({ status: "ok", passages: [{ tripId: "retour" }] });
  });
  it("exige chaque arrêt intermédiaire dans le bon ordre", () => {
    const withStops = { ...schedule, trips: [trip("via", [stop("TRE", 28800), stop("A", 28900), stop("B", 29000), stop("GARE", 29400)])] };
    expect(stationService(withStops, { ...selection, viaStops: ["A", "B"] })).toMatchObject({ status: "ok", passages: [{ tripId: "via" }] });
    expect(stationService(withStops, { ...selection, viaStops: ["B", "A"] })).toEqual({ status: "ok", passages: [] });
  });
  it("distingue service absent, calendrier manquant et date hors couverture", () => {
    expect(stationService(schedule, { ...selection, date: "2026-12-05" })).toEqual({ status: "ok", passages: [] });
    expect(stationService(schedule, { ...selection, date: "2026-12-06" })).toEqual({ status: "calendar_missing", passages: null });
    expect(stationService(schedule, { ...selection, date: "2026-12-11" })).toEqual({ status: "out_of_coverage", passages: null });
    expect(stationService(schedule, { ...selection, date: "2026-12-40" })).toEqual({ status: "invalid_selection", passages: null });
  });
  it("traite les heures après minuit dans le jour de service choisi", () => {
    expect(stationService(schedule, { ...selection, startHour: 25 })).toMatchObject({ status: "ok", passages: [{ tripId: "nuit", departure: 90000, arrival: 90600 }] });
    expect(stationService(schedule, { ...selection, date: "2026-12-05", startHour: 1 })).toEqual({ status: "ok", passages: [] });
  });
  it("retrouve dans l'extrait local les deux lignes Trésum–gare le 4 décembre 2026", () => {
    const real = parseSchedule(JSON.parse(readFileSync("public/data/sibra-schedule.json", "utf8")));
    const result = stationService(real, { date: "2026-12-04", fromStops: ["0:2TRE"], stationStops: ["0:GSU3", "0:GOUE"], startHour: 8, durationHours: 1 });
    expect(result.status).toBe("ok");
    if (result.status === "ok") expect(result.passages.map((passage) => passage.lineId).sort()).toEqual(["26", "27", "27"]);
  });
});
