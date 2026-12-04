import { describe, expect, it, vi } from "vitest";
import type { Map as MapLibreMap } from "maplibre-gl";
import { clearProjectParking, projectParkingBounds, projectParkingFeatures, syncProjectParking } from "./project-parking-map";
import type { ProjectZone } from "./project-zone";

const zone: ProjectZone = { kind: "polygon", points: [[6, 45], [6.01, 45], [6.01, 45.01], [6, 45.01]] };

describe("volume du projet", () => {
  it("utilise la zone du projet et non un contour fixe", () => {
    expect(projectParkingBounds(zone)).toEqual([[6, 45], [6.01, 45.01]]);
    const feature = projectParkingFeatures(zone).features[0];
    expect(feature.geometry.type).toBe("Polygon");
    if (feature.geometry.type === "Polygon") expect(feature.geometry.coordinates[0]).toEqual([...zone.points, zone.points[0]]);
    const parcels: ProjectZone = { kind: "parcels", parcels: [{ type: "Feature", properties: { id: "A" }, geometry: { type: "MultiPolygon", coordinates: [[[[6, 45], [6.01, 45], [6.01, 45.01], [6, 45]]]] } }] };
    expect(projectParkingFeatures(parcels).features[0].geometry).toEqual(parcels.parcels[0].geometry);
    expect(projectParkingBounds(parcels)).toEqual([[6, 45], [6.01, 45.01]]);
  });
  it("met à jour la hauteur et supprime la couche avant sa source", () => {
    const sources = new Map<string, { setData: ReturnType<typeof vi.fn> }>();
    const layers = new Set<string>();
    const events: string[] = [];
    const map = { getSource: (id: string) => sources.get(id), getLayer: (id: string) => layers.has(id), addSource: (id: string) => sources.set(id, { setData: vi.fn() }), addLayer: ({ id }: { id: string }) => layers.add(id), setPaintProperty: vi.fn(), removeLayer: (id: string) => { layers.delete(id); events.push("layer"); }, removeSource: (id: string) => { sources.delete(id); events.push("source"); } };
    syncProjectParking(map as unknown as MapLibreMap, zone, 12);
    syncProjectParking(map as unknown as MapLibreMap, zone, 15);
    expect(sources.size).toBe(1);
    expect(map.setPaintProperty).toHaveBeenCalledWith("mft-project-parking-extrusion", "fill-extrusion-height", 15);
    expect([...sources.values()][0].setData).toHaveBeenCalledWith(projectParkingFeatures(zone));
    clearProjectParking(map as unknown as MapLibreMap);
    expect(events).toEqual(["layer", "source"]);
    syncProjectParking(map as unknown as MapLibreMap, zone, 0);
    expect(sources.size).toBe(0);
  });
});
