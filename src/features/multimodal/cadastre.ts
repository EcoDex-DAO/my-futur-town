import type { FeatureCollection } from "geojson";
import type { Parcel } from "./project-zone";

const endpoint = "https://apicarto.ign.fr/api/cadastre/parcelle";
const pageSize = 1000;
const maxParcels = 5000;

/** Charge les géométries entières, sans utiliser les fragments rendus par la carte. */
export async function fetchCadastre(bounds: { west: number; south: number; east: number; north: number }, signal: AbortSignal): Promise<FeatureCollection<Parcel["geometry"], Parcel["properties"]>> {
  const { west, south, east, north } = bounds;
  if (![west, south, east, north].every(Number.isFinite) || west >= east || south >= north || west < -180 || east > 180 || south < -90 || north > 90) throw Error("Zone invalide");
  const geom = JSON.stringify({ type: "Polygon", coordinates: [[[west, south], [east, south], [east, north], [west, north], [west, south]]] });
  const features: Parcel[] = [];
  for (let start = 0; start < maxParcels; start += pageSize) {
    const params = new URLSearchParams({ geom, _start: String(start), _limit: String(pageSize) });
    const response = await fetch(`${endpoint}?${params}`, { signal });
    if (!response.ok) throw Error("Cadastre indisponible");
    const data = await response.json();
    if (data.type !== "FeatureCollection" || !Array.isArray(data.features) || typeof data.numberMatched !== "number") throw Error("Réponse cadastrale invalide");
    if (data.numberMatched > maxParcels) throw Error("Zoomez davantage pour afficher toutes les parcelles.");
    for (const feature of data.features) {
      const id = feature?.properties?.idu;
      if (typeof id !== "string" || !id || !["Polygon", "MultiPolygon"].includes(feature.geometry?.type)) throw Error("Parcelle incompatible");
      features.push({ type: "Feature", geometry: feature.geometry, properties: { id } });
    }
    if (features.length >= data.numberMatched) return { type: "FeatureCollection", features };
    if (!data.features.length) throw Error("Réponse cadastrale incomplète");
  }
  throw Error("Réponse cadastrale incomplète");
}
