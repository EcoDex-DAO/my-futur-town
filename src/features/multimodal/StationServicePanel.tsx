"use client";

import { useEffect, useMemo, useState } from "react";
import { parseSchedule, type Schedule } from "../bus/shared/bus-simulation";
import { parseSibraData, type SibraData } from "../bus/shared/sibra";
import { stationService } from "./station-service";

const departureStops = ["0:1TRE", "0:2TRE"];
const formatTime = (seconds: number) => {
  const hours = Math.floor(seconds / 3600), minutes = Math.floor(seconds % 3600 / 60);
  return `${String(hours % 24).padStart(2, "0")} h ${String(minutes).padStart(2, "0")}${hours >= 24 ? ` le lendemain (${hours} h GTFS)` : ""}`;
};

/** Comparaison en lecture seule : les passages ne sont ni une affectation ni une capacité disponible. */
export function StationServicePanel() {
  const [expanded, setExpanded] = useState(false);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [network, setNetwork] = useState<SibraData | null>(null);
  const [error, setError] = useState("");
  const [date, setDate] = useState("");
  const [hour, setHour] = useState("");
  const [direction, setDirection] = useState<"aller" | "retour">("aller");
  useEffect(() => {
    if (!expanded || schedule) return;
    const controller = new AbortController();
    setError("");
    Promise.all(["/data/sibra-schedule.json", "/data/sibra.json"].map((url) => fetch(url, { signal: controller.signal }).then((response) => { if (!response.ok) throw Error(); return response.json(); })))
      .then(([timetable, routes]) => { const parsedSchedule = parseSchedule(timetable), parsedNetwork = parseSibraData(routes); setSchedule(parsedSchedule); setNetwork(parsedNetwork); })
      .catch(() => { if (!controller.signal.aborted) setError("Les données SIBRA sont indisponibles ou invalides. Fermez puis rouvrez cette section pour réessayer."); });
    return () => controller.abort();
  }, [expanded, schedule]);
  const stationStops = useMemo(() => [...new Map((network?.lines ?? []).flatMap((line) => line.variants.flatMap((variant) => variant.stops)).filter((stop) => /^GARE QUAI\b/i.test(stop.name)).map((stop) => [stop.id, stop])).values()], [network]);
  const matching = schedule && network && schedule.metadata.validFrom === network.metadata.validFrom && schedule.metadata.validTo === network.metadata.validTo;
  const result = schedule && matching && date && hour !== "" && stationStops.length ? stationService(schedule, { date, fromStops: direction === "aller" ? departureStops : stationStops.map((stop) => stop.id), stationStops: direction === "aller" ? stationStops.map((stop) => stop.id) : departureStops, startHour: Number(hour), durationHours: 2 }) : null;
  const nameStop = (id: string) => { const station = stationStops.find((stop) => stop.id === id); return station ? `${station.name} (${id})` : departureStops.includes(id) ? `TRÉSUM (${id})` : id; };
  return <details className="project-layers" onToggle={(event) => setExpanded(event.currentTarget.open)}><summary>Comparer les bus Trésum–gare</summary>{expanded && <section aria-label="Desserte théorique de la gare">
    <p>Cette comparaison recherche les courses qui relient un arrêt Trésum à un quai de la gare dans le sens choisi. Vérifiez le chemin depuis votre parking : la présence d’un arrêt ne garantit pas la montée à bord.</p>
    {error ? <p role="alert">{error}</p> : !schedule || !network ? <p role="status">Chargement des horaires et du réseau SIBRA…</p> : <>
      <p>Extrait GTFS SIBRA : du {schedule.metadata.validFrom} au {schedule.metadata.validTo}, fuseau {schedule.metadata.timeZone}. Source : <a href={network.metadata.sourceUrl} target="_blank" rel="noreferrer">{network.metadata.attribution}</a> · {network.metadata.license}. Les périodes concordent sans garantir la version exacte ; les horaires sont théoriques, sans charge ni capacité disponible.</p>
      {!matching ? <p role="alert">Les périodes du réseau et des horaires diffèrent : comparaison indisponible.</p> : !stationStops.length ? <p role="alert">Les quais de gare ne sont pas identifiés dans cet extrait : comparaison indisponible.</p> : <>
        <label className="project-field">Jour de service<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
        <label className="project-field">Trajet<select value={direction} onChange={(event) => setDirection(event.target.value as "aller" | "retour")}><option value="aller">Trésum vers gare</option><option value="retour">Gare vers Trésum</option></select></label>
        <label className="project-field">Début de la plage de deux heures<select value={hour} onChange={(event) => setHour(event.target.value)}><option value="">Choisir une heure</option>{Array.from({ length: 47 }, (_, i) => <option value={i} key={i}>{formatTime(i * 3600)}</option>)}</select></label>
        <p>Pour les courses après minuit rattachées à la veille, choisissez le jour de service précédent et une heure à partir de 24 h GTFS. Les correspondances finales ne sont pas vérifiées ici.</p>
        {result?.status === "out_of_coverage" ? <p role="status">Date hors couverture : horaires inconnus.</p> : result?.status === "calendar_missing" ? <p role="status">Calendrier incomplet pour ce jour : horaires inconnus.</p> : result?.status === "invalid_selection" ? <p role="alert">Vérifiez le jour et la plage horaire.</p> : result?.status === "ok" ? result.passages.length ? <div className="traffic-table-wrap"><table className="station-service-table"><caption>Passages théoriques {direction === "aller" ? "Trésum vers gare" : "gare vers Trésum"}, jour de service {date}</caption><thead><tr><th>Ligne</th><th>Sens</th><th>Départ</th><th>Arrivée</th></tr></thead><tbody>{result.passages.map((passage) => { const line = network.lines.find((item) => item.id === passage.lineId); const variant = line?.variants.find((item) => item.id === passage.variantId); return <tr key={passage.tripId}><td>{line?.shortName ?? passage.lineId}</td><td>{variant?.headsign ?? passage.directionId}</td><td>{formatTime(passage.departure)} · {nameStop(passage.fromStop)}</td><td>{formatTime(passage.arrival)} · {nameStop(passage.toStop)}</td></tr>; })}</tbody></table></div> : <p role="status">Aucune course dans cette plage selon cet extrait.</p> : <p>Choisissez un jour et une plage pour comparer les passages.</p>}
      </>}
    </>}
    <p>Le tableau défile horizontalement sur petit écran. Une correspondance, un renfort ou une nouvelle navette nécessite une étude complémentaire. Cette consultation ne modifie aucune ligne ni vos scénarios.</p>
  </section>}</details>;
}
