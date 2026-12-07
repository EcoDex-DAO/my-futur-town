"use client";

import { useEffect, useMemo, useState } from "react";
import { parseSchedule, type Schedule } from "../bus/shared/bus-simulation";
import { parseSibraData, type SibraData } from "../bus/shared/sibra";
import { stationService } from "./station-service";
import { capturedBusDemandByPeriod, compareBusSchedule } from "./bus-study";
import { readRoundabout, roundaboutKey } from "./roundabout";
import { LinkStudyPanel } from "./LinkStudyPanel";
import type { LinkStudy } from "./link-study";

const departureStops = ["0:1TRE", "0:2TRE"];
const formatTime = (seconds: number) => {
  const hours = Math.floor(seconds / 3600), minutes = Math.floor(seconds % 3600 / 60);
  return `${String(hours % 24).padStart(2, "0")} h ${String(minutes).padStart(2, "0")}${hours >= 24 ? ` le lendemain (${hours} h GTFS)` : ""}`;
};

/** Comparaison en lecture seule : les passages ne sont ni une affectation ni une capacité disponible. */
export function StationServicePanel({ projectId }: { projectId: string }) {
  const [fromStop, setFromStop] = useState("");
  const [toStop, setToStop] = useState("");
  const [cadence, setCadence] = useState("");
  const [fraction, setFraction] = useState("");
  const [returnDemand, setReturnDemand] = useState("");
  const [freeSeats, setFreeSeats] = useState("");
  const [busSeats, setBusSeats] = useState("");
  const [cycle, setCycle] = useState("");
  const [demand, setDemand] = useState<number[] | null>(null);
  const num = (value: string) => value.trim() === "" ? null : Number(value);
  const [expanded, setExpanded] = useState(false);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [network, setNetwork] = useState<SibraData | null>(null);
  const [error, setError] = useState("");
  const [date, setDate] = useState("");
  const [hour, setHour] = useState("");
  const [direction, setDirection] = useState<"aller" | "retour">("aller");
  const [savedStudy, setSavedStudy] = useState<LinkStudy | null>(null);
  const [viaStops, setViaStops] = useState<string[]>([]);
  useEffect(() => {
    if (!expanded) return;
    try { const raw = localStorage.getItem(roundaboutKey(projectId)); setDemand(raw === null ? null : capturedBusDemandByPeriod(readRoundabout(raw))); } catch { setDemand(null); }
    if (schedule) return;
    const controller = new AbortController();
    setError("");
    Promise.all(["/data/sibra-schedule.json", "/data/sibra.json"].map((url) => fetch(url, { signal: controller.signal }).then((response) => { if (!response.ok) throw Error(); return response.json(); })))
      .then(([timetable, routes]) => { const parsedSchedule = parseSchedule(timetable), parsedNetwork = parseSibraData(routes); setSchedule(parsedSchedule); setNetwork(parsedNetwork); })
      .catch(() => { if (!controller.signal.aborted) setError("Les données SIBRA sont indisponibles ou invalides. Fermez puis rouvrez cette section pour réessayer."); });
    return () => controller.abort();
  }, [expanded, schedule, projectId]);
  const stationStops = useMemo(() => [...new Map((network?.lines ?? []).flatMap((line) => line.variants.flatMap((variant) => variant.stops)).filter((stop) => /^GARE QUAI\b/i.test(stop.name)).map((stop) => [stop.id, stop])).values()], [network]);
  const allStops = useMemo(() => [...new Map((network?.lines ?? []).flatMap((line) => line.variants.flatMap((variant) => variant.stops)).map((stop) => [stop.id, stop])).values()], [network]);
  const matching = schedule && network && schedule.metadata.validFrom === network.metadata.validFrom && schedule.metadata.validTo === network.metadata.validTo;
  const result = schedule && matching && date && hour !== "" && stationStops.length ? stationService(schedule, { date, fromStops: fromStop ? [fromStop] : [], stationStops: toStop ? [toStop] : [], viaStops, startHour: Number(hour), durationHours: 2 }) : null;
  const periodDemand = hour !== "" && Number(hour) < 24 && Number(hour) % 2 === 0 ? demand?.[Number(hour) / 2] ?? null : null;
  const part = num(fraction);
  const baseDemand = direction === "aller" ? periodDemand === null ? null : periodDemand * 2 : num(returnDemand);
  const passengers = baseDemand !== null && baseDemand >= 0 && part !== null && part >= 0 && part <= 100 ? baseDemand * part / 100 : null;
  const comparison = result?.status === "ok" && cadence !== "" ? compareBusSchedule(Number(hour) * 60, Number(cadence), result.passages.map((passage) => passage.departure / 60), passengers, num(freeSeats), num(busSeats), num(cycle)) : null;
  const nameStop = (id: string) => { const stop = allStops.find((item) => item.id === id); return stop ? `${stop.name} (${id})` : departureStops.includes(id) ? `TRÉSUM (${id})` : id; };
  return <details className="project-layers" onToggle={(event) => setExpanded(event.currentTarget.open)}><summary>Comparer les bus Trésum–gare</summary>{expanded && <section aria-label="Desserte théorique de la gare">
    <p>Cette comparaison recherche les courses qui relient un arrêt Trésum à un quai de la gare dans le sens choisi. Vérifiez le chemin depuis votre parking : la présence d’un arrêt ne garantit pas la montée à bord.</p>
    <LinkStudyPanel projectId={projectId} network={network} schedule={schedule} onSaved={setSavedStudy} />
    {error ? <p role="alert">{error}</p> : !schedule || !network ? <p role="status">Chargement des horaires et du réseau SIBRA…</p> : <>
      <p>Extrait GTFS SIBRA : du {schedule.metadata.validFrom} au {schedule.metadata.validTo}, fuseau {schedule.metadata.timeZone}. Source : <a href={network.metadata.sourceUrl} target="_blank" rel="noreferrer">{network.metadata.attribution}</a> · {network.metadata.license}. Les périodes concordent sans garantir la version exacte ; les horaires sont théoriques, sans charge ni capacité disponible.</p>
      <h3>Étude séparée de la demande et des renforts</h3>
      <p>Pour reprendre les arrêts enregistrés, choisissez le sens puis utilisez le bouton ci-dessous. Ajoutez les pauses et retournements au cycle complet.</p>
      {savedStudy && <><p>Temps de trajet enregistrés : aller {savedStudy.aller.segments.reduce((sum, segment) => sum + Number(segment.minutes), 0).toLocaleString("fr-FR")} min ; retour {savedStudy.retour.segments.reduce((sum, segment) => sum + Number(segment.minutes), 0).toLocaleString("fr-FR")} min, hors pauses et retournements.</p><button type="button" onClick={() => { const stops = savedStudy[direction].stops; if (stops.some((stop) => !stop.id)) { setFromStop(""); setToStop(""); setViaStops([]); return; } setFromStop(stops[0].id); setToStop(stops[stops.length - 1].id); setViaStops(stops.slice(1, -1).map((stop) => stop.id)); }}>Utiliser les arrêts enregistrés pour ce sens</button>{savedStudy[direction].stops.some((stop) => !stop.id) && <p>Un arrêt proposé n’a pas d’identifiant GTFS : les courses compatibles restent inconnues.</p>}</>}
      {!matching ? <p role="alert">Les périodes du réseau et des horaires diffèrent : comparaison indisponible.</p> : !stationStops.length ? <p role="alert">Les quais de gare ne sont pas identifiés dans cet extrait : comparaison indisponible.</p> : <>
        <label className="project-field">Jour de service<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
        <label className="project-field">Trajet<select value={direction} onChange={(event) => { setDirection(event.target.value as "aller" | "retour"); setFromStop(""); setToStop(""); setViaStops([]); }}><option value="aller">Parking vers destination</option><option value="retour">Destination vers parking</option></select></label>
        <label className="project-field">Arrêt de départ<select value={fromStop} onChange={(event) => { setFromStop(event.target.value); setViaStops([]); }}><option value="">Choisir un arrêt</option>{allStops.map((stop) => <option key={stop.id} value={stop.id}>{nameStop(stop.id)}</option>)}</select></label>
        <label className="project-field">Arrêt d’arrivée<select value={toStop} onChange={(event) => { setToStop(event.target.value); setViaStops([]); }}><option value="">Choisir un arrêt</option>{allStops.map((stop) => <option key={stop.id} value={stop.id}>{nameStop(stop.id)}</option>)}</select></label>
        {viaStops.length > 0 && <p>Arrêts intermédiaires exigés : {viaStops.map(nameStop).join(" → ")}.</p>}
        <label className="project-field">Début de la plage de deux heures<select value={hour} onChange={(event) => setHour(event.target.value)}><option value="">Choisir une heure</option>{Array.from({ length: 47 }, (_, i) => <option value={i} key={i}>{formatTime(i * 3600)}</option>)}</select></label>
        <p>Demande bus du projet pour cette tranche : {periodDemand === null ? "inconnue (enregistrez des profils complets et choisissez une tranche paire entre 0 h et 24 h)" : `${(periodDemand * 2).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} voyageurs estimés`}. Parts entre branches et taux de sortie constants dans la journée ; répartition uniforme et même tranche supposées ; le trajet vers la gare reste à confirmer. Cette demande ne représente pas automatiquement le retour.</p>
        {direction === "retour" && <label className="project-field">Voyageurs bus estimés pour le retour pendant ces deux heures<input type="number" min="0" value={returnDemand} onChange={(e) => setReturnDemand(e.target.value)} placeholder="Inconnus" /></label>}
        <label className="project-field">Part de ces voyageurs réellement supplémentaire sur cette liaison (%)<input type="number" min="0" max="100" value={fraction} onChange={(e) => setFraction(e.target.value)} placeholder="Inconnue" /></label>
        <label className="project-field">Cadence souhaitée (minutes)<input type="number" min="1" max="120" value={cadence} onChange={(e) => setCadence(e.target.value)} placeholder="Inconnue" /></label>
        <label className="project-field">Places réellement libres sur les courses existantes pendant les deux heures<input type="number" min="0" value={freeSeats} onChange={(e) => setFreeSeats(e.target.value)} placeholder="Inconnues" /></label>
        <label className="project-field">Places disponibles par départ de renfort<input type="number" min="1" value={busSeats} onChange={(e) => setBusSeats(e.target.value)} placeholder="Inconnues" /></label>
        <label className="project-field">Cycle complet aller, retour, retournements et pause (minutes)<input type="number" min="1" value={cycle} onChange={(e) => setCycle(e.target.value)} placeholder="Inconnu" /></label>
        <p>Les places libres ne figurent pas dans le GTFS. Saisissez une hypothèse pour le même sens et tronçon ; la part supplémentaire évite de compter deux fois les voyageurs déjà présents. Rythmo sert uniquement de repère de fréquence ; les lignes 26 et 27 sont à vérifier.</p>
        {comparison ? <p role="status">Écart maximal entre passages existants et bornes : {comparison.maxGap.toLocaleString("fr-FR")} min. Départs souhaités sans course proche : {comparison.missing.length}{comparison.missing.length ? ` (${comparison.missing.map((time) => formatTime(time * 60)).join(", ")})` : ""}. Départs de renfort estimés : {comparison.count ?? "inconnus"} ; véhicules simultanés estimés : {comparison.vehicles ?? "inconnus"}.</p> : cadence && result?.status === "ok" ? <p role="alert">Vérifiez les hypothèses numériques ; la cadence doit être comprise entre 1 et 120 minutes, les capacités et le cycle strictement positifs.</p> : null}
        <p>La grille rapproche chaque course d’un seul départ souhaité à une demi-cadence près. Les départs ajoutés pour capacité sont répartis théoriquement ; vérifier les intervalles réels, la charge de chaque course, le retour, les pauses et les cycles commencés avant la plage. Ce n’est ni une garantie d’attente ni une affectation. Étudiez séparément renfort de ligne et nouvelle navette ; aucune donnée n’est enregistrée ici.</p>
        <p>Pour les courses après minuit rattachées à la veille, choisissez le jour de service précédent et une heure à partir de 24 h GTFS. Les correspondances finales ne sont pas vérifiées ici.</p>
        {result?.status === "out_of_coverage" ? <p role="status">Date hors couverture : horaires inconnus.</p> : result?.status === "calendar_missing" ? <p role="status">Calendrier incomplet pour ce jour : horaires inconnus.</p> : result?.status === "invalid_selection" ? <p role="alert">Vérifiez le jour et la plage horaire.</p> : result?.status === "ok" ? result.passages.length ? <div className="traffic-table-wrap"><table className="station-service-table"><caption>Passages théoriques {nameStop(fromStop)} vers {nameStop(toStop)}, jour de service {date}</caption><thead><tr><th>Ligne</th><th>Sens</th><th>Départ</th><th>Arrivée</th></tr></thead><tbody>{result.passages.map((passage) => { const line = network.lines.find((item) => item.id === passage.lineId); const variant = line?.variants.find((item) => item.id === passage.variantId); return <tr key={passage.tripId}><td>{line?.shortName ?? passage.lineId}</td><td>{variant?.headsign ?? passage.directionId}</td><td>{formatTime(passage.departure)} · {nameStop(passage.fromStop)}</td><td>{formatTime(passage.arrival)} · {nameStop(passage.toStop)}</td></tr>; })}</tbody></table></div> : <p role="status">Aucune course dans cette plage selon cet extrait.</p> : <p>Choisissez un jour et une plage pour comparer les passages.</p>}
      </>}
    </>}
    <p>Le tableau défile horizontalement sur petit écran. Une correspondance, un renfort ou une nouvelle navette nécessite une étude complémentaire. Cette consultation ne modifie aucune ligne ni vos scénarios.</p>
  </section>}</details>;
}
