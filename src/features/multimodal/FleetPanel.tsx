"use client";

import { useEffect, useRef, useState } from "react";
import { capacityFleet, calculateFleet, emptyTravelTimes, hourlyTransfers, nextTransfers, stopDemandPerMinute, type FleetDeparture, type Transfer, type TravelTimes } from "./fleet";
import type { Roundabout } from "./roundabout";

type Study = { minimum: string; maximum: string; walk?: string; loadingSeconds?: string; capacity?: string; times: TravelTimes };
const initial = (): Study => ({ minimum: "", maximum: "", walk: "3", loadingSeconds: "18", capacity: "", times: emptyTravelTimes() });
const fmt = (n: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(n);
const time = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, "0")} h ${String(minute % 60).padStart(2, "0")}`;
const validTimes = (values: unknown): values is (number | null)[] => Array.isArray(values) && values.length === 48 && values.every((v) => v === null || typeof v === "number" && Number.isFinite(v) && v >= 0);

function RotationTimetable({ departures, transfers, times, complete, extras }: { departures: FleetDeparture[]; transfers: Transfer[]; times: TravelTimes; complete: boolean; extras?: (number | null)[] }) {
  const [active, setActive] = useState<{ kind: "departure" | "hour"; value: number; left: number; top?: number; bottom?: number } | null>(null);
  const anchor = useRef<HTMLButtonElement | null>(null);
  const popover = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!active) return;
    const outside = (event: PointerEvent) => { const target = event.target as Node; if (!anchor.current?.contains(target) && !popover.current?.contains(target)) setActive(null); };
    const moveOutside = (event: PointerEvent) => { if (event.pointerType === "mouse") outside(event); };
    const focusOutside = (event: FocusEvent) => { const target = event.target as Node; if (!anchor.current?.contains(target) && !popover.current?.contains(target)) setActive(null); };
    const scrollOutside = (event: Event) => { if (!popover.current?.contains(event.target as Node)) setActive(null); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setActive(null); anchor.current?.focus(); } };
    document.addEventListener("pointerdown", outside); document.addEventListener("pointermove", moveOutside); document.addEventListener("focusin", focusOutside); document.addEventListener("scroll", scrollOutside, true); document.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("pointermove", moveOutside); document.removeEventListener("focusin", focusOutside); document.removeEventListener("scroll", scrollOutside, true); document.removeEventListener("keydown", key, true); };
  }, [active]);
  const open = (event: React.MouseEvent<HTMLButtonElement>, kind: "departure" | "hour", value: number) => {
    if (active?.kind === kind && active.value === value) { setActive(null); return; }
    const rect = event.currentTarget.getBoundingClientRect(); anchor.current = event.currentTarget;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - Math.min(420, window.innerWidth - 16) - 8));
    setActive({ kind, value, left, ...(window.innerHeight - rect.bottom >= 220 ? { top: rect.bottom } : { bottom: window.innerHeight - rect.top }) });
  };
  const leave = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse" && !popover.current?.contains(event.relatedTarget as Node | null)) setActive(null);
  };
  const clock = (seconds: number) => `${seconds >= 86400 ? "lendemain " : ""}${time(Math.floor(seconds / 60) % 1440)}`;
  const detail = (departure: FleetDeparture) => {
    const duration = times.outbound[Math.floor(departure.minute / 30)];
    if (duration === null || duration === undefined) return <p>Arrivée et passages proches inconnus : durée aller absente.</p>;
    const arrival = departure.minute * 60 + duration * 60;
    const nearby = nextTransfers(transfers, arrival);
    return <><h4>Départ à {time(departure.minute)}</h4><p>Arrivée théorique : <strong>{clock(arrival)}</strong><br />Passagers théoriques : <strong>{departure.seats ?? "inconnus"}</strong><br />Départs supplémentaires simultanés nécessaires : <strong>{extras?.[departures.indexOf(departure)] ?? "inconnus"}</strong></p><strong>Correspondances regroupées</strong>{departure.connections.length ? <ul>{[...departure.connections].sort((a, b) => a.departureSeconds - b.departureSeconds).map((item, index) => <li key={`${item.serviceDate ?? ""}-${item.tripId ?? index}-${item.departureSeconds}`}>{clock(item.departureSeconds)} · {item.label}{item.tripId ? ` · course ${item.tripId}` : ""}</li>)}</ul> : <p>Aucune correspondance connue.</p>}<p>Identifiants de courses théoriques ; véhicules réels inconnus.</p><strong>Prochains passages par ligne et sens</strong><p>Après la marche ; ils peuvent dépasser la fenêtre choisie.</p>{nearby.length ? <ul>{nearby.map((item, index) => <li key={`${item.serviceDate ?? ""}-${item.tripId ?? index}-${item.departureSeconds}`}>{clock(item.departureSeconds)} · {item.label}{item.tripId ? ` · course ${item.tripId}` : ""}</li>)}</ul> : <p>Aucun passage connu.</p>}</>;
  };
  const selected = active?.kind === "departure" ? departures.find((departure) => departure.minute === active.value) : undefined;
  const hourly = active?.kind === "hour" ? hourlyTransfers(transfers, active.value) : [];
  const firstHour = departures.length ? Math.floor(departures[0].minute / 60) : 0;
  const lastHour = departures.length ? Math.floor(departures[departures.length - 1].minute / 60) : 23;
  const hours = Array.from({ length: lastHour - firstHour + 1 }, (_, index) => firstHour + index);
  return <div className="rotation-schedule">
    <div className="timetable-heading">Départs théoriques de la navette</div>
    <p>Pour chaque départ : minute · passagers théoriques. Faites défiler les heures horizontalement.</p>
    <div className="timetable-scroll" role="region" aria-label="Horaires des rotations, défilement horizontal" tabIndex={0}>
      <table className="timetable rotation-timetable" aria-label="Horaires théoriques des rotations"><thead><tr>{hours.map((hour) => <th scope="col" key={hour}><button type="button" aria-label={`Passages des lignes à ${String(hour).padStart(2, "0")} h`} aria-expanded={active?.kind === "hour" && active.value === hour} aria-controls={active?.kind === "hour" && active.value === hour ? "rotation-popover" : undefined} onPointerLeave={leave} onClick={(event) => open(event, "hour", hour)}>{String(hour).padStart(2, "0")}h</button></th>)}</tr></thead><tbody><tr>{hours.map((hour) => {
        const rows = departures.filter((departure) => Math.floor(departure.minute / 60) === hour);
        return <td key={hour}>{rows.length ? rows.map((departure) => <button key={departure.minute} type="button" aria-label={`Départ ${time(departure.minute)} : ${departure.seats === null ? "nombre de passagers inconnu" : `${departure.seats} passagers théoriques`} ; passages proches`} aria-expanded={active?.kind === "departure" && active.value === departure.minute} aria-controls={active?.kind === "departure" && active.value === departure.minute ? "rotation-popover" : undefined} onPointerLeave={leave} onClick={(event) => open(event, "departure", departure.minute)}><strong>{String(departure.minute % 60).padStart(2, "0")}</strong><span> · {departure.seats ?? "?"}</span></button>) : <span>{complete ? "—" : "?"}</span>}</td>;
      })}</tr></tbody></table>
    </div>
    <p>? : donnée inconnue. Cliquez sur une minute ou une heure pour afficher les détails ; sur mobile, touchez la cellule. Échap ferme la fenêtre.</p>
    {active && <div id="rotation-popover" ref={popover} role="region" aria-label={active.kind === "hour" ? `Passages de ${time(active.value * 60)} à ${time((active.value + 1) * 60)}` : `Détail du départ de ${time(active.value)}`} className="rotation-popover" style={{ left: active.left, top: active.top, bottom: active.bottom }} onPointerLeave={(event) => { if (event.pointerType === "mouse" && !anchor.current?.contains(event.relatedTarget as Node | null)) setActive(null); }}>
      {selected && detail(selected)}
      {active.kind === "hour" && <><h4>Passages de {time(active.value * 60)} à {time((active.value + 1) * 60)}</h4><p>Navettes prévues au départ du projet : <strong>{departures.filter((item) => Math.floor(item.minute / 60) === active.value).length}</strong>.</p>{!complete && <p>Horaires incomplets : les totaux affichés peuvent être partiels.</p>}{hourly.length ? <table><thead><tr><th scope="col">Ligne</th><th scope="col">Sens</th><th scope="col">Passages</th></tr></thead><tbody>{hourly.map((item) => <tr key={`${item.line}-${item.direction}`}><td>{item.line}</td><td>{item.direction}</td><td>{item.count}</td></tr>)}</tbody></table> : <p>Aucun passage connu pour cette heure.</p>}</>}
    </div>}
  </div>;
}

export function FleetPanel({ projectId, model, transfers, calendarComplete, suggestedTimes, onDirtyChange }: { projectId: string; model: Roundabout; transfers: Transfer[]; calendarComplete: boolean; suggestedTimes: TravelTimes; onDirtyChange: (dirty: boolean) => void }) {
  const key = `mft-fleet-v1:${projectId}`;
  const [study, setStudy] = useState<Study>(initial);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const snapshot = useRef<string | null>(null);
  const baseline = useRef<string | null>(null);
  useEffect(() => {
    setReady(false);
    try {
      const raw = localStorage.getItem(key); snapshot.current = raw;
      if (raw) {
        const value = JSON.parse(raw) as Study;
        if (typeof value.minimum !== "string" || typeof value.maximum !== "string" || (value.walk !== undefined && typeof value.walk !== "string") || (value.loadingSeconds !== undefined && typeof value.loadingSeconds !== "string") || (value.capacity !== undefined && typeof value.capacity !== "string") || !value.times || typeof value.times.source !== "string" || typeof value.times.date !== "string" || !validTimes(value.times.outbound) || !validTimes(value.times.inbound)) throw Error();
        const restored = { ...value, walk: value.walk ?? "3", loadingSeconds: value.loadingSeconds ?? "18", capacity: value.capacity ?? "" }; baseline.current = JSON.stringify(restored); setStudy(restored);
      } else { const fresh = { ...initial(), times: suggestedTimes }; baseline.current = JSON.stringify(fresh); setStudy(fresh); }
      setReady(true); setMessage("");
    } catch { setMessage("Données illisibles : elles sont conservées et la sauvegarde est désactivée."); }
  }, [key]);
  useEffect(() => {
    if (!ready || !suggestedTimes.source.startsWith("Horaires théoriques SIBRA,")) return;
    setStudy((current) => {
      if (!current.times.source.startsWith("Horaires théoriques SIBRA,") || current.times.source.endsWith(" ; valeurs modifiées manuellement")) return current;
      if (JSON.stringify(current.times) === JSON.stringify(suggestedTimes)) return current;
      return { ...current, times: suggestedTimes };
    });
  }, [ready, suggestedTimes]);
  useEffect(() => { if (ready) onDirtyChange(JSON.stringify(study) !== baseline.current); }, [ready, study, onDirtyChange]);
  const walk = study.walk?.trim() ? Number(study.walk) : NaN;
  const validWalk = Number.isFinite(walk) && walk >= 0;
  const loadingSeconds = study.loadingSeconds?.trim() ? Number(study.loadingSeconds) : NaN;
  const validLoading = Number.isFinite(loadingSeconds) && loadingSeconds >= 0;
  const capacity = study.capacity?.trim() ? Number(study.capacity) : null;
  const validCapacity = capacity !== null && Number.isSafeInteger(capacity) && capacity > 0;
  const arrivals = stopDemandPerMinute(model, walk);
  const min = study.minimum.trim() ? Number(study.minimum) : NaN;
  const max = study.maximum.trim() ? Number(study.maximum) : NaN;
  const valid = Number.isFinite(min) && Number.isFinite(max) && min >= 0 && max >= min;
  const completeTimes = [...study.times.outbound, ...study.times.inbound].every((v) => v !== null && Number.isFinite(v) && v >= 0);
  const stale = study.times.source.startsWith("Horaires théoriques SIBRA,") && !study.times.source.startsWith(suggestedTimes.source);
  const result = valid && transfers.length > 0 && !stale ? calculateFleet(transfers, study.times, min, max, arrivals, validLoading ? loadingSeconds : null, calendarComplete) : null;
  const fleet = result ? capacityFleet(result.departures, validCapacity ? capacity : null, calendarComplete && result.unknown === 0 && result.unmatched === 0) : null;
  const setDuration = (direction: "outbound" | "inbound", index: number, raw: string) => {
    const value = raw.trim() === "" ? null : Number(raw);
    if (value !== null && (!Number.isFinite(value) || value < 0)) return;
    setStudy((current) => { const next = [...current.times[direction]]; next[index] = value; return { ...current, times: { ...current.times, source: current.times.source.startsWith("Horaires théoriques SIBRA,") && !current.times.source.endsWith(" ; valeurs modifiées manuellement") ? current.times.source + " ; valeurs modifiées manuellement" : current.times.source, [direction]: next } }; });
  };
  const save = () => {
    try {
      if (localStorage.getItem(key) !== snapshot.current) { setMessage("Étude modifiée dans un autre onglet : aucune donnée écrasée. Rechargez avant de sauvegarder."); return; }
      const raw = JSON.stringify(study); localStorage.setItem(key, raw); snapshot.current = raw; baseline.current = raw; onDirtyChange(false); setMessage("Hypothèses enregistrées dans ce navigateur pour ce projet.");
    } catch { setMessage("Enregistrement impossible : les données existantes sont conservées."); }
  };
  return <section aria-label="Flotte et rotations"><h3>4. Flotte et rotations</h3>
    <p>Étude théorique : les voyageurs arrivent uniformément dans chaque tranche routière de deux heures, puis marchent jusqu’à l’arrêt. Aucun voyageur n’est réparti entre les lignes. Les horaires ne garantissent pas la correspondance.</p>
    <label className="project-field">Temps moyen entre voiture et arrêt (minutes)<input type="number" min="0" step="any" placeholder="Inconnu" value={study.walk ?? ""} onChange={(e) => setStudy({ ...study, walk: e.target.value })} /></label>
    {!validWalk && <p>Indiquez un temps de marche positif ou nul ; vide signifie inconnu.</p>}
    <label className="project-field">Temps de chargement et déchargement à destination (secondes)<input type="number" min="0" step="any" value={study.loadingSeconds ?? ""} onChange={(e) => setStudy({ ...study, loadingSeconds: e.target.value })} /></label>
    {!validLoading && <p>Indiquez un temps positif ou nul ; sans cette durée, le nombre de bus reste inconnu.</p>}
    <label className="project-field">Places par navette<input type="number" min="1" step="1" placeholder="Inconnu" value={study.capacity ?? ""} onChange={(e) => setStudy({ ...study, capacity: e.target.value })} /></label>
    {!validCapacity && <p>Indiquez un nombre entier de places supérieur à zéro pour estimer les bus nécessaires.</p>}
    <label className="project-field">Transfert minimal après la marche entre arrêts (minutes)<input type="number" min="0" step="any" value={study.minimum} onChange={(e) => setStudy({ ...study, minimum: e.target.value })} /></label>
    <label className="project-field">Attente maximale après la marche entre arrêts (minutes)<input type="number" min="0" step="any" value={study.maximum} onChange={(e) => setStudy({ ...study, maximum: e.target.value })} /></label>
    {!valid && <p>Renseignez deux valeurs positives ou nulles ; le maximum doit être au moins égal au minimum.</p>}
    <h4>Départs et rotations</h4><p>Les départs de la navette sont étudiés pendant le jour de référence, y compris pour rejoindre une correspondance le lendemain. Les passages compatibles sont regroupés sans priorité entre lignes. Tous les passages sont recherchés ; le nombre minimal global de navettes n’est pas garanti. Les départs du lendemain et les données de la veille ne sont pas déduits.</p>{stale && <p>Les trajets ou la date de référence ont changé depuis les durées SIBRA enregistrées : actualisez-les avant le calcul.</p>}{!calendarComplete && <p>Calendrier incomplet ou lignes de correspondance indisponibles : seuls les départs connus sont affichés. Les passagers et le nombre de bus restent inconnus.</p>}{transfers.length === 0 && <p>Aucune correspondance sélectionnée ou disponible.</p>}{!completeTimes && <p>Certaines durées des deux sens manquent ; les résultats dépendants restent inconnus.</p>}
    {result && <><p>{result.departures.length} départ(s) calculé(s) ; {result.unmatched} correspondance(s) sans départ compatible pendant le jour de référence et {result.unknown} inconnue(s). Les voyageurs sont regroupés par départ sans répartition par ligne, puis arrondis à l’entier supérieur. La fréquentation du premier départ reste inconnue.</p><RotationTimetable departures={result.departures} transfers={transfers} times={study.times} complete={calendarComplete && result.unknown === 0} extras={fleet?.extras} /><p>Départs supplémentaires simultanés nécessaires pour les passagers connus : {fleet?.knownExtras ?? "inconnu"}. Consultez chaque départ pour son détail. Ces renforts théoriques partent à la même heure et ne créent pas de nouvelles correspondances.</p><p>Au moins {fleet?.inDayMinimum ?? "un nombre inconnu de"} bus nécessaires pour les départs calculés du jour. Cette borne tient compte des retours et suppose les bus disponibles au début de la journée ; le premier départ, les cycles de la veille et les données manquantes peuvent augmenter le besoin.</p></>}
    {!result && <><p role="status">Aucun horaire calculé : {!valid ? "renseignez les attentes minimale et maximale. " : ""}{!calendarComplete ? "Choisissez au moins une ligne de correspondance et vérifiez que le calendrier est disponible. " : ""}{stale ? "Actualisez les durées des trajets ci-dessous. " : ""}</p><RotationTimetable departures={[]} transfers={transfers} times={study.times} complete={false} /></>}
    <button type="button" disabled={!ready} onClick={save}>Enregistrer les hypothèses</button> {message && <p role="status">{message}</p>}
    <details><summary>Durées et hypothèses détaillées</summary>    <h4>Temps indicatifs des trajets</h4><p>Durées en minutes selon la demi-heure de départ, dans chaque sens. Après le temps de chargement et déchargement indiqué, le bus repart vers le parc, plein ou vide. Les voyageurs du retour ne sont pas étudiés. Laissez vide si inconnu. Ne renseignez que des données que vous avez le droit de conserver : les conditions applicables aux relevés manuels Google Maps restent à vérifier.</p>
    <label className="project-field">Provenance ou hypothèse<input value={study.times.source} onChange={(e) => setStudy({ ...study, times: { ...study.times, source: e.target.value } })} /></label><label className="project-field">Date de référence<input type="date" value={study.times.date} onChange={(e) => setStudy({ ...study, times: { ...study.times, date: e.target.value } })} /></label>
    <p>Les horaires SIBRA sont planifiés et parfois interpolés. Ils ne mesurent pas le trafic et ne garantissent pas le temps de la navette. Les durées moyennes des courses encadrantes servent à estimer les tranches sans course ; aux extrémités, la durée connue la plus proche est utilisée. Sans aucune course, la durée reste inconnue.</p><button type="button" onClick={() => { if ([...study.times.outbound, ...study.times.inbound].some((value) => value !== null) && !window.confirm("Remplacer toutes les durées saisies par les horaires SIBRA disponibles ?")) return; setStudy((current) => ({ ...current, times: suggestedTimes })); }}>Utiliser les temps SIBRA disponibles</button><p>Cette action remplace les durées saisies par les estimations disponibles.</p>
    <details><summary>Renseigner les 48 tranches</summary><div className="traffic-table-wrap"><table><thead><tr><th>Départ</th><th>Aller (min)</th><th>Retour (min)</th></tr></thead><tbody>{Array.from({ length: 48 }, (_, index) => <tr key={index}><th scope="row">{time(index * 30)}</th>{(["outbound", "inbound"] as const).map((direction) => <td key={direction}><input aria-label={`${direction === "outbound" ? "Aller" : "Retour"} ${time(index * 30)} en minutes`} type="number" min="0" step="any" placeholder="Inconnu" value={study.times[direction][index] ?? ""} onChange={(e) => setDuration(direction, index, e.target.value)} /></td>)}</tr>)}</tbody></table></div></details>

    </details>

  </section>;
}
