import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import type { ProjectZone, Position } from "./project-zone";

const SOURCE = "mft-project-parking-volume";
const LAYER = "mft-project-parking-extrusion";

/** Le volume couvre la zone sélectionnée, sans représenter un plan architectural. */
export function projectParkingFeatures(zone: ProjectZone): FeatureCollection<Polygon | MultiPolygon> {
  return {
    type: "FeatureCollection",
    features: zone.kind === "polygon"
      ? [{ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[...zone.points, zone.points[0]]] } }]
      : zone.parcels.map((parcel) => ({ type: "Feature", properties: {}, geometry: parcel.geometry })),
  };
}

export function projectParkingBounds(zone: ProjectZone): [[number, number], [number, number]] {
  const points: Position[] = zone.kind === "polygon" ? zone.points : zone.parcels.flatMap((parcel) => parcel.geometry.type === "Polygon" ? parcel.geometry.coordinates.flat() : parcel.geometry.coordinates.flat(2)) as Position[];
  return [[Math.min(...points.map((p) => p[0])), Math.min(...points.map((p) => p[1]))], [Math.max(...points.map((p) => p[0])), Math.max(...points.map((p) => p[1]))]];
}

export function clearProjectParking(map: MapLibreMap) {
  if (map.getLayer(LAYER)) map.removeLayer(LAYER);
  if (map.getSource(SOURCE)) map.removeSource(SOURCE);
}

export function syncProjectParking(map: MapLibreMap, zone: ProjectZone, height: number) {
  if (!Number.isFinite(height) || height <= 0 || height > 2000) { clearProjectParking(map); return; }
  const data = projectParkingFeatures(zone);
  const source = map.getSource(SOURCE) as GeoJSONSource | undefined;
  if (source) source.setData(data);
  else map.addSource(SOURCE, { type: "geojson", data });
  if (!map.getLayer(LAYER)) map.addLayer({ id: LAYER, type: "fill-extrusion", source: SOURCE, paint: { "fill-extrusion-color": "#c27736", "fill-extrusion-opacity": 0.8, "fill-extrusion-height": height, "fill-extrusion-base": 0 } });
  else map.setPaintProperty(LAYER, "fill-extrusion-height", height);
}
