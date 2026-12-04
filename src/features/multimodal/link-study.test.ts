import { describe, expect, it } from "vitest";
import { emptyDirection, emptyStudy, matchingVariants, orderedMatch, readLinkStudy, validDirection } from "./link-study";
import type { SibraData } from "../bus/shared/sibra";

describe("liaison du projet", () => {
  it("respecte l’ordre et le sens des arrêts", () => {
    expect(orderedMatch(["a", "x", "b", "c"], ["a", "b", "c"])).toBe(true);
    expect(orderedMatch(["a", "x", "b", "c"], ["c", "b", "a"])).toBe(false);
    expect(orderedMatch(["a", "b"], ["a", "a", "b"])).toBe(false);
  });
  it("recharge les deux sens et refuse les données incomplètes", () => {
    const direction = { stops: [{ id: "a", name: "A", coordinates: [6, 45] as [number, number] }, { id: "", name: "Proposé", coordinates: [6.1, 45.1] as [number, number] }], segments: [{ geometry: null, distanceM: null, minutes: "8", warnings: [] }] };
    const study = { version: 1 as const, aller: direction, retour: direction };
    expect(readLinkStudy(JSON.stringify(study))).toEqual(study);
    expect(validDirection(emptyDirection())).toBe(false);
    expect(() => readLinkStudy(JSON.stringify(emptyStudy()))).toThrow();
    expect(() => readLinkStudy(JSON.stringify({ ...study, version: 2 }))).toThrow();
    expect(() => readLinkStudy(JSON.stringify({ ...study, aller: { ...direction, stops: [{ ...direction.stops[0], id: 4 }, direction.stops[1]] } }))).toThrow();
    expect(validDirection({ ...direction, segments: [{ ...direction.segments[0], minutes: "0" }] })).toBe(false);
  });
  it("ne déclare pas absente une ligne pour un arrêt proposé", () => {
    const network = { lines: [] } as unknown as SibraData;
    const stop = { id: "", name: "Nouveau", coordinates: [6, 45] as [number, number] };
    expect(matchingVariants(network, [stop, { ...stop, id: "a" }])).toBeNull();
  });
});
