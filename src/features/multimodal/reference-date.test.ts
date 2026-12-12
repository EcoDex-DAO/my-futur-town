import { describe, expect, it } from "vitest";
import type { Schedule } from "../bus/shared/bus-simulation";
import { referenceDate } from "./reference-date";

describe("mercredi type", () => {
  it("choisit un mercredi servi dont mardi et jeudi sont disponibles", () => {
    const schedule = { serviceDates: { "2026-11-04": ["s"], "2026-11-05": [], "2026-11-10": [], "2026-11-11": ["s"], "2026-11-12": [] }, trips: [{ serviceId: "s" }] } as unknown as Schedule;
    expect(referenceDate(schedule)).toBe("2026-11-11");
  });
  it("ne propose aucune date si aucun mercredi ne possède ses voisins", () => {
    const schedule = { serviceDates: { "2026-11-04": ["s"], "2026-11-05": [] }, trips: [{ serviceId: "s" }] } as unknown as Schedule;
    expect(referenceDate(schedule)).toBe("");
  });
});
