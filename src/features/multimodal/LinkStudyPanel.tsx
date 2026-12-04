"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { SibraData } from "../bus/shared/sibra";
import type { Schedule } from "../bus/shared/bus-simulation";
import { stationService } from "./station-service";
import { emptyDirection, emptyStudy, linkStudyKey, matchingVariants, readLinkStudy, validDirection, type LinkDirection, type LinkSegment, type LinkStop, type LinkStudy } from "./link-study";

const emptySegment = (): LinkSegment => ({ geometry: null, distanceM: null, minutes: "", warnings: [] });
const changedStops = (stops: LinkStop[]): LinkDirection => ({ stops, segments: stops.slice(1).map(emptySegment) });
const displayTime = (seconds: number) => `${String(Math.floor(seconds / 3600)).padStart(2, "0")} h ${String(Math.floor(seconds % 3600 / 60)).padStart(2, "0")}`;

function RouteSketch({ geometry }: { geometry: [number, number][] }) {
  if (geometry.length < 2) return null;
  const lons = geometry.map((point) => point[0]), lats = geometry.map((point) => point[1]);
  const minLon = Math.min(...lons), maxLon = Math.max(...lons), minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const x = (lon: number) => 10 + 280 * (lon - minLon) / Math.max(maxLon - minLon, 0.000001);
  const y = (lat: number) => 110 - 100 * (lat - minLat) / Math.max(maxLat - minLat, 0.000001);
  return <svg viewBox="0 0 300 120" role="img" aria-label="Schéma du tracé candidat, sans fond de carte" style={{ width: "100%", maxWidth: 300, height: "auto" }}><polyline points={geometry.map(([lon, lat]) => `${x(lon)},${y(lat)}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="3" /><circle cx={x(geometry[0][0])} cy={y(geometry[0][1])} r="4" fill="currentColor" /><circle cx={x(geometry.at(-1)![0])} cy={y(geometry.at(-1)![1])} r="4" fill="currentColor" /></svg>;
}

export function LinkStudyPanel({ projectId, network, schedule, onSaved }: { projectId: string; network: SibraData | null; schedule: Schedule | null; onSaved: (study: LinkStudy | null) => void }) {
  const [study, setStudy] = useState<LinkStudy>(emptyStudy);
  const [direction, setDirection] = useState<"aller" | "retour">("aller");
  const [selected, setSelected] = useState("");
  const [date, setDate] = useState("");
  const [hour, setHour] = useState("");
  const [message, setMessage] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const rawAtLoad = useRef<string | null>(null);
  const generation = useRef(0);
  const key = linkStudyKey(projectId);
  useEffect(() => {
    try { const raw = localStorage.getItem(key); rawAtLoad.current = raw; const value = raw === null ? null : readLinkStudy(raw); setStudy(value ?? emptyStudy()); onSaved(value); setLoaded(true); }
    catch { setMessage("La liaison enregistrée est illisible ou inaccessible. Elle est conservée ; l’enregistrement est désactivé."); }
  }, [key, onSaved]);
  const stops = useMemo(() => [...new Map((network?.lines ?? []).flatMap((line) => line.variants.flatMap((variant) => variant.stops)).map((stop) => [stop.id, stop])).values()].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)), [network]);
  const current = study[direction];
  const variants = network ? matchingVariants(network, current.stops) : null;
  const ids = current.stops.map((stop) => stop.id);
  const matchingPeriods = !!schedule && !!network && schedule.metadata.validFrom === network.metadata.validFrom && schedule.metadata.validTo === network.metadata.validTo;
  const result = schedule && matchingPeriods && date && hour !== "" && ids.length >= 2 && ids.every(Boolean) ? stationService(schedule, { date, startHour: Number(hour), durationHours: 2, fromStops: [ids[0]], stationStops: [ids[ids.length - 1]], viaStops: ids.slice(1, -1) }) : null;
  const total = current.segments.length === current.stops.length - 1 && current.segments.length && current.segments.every((segment) => segment.minutes.trim() && Number(segment.minutes) > 0 && Number.isFinite(Number(segment.minutes))) ? current.segments.reduce((sum, segment) => sum + Number(segment.minutes), 0) : null;
  const update = (next: LinkDirection) => { generation.current++; setStudy((before) => ({ ...before, [direction]: next })); setMessage(""); };
  const updateStops = (next: LinkStop[]) => update(changedStops(next));
  const calculate = async () => {
    if (current.stops.length < 2 || current.stops.some((stop) => !stop.coordinates || !stop.coordinates.every(Number.isFinite))) { setMessage("Renseignez les coordonnées de chaque arrêt avant de calculer le trajet."); return; }
    const request = ++generation.current;
    setBusy(true); setMessage("");
    try {
      const segments = await Promise.all(current.stops.slice(1).map(async (stop, index): Promise<LinkSegment> => {
        try {
          const response = await fetch("/api/bus-route", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ points: [current.stops[index].coordinates, stop.coordinates] }) });
          const data = await response.json() as { status: string; geometry?: [number, number][]; distanceM?: number; warnings?: string[] };
          if (!response.ok || data.status !== "candidate" || !data.geometry || !Number.isFinite(data.distanceM)) return { ...emptySegment(), warnings: data.warnings ?? ["Trajet indisponible : saisissez une durée supposée."] };
          return { geometry: data.geometry, distanceM: data.distanceM!, minutes: String(Math.max(1, Math.round(data.distanceM! / 300))), warnings: data.warnings ?? [] };
        } catch { return { ...emptySegment(), warnings: ["Calcul routier indisponible : saisissez une durée supposée."] }; }
      }));
      if (request === generation.current) { setStudy((before) => ({ ...before, [direction]: { ...current, segments } })); setMessage("Calcul terminé. Vérifiez le sens, les avertissements et les durées proposées."); }
    } finally { setBusy(false); }
  };
  const save = () => {
    if (!validDirection(study.aller) || !validDirection(study.retour)) { setMessage("Complétez les arrêts, coordonnées et durées positives dans les deux sens avant d’enregistrer."); return; }
    try {
      if (localStorage.getItem(key) !== rawAtLoad.current) { setMessage("La liaison a changé dans un autre onglet. Rechargez avant de modifier ; aucune donnée n’a été écrasée."); return; }
      const raw = JSON.stringify(study); localStorage.setItem(key, raw); rawAtLoad.current = raw; onSaved(study); setMessage("Liaison aller-retour enregistrée dans ce navigateur pour ce projet.");
    } catch { setMessage("Enregistrement impossible. Les données existantes sont conservées."); }
  };
  return <details className="project-layers"><summary>Définir la liaison aller-retour</summary><section aria-label="Liaison du projet">
    <p>Construisez chaque sens séparément, de l’arrêt de départ à la destination. L’arrêt du parking peut être existant ou proposé. Les itinéraires et temps sont indicatifs ; aucune ligne SIBRA n’est modifiée.</p>
    {!loaded && <p role="status">{message || "Lecture de la liaison…"}</p>}
    {loaded && <>
      <label className="project-field">Sens à définir<select value={direction} onChange={(event) => { generation.current++; setDirection(event.target.value as "aller" | "retour"); setMessage(""); }}><option value="aller">Parking vers destination</option><option value="retour">Destination vers parking</option></select></label>
      <p>Ajoutez les arrêts dans l’ordre : départ, arrêts intermédiaires, arrivée. Les flèches permettent de corriger leur ordre ; toute modification efface les calculs du sens concerné.</p>
      <label className="project-field">Ajouter un arrêt existant<select value={selected} onChange={(event) => setSelected(event.target.value)}><option value="">Choisir un arrêt</option>{stops.map((stop) => <option value={stop.id} key={stop.id}>{stop.name} ({stop.id})</option>)}</select></label>
      <button type="button" disabled={!selected || current.stops.length >= 12} onClick={() => { const stop = stops.find((item) => item.id === selected); if (stop) updateStops([...current.stops, stop]); setSelected(""); }}>Ajouter cet arrêt</button>{" "}
      <button type="button" disabled={current.stops.length >= 12} onClick={() => updateStops([...current.stops, { id: "", name: "", coordinates: null }])}>Ajouter un arrêt proposé</button>
      {direction === "retour" && <p><button type="button" onClick={() => update(changedStops([...study.aller.stops].reverse()))}>Reprendre les arrêts aller en ordre inverse</button> Vérifiez le sens routier et les quais du retour.</p>}
      <ol>{current.stops.map((stop, index) => <li key={index}>
        <strong>{index === 0 ? "Départ" : index === current.stops.length - 1 ? "Arrivée" : "Intermédiaire"} {index + 1} : {stop.name || "arrêt proposé"}</strong>
        {!stop.id && <><label className="project-field">Nom de l’arrêt proposé {index + 1}<input value={stop.name} onChange={(event) => updateStops(current.stops.map((item, i) => i === index ? { ...item, name: event.target.value } : item))} /></label>{([0, 1] as const).map((axis) => <label className="project-field" key={axis}>{axis === 0 ? "Longitude" : "Latitude"} de l’arrêt {index + 1}<input type="number" step="any" value={stop.coordinates && Number.isFinite(stop.coordinates[axis]) ? stop.coordinates[axis] : ""} onChange={(event) => { const value = event.target.value; const coords: [number, number] = stop.coordinates ?? [NaN, NaN]; const next = [...coords] as [number, number]; next[axis] = value === "" ? NaN : Number(value); updateStops(current.stops.map((item, i) => i === index ? { ...item, coordinates: next } : item)); }} /></label>)}</>}
        <button type="button" disabled={index === 0} onClick={() => { const next = [...current.stops]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; updateStops(next); }}>Monter</button>{" "}<button type="button" disabled={index === current.stops.length - 1} onClick={() => { const next = [...current.stops]; [next[index], next[index + 1]] = [next[index + 1], next[index]]; updateStops(next); }}>Descendre</button>{" "}<button type="button" onClick={() => updateStops(current.stops.filter((_, i) => i !== index))}>Retirer</button>
      </li>)}</ol>
      <button type="button" disabled={busy || current.stops.length < 2} onClick={calculate}>{busy ? "Calcul en cours…" : "Proposer les trajets de ce sens"}</button>
      <p>Durées initiales calculées à 18 km/h, sans arrêt ni trafic ; modifiez-les selon vos hypothèses. Le tracé OSM est un candidat, avec accès et restrictions à vérifier. Aucune variation horaire n’est disponible ici.</p>
      {current.segments.map((segment, index) => <div key={index}><h4>{current.stops[index]?.name || "Départ"} → {current.stops[index + 1]?.name || "arrivée"}</h4><p>{segment.distanceM === null ? "Trajet et distance inconnus" : `${Math.round(segment.distanceM)} m · tracé candidat`}</p>{segment.geometry && <RouteSketch geometry={segment.geometry} />}{segment.warnings.map((warning, i) => <p key={i}>{warning}</p>)}<label className="project-field">Durée du segment {index + 1} (minutes, hypothèse)<input type="number" min="0.01" step="any" value={segment.minutes} onChange={(event) => update({ ...current, segments: current.segments.map((item, i) => i === index ? { ...item, minutes: event.target.value } : item) })} placeholder="Inconnue" /></label></div>)}
      <p>Temps total {direction} : {total === null ? "inconnu" : `${total.toLocaleString("fr-FR")} minutes`}, hors pauses et retournements.</p>
      <h4>Lignes compatibles avec les arrêts de ce sens</h4>
      {variants === null ? <p>Compatibilité inconnue : réseau indisponible ou arrêt proposé absent du GTFS.</p> : current.stops.length < 2 ? <p>Choisissez au moins deux arrêts.</p> : variants.length ? <ul>{variants.map((variant) => <li key={`${variant.line}-${variant.id}`}>Ligne {variant.line} · {variant.headsign}</li>)}</ul> : <p>Aucune variante ne dessert tous ces arrêts dans cet ordre dans l’extrait.</p>}
      <label className="project-field">Jour de service pour les courses<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
      <label className="project-field">Début des deux heures<select value={hour} onChange={(event) => setHour(event.target.value)}><option value="">Choisir</option>{Array.from({ length: 47 }, (_, i) => <option value={i} key={i}>{i} h GTFS</option>)}</select></label>
      {!matchingPeriods ? <p role="status">Réseau ou horaires indisponibles ou périodes différentes : courses inconnues.</p> : result?.status === "ok" ? result.passages.length ? <ul>{result.passages.map((passage) => <li key={passage.tripId}>Ligne {network?.lines.find((line) => line.id === passage.lineId)?.shortName ?? passage.lineId} · {displayTime(passage.departure)} → {displayTime(passage.arrival)}</li>)}</ul> : <p>Aucune course compatible dans cette plage.</p> : result ? <p role="status">{result.status === "out_of_coverage" ? "Date hors couverture : horaires inconnus." : result.status === "calendar_missing" ? "Calendrier incomplet : horaires inconnus." : "Vérifiez le jour et la plage horaire."}</p> : <p>Choisissez jour, période et arrêts existants pour comparer les courses. L’absence de service ne peut pas être conclue pour un arrêt proposé.</p>}
      <p>{schedule ? `Extrait GTFS du ${schedule.metadata.validFrom} au ${schedule.metadata.validTo}` : "Extrait GTFS indisponible"} ; heures après 24 h rattachées au jour de service. Les horaires ne garantissent pas la montée, l’accessibilité ni une correspondance.</p>
      <button type="button" disabled={busy} onClick={save}>Valider et enregistrer les deux sens</button>
      {message && <p role="status">{message}</p>}
    </>}
  </section></details>;
}
