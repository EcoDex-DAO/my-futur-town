"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import { parseSchedule, type Schedule } from "../bus/shared/bus-simulation";
import { parseSibraData, type SibraData } from "../bus/shared/sibra";
import { projectParkingBounds } from "./project-parking-map";
import type { ProjectZone } from "./project-zone";
import { directRoutes, distanceMeters, type Coordinate } from "./destination-routes";

type Saved = { destination: Coordinate; radius: number; speed: number; date: string; selectedId: string };
const validPoint = (value: unknown): value is Coordinate => Array.isArray(value) && value.length === 2 && value.every((n) => typeof n === "number" && Number.isFinite(n)) && Math.abs(value[0]) <= 180 && Math.abs(value[1]) <= 90;
const display = (value: number) => `${Math.round(value)} min`;

export function DestinationPanel({ projectId, zone, busDemand }: { projectId: string; zone: ProjectZone; busDemand: number | null }) {
  const [network, setNetwork] = useState<SibraData | null>(null);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [destination, setDestination] = useState<Coordinate | null>(null);
  const [longitude, setLongitude] = useState("");
  const [latitude, setLatitude] = useState("");
  const [radius, setRadius] = useState(5);
  const [speed, setSpeed] = useState(5);
  const [date, setDate] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [message, setMessage] = useState("");
  const [loaded, setLoaded] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);
  const rawAtLoad = useRef<string | null>(null);
  const key = `mft-destination-v1:${projectId}`;
  const bounds = useMemo(() => projectParkingBounds(zone), [zone]);
  const origin: Coordinate = [(bounds[0][0] + bounds[1][0]) / 2, (bounds[0][1] + bounds[1][1]) / 2];
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key); rawAtLoad.current = raw;
      if (raw !== null) {
        const saved = JSON.parse(raw) as Saved;
        if (!validPoint(saved.destination) || !Number.isFinite(saved.radius) || saved.radius < 2 || saved.radius > 5 || !Number.isFinite(saved.speed) || saved.speed <= 0 || typeof saved.date !== "string" || typeof saved.selectedId !== "string") throw Error();
        setDestination(saved.destination); setLongitude(String(saved.destination[0])); setLatitude(String(saved.destination[1])); setRadius(saved.radius); setSpeed(saved.speed); setDate(saved.date); setSelectedId(saved.selectedId);
      }
      setLoaded(true);
    } catch { setMessage("Données enregistrées illisibles : elles sont conservées et l’enregistrement est désactivé."); }
  }, [key]);
  useEffect(() => {
    const controller = new AbortController();
    Promise.all(["/data/sibra.json", "/data/sibra-schedule.json"].map((url) => fetch(url, { signal: controller.signal }).then((response) => { if (!response.ok) throw Error(); return response.json(); })))
      .then(([routes, timetable]) => { const n = parseSibraData(routes), s = parseSchedule(timetable); if (n.metadata.validFrom !== s.metadata.validFrom || n.metadata.validTo !== s.metadata.validTo) throw Error(); setNetwork(n); setSchedule(s); setDate((current) => current || Object.keys(s.serviceDates).sort().find((d) => new Date(`${d}T12:00:00Z`).getUTCDay() === 3 && s.serviceDates[d].length > 0) || ""); })
      .catch(() => { if (!controller.signal.aborted) setMessage("Réseau ou horaires indisponibles : les trajets sont inconnus."); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!container.current) return;
    const map = new maplibregl.Map({ container: container.current, style: "https://tiles.openfreemap.org/styles/liberty", center: origin, zoom: 13 });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), "top-right");
    const parking = new maplibregl.Marker({ color: "#1c7662" }).setLngLat(origin).setPopup(new maplibregl.Popup().setText("Centre indicatif du projet de parking")).addTo(map);
    map.on("click", (event) => { setDestination([event.lngLat.lng, event.lngLat.lat]); setLongitude(String(event.lngLat.lng)); setLatitude(String(event.lngLat.lat)); setSelectedId(""); setMessage(""); });
    map.on("error", () => setMessage("La carte ne peut pas charger toutes ses ressources. Vérifiez la connexion."));
    return () => { parking.remove(); marker.current?.remove(); marker.current = null; mapRef.current = null; map.remove(); };
  // Le projet ne change pas pendant l'ouverture du panneau.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!mapRef.current) return;
    marker.current?.remove();
    marker.current = destination ? new maplibregl.Marker({ color: "#b13f28" }).setLngLat(destination).addTo(mapRef.current) : null;
  }, [destination]);
  const routes = useMemo(() => network && schedule && destination && date ? directRoutes(network, schedule, date, origin, destination, radius, speed) : [], [network, schedule, destination, date, origin[0], origin[1], radius, speed]);
  const stops = useMemo(() => network ? [...new Map(network.lines.flatMap((line) => line.variants.flatMap((variant) => variant.stops)).map((stop) => [stop.id, stop])).values()].filter((stop) => distanceMeters(origin, stop.coordinates) <= radius * speed * 1000 / 60) : [], [network, origin[0], origin[1], radius, speed]);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const markers = stops.map((stop) => new maplibregl.Marker({ color: "#2868a0", scale: 0.65 }).setLngLat(stop.coordinates).setPopup(new maplibregl.Popup().setText(stop.name)).addTo(map));
    return () => { markers.forEach((item) => item.remove()); };
  }, [stops]);
  const selected = routes.find((route) => route.id === selectedId);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const draw = () => {
      if (map.getLayer("destination-selected-route")) map.removeLayer("destination-selected-route");
      if (map.getSource("destination-selected-route")) map.removeSource("destination-selected-route");
      if (!selected || selected.geometry.length < 2) return;
      const closest = (point: Coordinate, start: number) => selected.geometry.reduce((best, coordinate, index) => index >= start && distanceMeters(point, coordinate) < distanceMeters(point, selected.geometry[best]) ? index : best, start);
      const first = closest(selected.from.coordinates, 0), last = closest(selected.to.coordinates, first);
      if (last <= first) return;
      map.addSource("destination-selected-route", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: selected.geometry.slice(first, last + 1) } } });
      map.addLayer({ id: "destination-selected-route", type: "line", source: "destination-selected-route", paint: { "line-color": "#006b5d", "line-width": 5, "line-opacity": 0.85 } });
    };
    if (map.isStyleLoaded()) draw(); else map.once("load", draw);
    return () => { map.off("load", draw); if (map.getLayer("destination-selected-route")) map.removeLayer("destination-selected-route"); if (map.getSource("destination-selected-route")) map.removeSource("destination-selected-route"); };
  }, [selected]);
  const save = () => {
    if (!loaded || !destination || !selected || !date) { setMessage("Placez une destination et choisissez un trajet disponible avant de valider."); return; }
    try {
      if (localStorage.getItem(key) !== rawAtLoad.current) { setMessage("Ce choix a changé dans un autre onglet. Rechargez avant d’enregistrer : aucune donnée n’a été écrasée."); return; }
      const raw = JSON.stringify({ destination, radius, speed, date, selectedId }); localStorage.setItem(key, raw); rawAtLoad.current = raw; setMessage("Destination et trajet enregistrés pour ce projet. L’étape suivante sera disponible après sa réalisation.");
    } catch { setMessage("Enregistrement impossible. Les données existantes sont conservées."); }
  };
  return <section aria-label="Étape 2 : destination">
    <h3>2. Définir la destination</h3>
    <p>Usagers estimés prenant le bus : {busDemand === null ? "inconnus" : `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(busDemand)} personnes/jour`}. Cette estimation vient de la répartition précédente ; elle n’est pas automatiquement affectée au trajet choisi.</p>
    <p>Cliquez sur la carte pour placer la destination. Le repère vert indique le centre approximatif du projet, et non une entrée de parking vérifiée.</p>
    <div ref={container} style={{ height: 320, width: "100%", borderRadius: 8 }} aria-label="Carte pour placer la destination" />
    <p>{destination ? `Destination : ${destination[1].toFixed(5)}, ${destination[0].toFixed(5)}` : "Aucune destination placée."}</p>
    <details><summary>Indiquer les coordonnées au clavier</summary><label className="project-field">Longitude<input type="number" step="any" value={longitude} onChange={(event) => setLongitude(event.target.value)} /></label><label className="project-field">Latitude<input type="number" step="any" value={latitude} onChange={(event) => setLatitude(event.target.value)} /></label><button type="button" onClick={() => { const point: Coordinate = [Number(longitude), Number(latitude)]; if (!longitude.trim() || !latitude.trim() || !validPoint(point)) { setMessage("Renseignez une longitude et une latitude valides."); return; } setDestination(point); setSelectedId(""); setMessage(""); mapRef.current?.flyTo({ center: point }); }}>Placer le repère</button></details>
    <label className="project-field">Rayon de marche : {radius} minutes<input type="range" min="2" max="5" step="1" value={radius} onChange={(event) => { setRadius(Number(event.target.value)); setSelectedId(""); }} /></label>
    <label className="project-field">Vitesse de marche supposée (km/h)<input type="number" min="1" max="10" step="0.5" value={speed} onChange={(event) => { setSpeed(Number(event.target.value)); setSelectedId(""); }} /></label>
    {(speed < 1 || speed > 10 || !Number.isFinite(speed)) && <p role="alert">La vitesse doit être comprise entre 1 et 10 km/h.</p>}
    <p>La marche est estimée à vol d’oiseau : les chemins réels et l’accessibilité peuvent différer. Le rayon s’applique au départ et à l’arrivée.</p>
    <details><summary>{stops.length} arrêts proches du parking</summary><ul>{stops.map((stop) => <li key={stop.id}>{stop.name} ({stop.id}) · {Math.round(distanceMeters(origin, stop.coordinates))} m à vol d’oiseau</li>)}</ul></details>
    <label className="project-field">Jour de semaine de référence<select value={date} onChange={(event) => { setDate(event.target.value); setSelectedId(""); }}><option value="">Choisir un jour</option>{schedule && Object.keys(schedule.serviceDates).sort().filter((d) => { const day = new Date(`${d}T12:00:00Z`).getUTCDay(); return day >= 1 && day <= 5; }).map((d) => <option value={d} key={d}>{d}</option>)}</select></label>
    <p>Un départ simulé à chaque heure, de 0 h à 23 h. Temps total : marche, attente et bus direct. Les courses après minuit de la veille sont prises en compte si le calendrier de la veille est disponible. Les courses du lendemain ne sont pas recherchées ; les départs sans course trouvée restent inconnus. Le tracé GTFS reste indicatif : montée et accessibilité non garanties.</p>
    {destination && network && schedule && date && !routes.length && <p>Aucun trajet direct trouvé avec ces arrêts et ce jour. Essayez un rayon plus large ou une autre destination.</p>}
    {routes.map((route) => <label key={route.id} className="roundabout-branch"><input type="radio" name="destination-route" checked={selectedId === route.id} onChange={() => { setSelectedId(route.id); setMessage(""); }} /> Ligne {route.line} vers {route.headsign} : {route.from.name} → {route.to.name} · moyenne {display(route.mean)}, min {display(route.min)}, max {display(route.max)} · {route.available}/24 départs calculés</label>)}
    <button type="button" disabled={!loaded || !selected} onClick={save}>Valider et enregistrer la destination</button>
    {message && <p role="status">{message}</p>}
  </section>;
}
