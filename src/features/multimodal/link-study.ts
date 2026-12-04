import type { SibraData } from "../bus/shared/sibra";

export type LinkStop = { id: string; name: string; coordinates: [number, number] | null };
export type LinkSegment = { geometry: [number, number][] | null; distanceM: number | null; minutes: string; warnings: string[] };
export type LinkDirection = { stops: LinkStop[]; segments: LinkSegment[] };
export type LinkStudy = { version: 1; aller: LinkDirection; retour: LinkDirection };
export const linkStudyKey = (projectId: string) => `mft-project-link-v1:${projectId}`;
export const emptyDirection = (): LinkDirection => ({ stops: [], segments: [] });
export const emptyStudy = (): LinkStudy => ({ version: 1, aller: emptyDirection(), retour: emptyDirection() });

export function orderedMatch(haystack: string[], stops: string[]): boolean {
  if (stops.length < 2 || stops.some((id) => !id)) return false;
  let position = 0;
  for (const id of haystack) if (id === stops[position]) position++;
  return position === stops.length;
}

export function matchingVariants(network: SibraData, stops: LinkStop[]) {
  if (stops.some((stop) => !stop.id)) return null;
  const ids = stops.map((stop) => stop.id);
  return network.lines.flatMap((line) => line.variants.filter((variant) => orderedMatch(variant.stops.map((stop) => stop.id), ids)).map((variant) => ({ line: line.shortName, headsign: variant.headsign, id: variant.id })));
}

export function validDirection(direction: LinkDirection): boolean {
  return direction.stops.length >= 2 && direction.stops.length <= 12 && direction.stops.every((stop) => typeof stop.id === "string" && typeof stop.name === "string" && !!stop.name.trim() && Array.isArray(stop.coordinates) && stop.coordinates.length === 2 && stop.coordinates.every(Number.isFinite) && Math.abs(stop.coordinates[0]) <= 180 && Math.abs(stop.coordinates[1]) <= 90) && direction.segments.length === direction.stops.length - 1 && direction.segments.every((segment) => typeof segment.minutes === "string" && segment.minutes.trim() !== "" && Number.isFinite(Number(segment.minutes)) && Number(segment.minutes) > 0);
}

/** Refuse les formats inconnus ou incomplets pour ne jamais écraser des données existantes. */
export function readLinkStudy(raw: string): LinkStudy {
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== "object") throw new Error("Données illisibles");
  const study = value as LinkStudy;
  if (study.version !== 1 || !study.aller || !study.retour || !validDirection(study.aller) || !validDirection(study.retour)) throw new Error("Format de liaison inconnu");
  for (const direction of [study.aller, study.retour]) for (const segment of direction.segments) {
    if (!Array.isArray(segment.warnings) || segment.warnings.some((warning) => typeof warning !== "string") || (segment.distanceM !== null && (!Number.isFinite(segment.distanceM) || segment.distanceM < 0)) || (segment.geometry !== null && (!Array.isArray(segment.geometry) || !segment.geometry.every((point) => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite))))) throw new Error("Format de trajet inconnu");
  }
  return study;
}
