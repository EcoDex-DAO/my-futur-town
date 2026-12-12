import { describe, expect, it } from "vitest";
import { directRoutes } from "./destination-routes";
import type { SibraData } from "../bus/shared/sibra";
import type { Schedule } from "../bus/shared/bus-simulation";
import { readFileSync } from "node:fs";

const from = { id: "a", name: "Départ", coordinates: [6, 45] as [number, number] };
const to = { id: "b", name: "Arrivée", coordinates: [6.01, 45] as [number, number] };
const network = { lines: [{ id: "l", shortName: "1", variants: [{ id: "v", headsign: "Centre", stops: [from, to], coordinates: [from.coordinates, to.coordinates] }] }] } as SibraData;
const schedule = { serviceDates: { "2026-11-18": ["s"] }, trips: [{ id: "t", lineId: "l", variantId: "v", serviceId: "s", stops: [{ stopId: "a", departure: 3600, arrival: 3600 }, { stopId: "b", arrival: 4200, departure: 4200 }] }] } as unknown as Schedule;

describe("profils de trajets directs", () => {
  it("inclut attente et bus, sans inventer des départs après la dernière course", () => {
    const result = directRoutes(network, schedule, "2026-11-18", from.coordinates, to.coordinates, 5, 5);
    expect(result).toHaveLength(1);
    expect(result[0].available).toBe(2);
    expect(result[0].min).toBe(10);
    expect(result[0].max).toBe(70);
    expect(result[0].mean).toBe(40);
    expect(result[0].samples).toHaveLength(24);
    expect(result[0].samples.slice(0, 3)).toEqual([70, 10, null]);
  });
  it("ne propose aucun trajet si les arrêts sont trop éloignés ou le jour inconnu", () => {
    expect(directRoutes(network, schedule, "2026-11-18", [5, 45], to.coordinates, 5, 5)).toEqual([]);
    expect(directRoutes(network, schedule, "2026-11-19", from.coordinates, to.coordinates, 5, 5)).toEqual([]);
  });
  it("inclut les courses après minuit du service de la veille", () => {
    const previous = { ...schedule, serviceDates: { "2026-11-17": ["s"], "2026-11-18": [] }, trips: [{ ...schedule.trips[0], stops: [{ stopId: "a", departure: 88200, arrival: 88200, progress: 0 }, { stopId: "b", arrival: 88800, departure: 88800, progress: 1 }] }] } as unknown as Schedule;
    const result = directRoutes(network, previous, "2026-11-18", from.coordinates, to.coordinates, 5, 5);
    expect(result[0].available).toBe(1);
    expect(result[0].mean).toBe(40);
    expect(result[0].samples.slice(0, 2)).toEqual([40, null]);
  });
  it("recherche le retour dans le bon ordre, sans supposer un service inverse", () => {
    expect(directRoutes(network, schedule, "2026-11-18", to.coordinates, from.coordinates, 2, 5)).toEqual([]);
    const reverse = { lines: [{ ...network.lines[0], variants: [{ ...network.lines[0].variants[0], stops: [to, from] }] }] } as SibraData;
    const reverseSchedule = { ...schedule, trips: [{ ...schedule.trips[0], stops: [{ stopId: "b", departure: 7200, arrival: 7200 }, { stopId: "a", arrival: 7800, departure: 7800 }] }] } as unknown as Schedule;
    const result = directRoutes(reverse, reverseSchedule, "2026-11-18", to.coordinates, from.coordinates, 2, 5);
    expect(result[0].samples.slice(0, 4)).toEqual([130, 70, 10, null]);
  });
  it("permet de proposer tous les trajets retour au lieu des trois premiers", () => {
    const lines = Array.from({ length: 4 }, (_, index) => ({ ...network.lines[0], id: `l${index}` }));
    const trips = lines.map((line) => ({ ...schedule.trips[0], id: line.id, lineId: line.id }));
    const routes = directRoutes({ ...network, lines }, { ...schedule, trips }, "2026-11-18", from.coordinates, to.coordinates, 5, 5, Infinity);
    expect(routes).toHaveLength(4);
    expect(new Set(routes.map((route) => route.lineId)).size).toBe(4);
  });
  it("trouve des courses directes Trésum–gare dans les données locales", () => {
    const realNetwork = JSON.parse(readFileSync("public/data/sibra.json", "utf8")) as SibraData;
    const realSchedule = JSON.parse(readFileSync("public/data/sibra-schedule.json", "utf8")) as Schedule;
    const results = directRoutes(realNetwork, realSchedule, "2026-11-18", [6.1305, 45.8959], [6.12157, 45.90108], 5, 5);
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((route) => route.available > 0 && route.min <= route.mean && route.mean <= route.max)).toBe(true);
  });
});
