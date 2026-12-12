"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import { parseSchedule, type Schedule } from "../bus/shared/bus-simulation";
import { parseSibraData, type SibraData } from "../bus/shared/sibra";
import { projectParkingBounds } from "./project-parking-map";
import type { ProjectZone } from "./project-zone";
import { directRoutes, distanceMeters, type Coordinate, type DirectRoute } from "./destination-routes";
import { scheduledTravelTimes, type TravelTimes } from "./fleet";
import { connectionOptions, findConnections, groupConnectionLines, selectedTransferDepartures } from "./connections";
import { referenceDate } from "./reference-date";

type Saved = { destination: Coordinate; radius: number; speed: number; date: string; selectedId: string; returnId?: string; connectionIds?: string[] };
let cachedPublicNetwork: { network: SibraData; schedule: Schedule } | null = null;
const validPoint = (value: unknown): value is Coordinate => Array.isArray(value) && value.length === 2 && value.every((n) => typeof n === "number" && Number.isFinite(n)) && Math.abs(value[0]) <= 180 && Math.abs(value[1]) <= 90;
const display = (value: number) => `${Math.round(value)} min`;
const clockTime = (seconds: number) => `${seconds >= 86400 ? "lendemain " : ""}${String(Math.floor(seconds / 3600) % 24).padStart(2, "0")} h ${String(Math.floor(seconds / 60) % 60).padStart(2, "0")}`;

function RouteProfile({ route }: { route: DirectRoute }) {
  return <details><summary>Voir les temps heure par heure</summary>
    <p>Marche à vol d’oiseau : {Math.round(route.walkInMeters)} m jusqu’à l’arrêt, puis {Math.round(route.walkOutMeters)} m après le bus.</p>
    <table><thead><tr><th scope="col">Départ simulé</th><th scope="col">Temps total estimé</th></tr></thead><tbody>{route.samples.map((sample, hour) => <tr key={hour}><th scope="row">{hour} h</th><td>{sample === null ? "Aucune course trouvée" : display(sample)}</td></tr>)}</tbody></table>
  </details>;
}

export function DestinationPanel({ projectId, zone, busDemand, map, onValidated, returnOnly = false, connectionsOnly = false, onCancelReturn }: { projectId: string; zone: ProjectZone; busDemand: number | null; map: maplibregl.Map | null; onValidated: (summary: string, transfers: import("./fleet").Transfer[], complete: boolean, times: TravelTimes) => void; returnOnly?: boolean; connectionsOnly?: boolean; onCancelReturn?: () => void }) {
  const [network, setNetwork] = useState<SibraData | null>(null);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [destination, setDestination] = useState<Coordinate | null>(null);
  const [longitude, setLongitude] = useState("");
  const [latitude, setLatitude] = useState("");
  const [radius, setRadius] = useState(5);
  const [speed, setSpeed] = useState(5);
  const [savedDate, setSavedDate] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [returnId, setReturnId] = useState("");
  const [connectionIds, setConnectionIds] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [loaded, setLoaded] = useState(false);
  const marker = useRef<maplibregl.Marker | null>(null);
  const rawAtLoad = useRef<string | null>(null);
  const key = `mft-destination-v1:${projectId}`;
  const date = useMemo(() => schedule ? referenceDate(schedule) : "", [schedule]);
  const bounds = useMemo(() => projectParkingBounds(zone), [zone]);
  const origin: Coordinate = [(bounds[0][0] + bounds[1][0]) / 2, (bounds[0][1] + bounds[1][1]) / 2];
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key); rawAtLoad.current = raw;
      if (raw !== null) {
        const saved = JSON.parse(raw) as Saved;
        if (!validPoint(saved.destination) || !Number.isFinite(saved.radius) || saved.radius < 2 || saved.radius > 5 || !Number.isFinite(saved.speed) || saved.speed <= 0 || typeof saved.date !== "string" || typeof saved.selectedId !== "string") throw Error();
        if (saved.returnId !== undefined && typeof saved.returnId !== "string") throw Error();
        if (saved.connectionIds !== undefined && (!Array.isArray(saved.connectionIds) || saved.connectionIds.some((id) => typeof id !== "string"))) throw Error();
        setDestination(saved.destination); setLongitude(String(saved.destination[0])); setLatitude(String(saved.destination[1])); setRadius(saved.radius); setSpeed(saved.speed); setSavedDate(saved.date); setSelectedId(saved.selectedId); setReturnId(saved.returnId ?? ""); setConnectionIds(saved.connectionIds ?? []);
      }
      setLoaded(true);
    } catch { setMessage("Données enregistrées illisibles : elles sont conservées et l’enregistrement est désactivé."); }
  }, [key]);
  useEffect(() => {
    if (cachedPublicNetwork) {
      setNetwork(cachedPublicNetwork.network);
      setSchedule(cachedPublicNetwork.schedule);
      return;
    }
    const controller = new AbortController();
    Promise.all(["/data/sibra.json", "/data/sibra-schedule.json"].map((url) => fetch(url, { signal: controller.signal }).then((response) => { if (!response.ok) throw Error(); return response.json(); })))
      .then(([routes, timetable]) => { const n = parseSibraData(routes), s = parseSchedule(timetable); if (n.metadata.validFrom !== s.metadata.validFrom || n.metadata.validTo !== s.metadata.validTo) throw Error(); cachedPublicNetwork = { network: n, schedule: s }; setNetwork(n); setSchedule(s); })
      .catch(() => { if (!controller.signal.aborted) setMessage("Réseau ou horaires indisponibles : les trajets sont inconnus."); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!map) return;
    const parking = new maplibregl.Marker({ color: "#1c7662" }).setLngLat(origin).setPopup(new maplibregl.Popup().setText("Centre indicatif du projet de parking")).addTo(map);
    const click = (event: maplibregl.MapMouseEvent) => { setDestination([event.lngLat.lng, event.lngLat.lat]); setLongitude(String(event.lngLat.lng)); setLatitude(String(event.lngLat.lat)); setSelectedId(""); setReturnId(""); setConnectionIds([]); setMessage(""); };
    if (!returnOnly) map.on("click", click);
    map.easeTo({ center: origin, zoom: Math.max(map.getZoom(), 14), duration: 500 });
    return () => { map.off("click", click); parking.remove(); marker.current?.remove(); marker.current = null; };
  }, [map, origin[0], origin[1], returnOnly]);
  useEffect(() => {
    if (!map) return;
    marker.current?.remove();
    marker.current = destination ? new maplibregl.Marker({ color: "#b13f28" }).setLngLat(destination).addTo(map) : null;
  }, [map, destination]);
  const routes = useMemo(() => { if (!network || !schedule || !destination || !date) return []; const all = directRoutes(network, schedule, date, origin, destination, radius, speed, Infinity); const first = all.slice(0, 3); const saved = all.find((route) => route.id === selectedId); return saved && !first.some((route) => route.id === saved.id) ? [...first, saved] : first; }, [network, schedule, destination, date, origin[0], origin[1], radius, speed, selectedId]);
  const returnRoutes = useMemo(() => network && schedule && destination && date ? directRoutes(network, schedule, date, destination, origin, radius, speed, Infinity) : [], [network, schedule, destination, date, origin[0], origin[1], radius, speed]);
  const stops = useMemo(() => network ? [...new Map(network.lines.flatMap((line) => line.variants.flatMap((variant) => variant.stops)).map((stop) => [stop.id, stop])).values()].filter((stop) => distanceMeters(origin, stop.coordinates) <= radius * speed * 1000 / 60) : [], [network, origin[0], origin[1], radius, speed]);
  useEffect(() => {
    if (!map) return;
    const markers = stops.map((stop) => new maplibregl.Marker({ color: "#2868a0", scale: 0.65 }).setLngLat(stop.coordinates).setPopup(new maplibregl.Popup().setText(stop.name)).addTo(map));
    return () => { markers.forEach((item) => item.remove()); };
  }, [map, stops]);
  const selected = routes.find((route) => route.id === selectedId);
  const selectedReturn = returnRoutes.find((route) => route.id === returnId);
  const options = useMemo(() => network && destination ? connectionOptions(network, destination, radius, speed) : [], [network, destination, radius, speed]);
  const grouped = useMemo(() => groupConnectionLines(options, connectionIds), [options, connectionIds]);
  const connections = useMemo(() => schedule && selected && date ? options.filter((option) => grouped.selectedLineIds.includes(option.lineId)).map((option) => ({ option, result: findConnections(schedule, date, selected, option, speed) })) : [], [schedule, selected, date, options, grouped.selectedLineIds, speed]);
  useEffect(() => {
    if (!map) return;
    const draw = () => {
      const displayedRoute = returnOnly ? selectedReturn : selected;
      if (map.getLayer("destination-selected-route")) map.removeLayer("destination-selected-route");
      if (map.getSource("destination-selected-route")) map.removeSource("destination-selected-route");
      if (!displayedRoute || displayedRoute.geometry.length < 2) return;
      const closest = (point: Coordinate, start: number) => displayedRoute.geometry.reduce((best, coordinate, index) => index >= start && distanceMeters(point, coordinate) < distanceMeters(point, displayedRoute.geometry[best]) ? index : best, start);
      const first = closest(displayedRoute.from.coordinates, 0), last = closest(displayedRoute.to.coordinates, first);
      if (last <= first) return;
      map.addSource("destination-selected-route", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: displayedRoute.geometry.slice(first, last + 1) } } });
      map.addLayer({ id: "destination-selected-route", type: "line", source: "destination-selected-route", paint: { "line-color": "#006b5d", "line-width": 5, "line-opacity": 0.85 } });
    };
    if (map.isStyleLoaded()) draw(); else map.once("load", draw);
    return () => { map.off("load", draw); if (map.getLayer("destination-selected-route")) map.removeLayer("destination-selected-route"); if (map.getSource("destination-selected-route")) map.removeSource("destination-selected-route"); };
  }, [map, selected, selectedReturn, returnOnly]);
  const save = () => {
    if (!loaded || !destination || !selected || !date) { setMessage("Placez une destination et choisissez un trajet disponible avant de valider."); return; }
    if (returnId && !selectedReturn) { setMessage("Le retour enregistré n’est plus disponible. Choisissez un autre retour ou retirez ce choix avant d’enregistrer."); return; }
    try {
      if (localStorage.getItem(key) !== rawAtLoad.current) { setMessage("Ce choix a changé dans un autre onglet. Rechargez avant d’enregistrer : aucune donnée n’a été écrasée."); return; }
      const raw = JSON.stringify({ destination, radius, speed, date: rawAtLoad.current === null ? date : savedDate, selectedId, returnId: selectedReturn?.id ?? "", connectionIds }); localStorage.setItem(key, raw); rawAtLoad.current = raw; const selection = schedule ? selectedTransferDepartures(schedule, date, selected, options.filter((option) => grouped.selectedLineIds.includes(option.lineId)), speed) : { transfers: [], complete: false }; onValidated(`Ligne ${selected.line} : ${selected.from.name} → ${selected.to.name}${selectedReturn ? ` ; retour ligne ${selectedReturn.line} : ${selectedReturn.from.name} → ${selectedReturn.to.name}` : " ; retour non choisi"}`, selection.transfers, selection.complete && grouped.unavailableIds.length === 0 && grouped.selectedLineIds.length > 0, { outbound: schedule ? scheduledTravelTimes(schedule, date, selected) : Array(48).fill(null), inbound: schedule && selectedReturn ? scheduledTravelTimes(schedule, date, selectedReturn) : Array(48).fill(null), source: `Horaires théoriques SIBRA, ${date} ; aller ${selected.id}, retour ${selectedReturn?.id ?? "non choisi"}`, date });
    } catch { setMessage("Enregistrement impossible. Les données existantes sont conservées."); }
  };
  const connectionContent = selected && <section aria-label="Correspondances"><h4>Correspondances avec les lignes existantes</h4><p>Choisissez les lignes à rejoindre près de la destination : leurs deux sens sont étudiés lorsqu’ils sont disponibles. La répartition des flux entre lignes sera définie plus tard. Chaque correspondance prévoit au moins 2 minutes après la marche entre arrêts.</p>
      {grouped.lines.length === 0 && <p>Aucune ligne trouvée près de la destination.</p>}
      {grouped.lines.map((line) => <label key={line.id} className="roundabout-branch"><input type="checkbox" checked={grouped.selectedLineIds.includes(line.id)} onChange={(event) => { const checked = event.target.checked; setConnectionIds((current) => { const remaining = current.filter((id) => id !== `line:${line.id}` && !line.options.some((option) => option.id === id)); return checked ? [...remaining, `line:${line.id}`] : remaining; }); }} /> Ligne {line.line} · {new Set(line.options.flatMap((option) => option.stops.map((stop) => stop.name))).size} arrêt(s) proche(s)</label>)}
      {grouped.unavailableIds.map((id) => <p key={id}>Une ligne enregistrée n’est plus disponible avec ce rayon. <button type="button" onClick={() => setConnectionIds((current) => current.filter((item) => item !== id))}>Retirer ce choix</button></p>)}
      {connections.map(({ option, result }) => <details key={option.id}><summary>Ligne {option.line} vers {option.headsign} : {result.rows.filter((row) => row.connectingDeparture !== null).length}/{result.rows.length} arrivées avec départ trouvé</summary><p>Horaires théoriques : marche à vol d’oiseau à {speed} km/h. Recherche jusqu’à la fin du lendemain ; attente réelle, accès et montée non garantis.</p>{result.incompleteCalendar && <p>Calendrier incomplet autour du jour choisi : certaines correspondances restent inconnues.</p>}{result.rows.length === 0 ? <p>Aucune arrivée prévue trouvée pour ce trajet.</p> : <div className="timetable-scroll"><table><thead><tr><th scope="col">Départ de {selected.from.name}</th><th scope="col">Arrivée à {selected.to.name}</th><th scope="col">Correspondance</th></tr></thead><tbody>{result.rows.map((row, index) => <tr key={`${row.tripId}-${row.originDeparture}-${index}`}><td>{clockTime(row.originDeparture)}</td><td>{clockTime(row.arrival)}</td><td>{row.connectingDeparture === null || !row.connectingStop || row.walkSeconds === null || row.waitSeconds === null ? "Aucun départ trouvé dans les données disponibles" : `${clockTime(row.connectingDeparture)} · ${row.connectingStop.name} · marche ${display(row.walkSeconds / 60)} · attente après marche ${display(row.waitSeconds / 60)}`}</td></tr>)}</tbody></table></div>}</details>)}
    </section>;
  if (connectionsOnly) return <section aria-label="Choix des correspondances">
    <h3>3. Choisir les lignes de correspondance</h3>
    {!selected && <p>Le trajet aller enregistré est indisponible.</p>}
    {connectionContent}
    <button type="button" onClick={onCancelReturn}>Retour au trajet retour</button>{" "}<button type="button" disabled={!loaded || !selected || !selectedReturn} onClick={save}>Enregistrer les correspondances</button>
    {message && <p role="status">{message}</p>}
  </section>;
  if (returnOnly) return <section aria-label="Trajet retour">
    <h3>2. Définir le trajet retour</h3>
    <p>Choisissez une ligne existante du point de correspondance vers le parking. Son trajet et ses horaires sont étudiés séparément de l’aller.</p>
    <p>Les horaires SIBRA sont théoriques : ils ne mesurent pas le trafic réel. Les périodes sans course sont estimées à partir des autres durées disponibles de cette ligne.</p>
    {network && schedule && date && returnId && !selectedReturn && <p role="status">Le retour enregistré n’est pas disponible pour ce mercredi type. Il reste conservé ; choisissez un trajet proposé pour continuer.</p>}
    {!network || !schedule || !date ? <p>Chargement des horaires ou données indisponibles.</p> : returnRoutes.length === 0 ? <p>Aucun retour direct trouvé pour ce jour et ce rayon.</p> : returnRoutes.map((route) => <section key={route.id}><label className="roundabout-branch"><input type="radio" name="return-route" checked={selectedReturn?.id === route.id} onChange={() => { setReturnId(route.id); setMessage(""); }} /> Ligne {route.line} vers {route.headsign} : {route.from.name} → {route.to.name} · temps total avec marche et attente : moyenne {display(route.mean)}, min {display(route.min)}, max {display(route.max)} · {route.available}/24 départs calculés</label>{selectedReturn?.id === route.id && <RouteProfile route={route} />}</section>)}
    {selectedReturn && schedule && <details><summary>Durées du bus retour par demi-heure</summary><p>Source : horaires théoriques SIBRA du {date}. Les tranches sans course sont estimées par interpolation ou prolongement ; elles ne mesurent pas la circulation réelle.</p><div className="traffic-table-wrap"><table><thead><tr><th scope="col">Départ</th><th scope="col">Durée du bus retour</th></tr></thead><tbody>{scheduledTravelTimes(schedule, date, selectedReturn).map((duration, index) => <tr key={index}><th scope="row">{String(Math.floor(index / 2)).padStart(2, "0")} h {index % 2 ? "30" : "00"}</th><td>{duration === null ? "Inconnue" : `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(duration)} min`}</td></tr>)}</tbody></table></div></details>}
    <button type="button" onClick={onCancelReturn}>Retour au trajet aller</button>{" "}<button type="button" disabled={!loaded || !selected || !selectedReturn} onClick={save}>Enregistrer le trajet retour</button>
    {message && <p role="status">{message}</p>}
  </section>;
  return <section aria-label="Étape 2 : destination">
    <h3>1. Définir le trajet aller</h3>
    <p>Cliquez sur la carte pour placer la destination.</p>
    {!map && <p role="alert">La carte principale est indisponible.</p>}
    <p>{destination ? `Destination : ${destination[1].toFixed(5)}, ${destination[0].toFixed(5)}` : "Aucune destination placée."}</p>
    <details><summary>Indiquer les coordonnées au clavier</summary><label className="project-field">Longitude<input type="number" step="any" value={longitude} onChange={(event) => setLongitude(event.target.value)} /></label><label className="project-field">Latitude<input type="number" step="any" value={latitude} onChange={(event) => setLatitude(event.target.value)} /></label><button type="button" onClick={() => { const point: Coordinate = [Number(longitude), Number(latitude)]; if (!longitude.trim() || !latitude.trim() || !validPoint(point)) { setMessage("Renseignez une longitude et une latitude valides."); return; } setDestination(point); setSelectedId(""); setReturnId(""); setConnectionIds([]); setMessage(""); map?.flyTo({ center: point }); }}>Placer le repère</button></details>
    <label className="project-field">Rayon de marche : {radius} minutes<input type="range" min="2" max="5" step="1" value={radius} onChange={(event) => { setRadius(Number(event.target.value)); setSelectedId(""); setReturnId(""); }} /></label>
    <label className="project-field">Vitesse de marche supposée (km/h)<input type="number" min="1" max="10" step="0.5" value={speed} onChange={(event) => { setSpeed(Number(event.target.value)); setSelectedId(""); setReturnId(""); }} /></label>
    {(speed < 1 || speed > 10 || !Number.isFinite(speed)) && <p role="alert">La vitesse doit être comprise entre 1 et 10 km/h.</p>}
    <details><summary>Hypothèses et limites</summary><p>Usagers estimés prenant le bus : {busDemand === null ? "inconnus" : `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(busDemand)} personnes/jour`}. Ils ne sont pas automatiquement affectés au trajet. Le repère vert est le centre approximatif du projet. La marche est estimée à vol d’oiseau ; le rayon s’applique au départ et à l’arrivée.</p><p>Un départ simulé à chaque heure, de 0 h à 23 h. Temps total : marche, attente et bus direct. Les courses après minuit de la veille sont prises en compte si le calendrier de la veille est disponible. Les courses du lendemain ne sont pas recherchées ; les départs sans course trouvée restent inconnus. Le tracé GTFS reste indicatif : montée et accessibilité non garanties.</p></details>
    <details><summary>{stops.length} arrêts proches du parking</summary><ul>{stops.map((stop) => <li key={stop.id}>{stop.name} ({stop.id}) · {Math.round(distanceMeters(origin, stop.coordinates))} m à vol d’oiseau</li>)}</ul></details>
    <p>Horaires hebdomadaires théoriques : un mercredi type est utilisé ({date || "indisponible"}), avec son mardi et son jeudi dans les données. Ce choix est approximatif et ne représente pas nécessairement tous les jours ouvrés.</p>
    {schedule && !date && <p role="status">Aucun mercredi avec ses jours voisins n’est disponible. Les trajets et calculs correspondants restent inconnus.</p>}
    {destination && network && schedule && date && !routes.length && <p>Aucun trajet direct trouvé avec ces arrêts et ce jour. Essayez un rayon plus large ou une autre destination.</p>}
    {network && schedule && date && selectedId && !selected && <p role="status">L’aller enregistré n’est pas disponible pour ce mercredi type. Il reste conservé ; choisissez un trajet proposé pour continuer.</p>}
    {routes.length > 0 && <p>Aller : propositions classées par temps moyen des départs calculés, marche et attente comprises.</p>}
    {routes.map((route) => <label key={route.id} className="roundabout-branch"><input type="radio" name="destination-route" checked={selectedId === route.id} onChange={() => { setSelectedId(route.id); setMessage(""); }} /> Ligne {route.line} vers {route.headsign} : {route.from.name} → {route.to.name} · temps total avec marche et attente : moyenne {display(route.mean)}, min {display(route.min)}, max {display(route.max)} · {route.available}/24 départs calculés</label>)}
    {selected && <RouteProfile route={selected} />}
    <button type="button" disabled={!loaded || !selected} onClick={save}>Enregistrer le trajet aller</button>
    {message && <p role="status">{message}</p>}
  </section>;
}
