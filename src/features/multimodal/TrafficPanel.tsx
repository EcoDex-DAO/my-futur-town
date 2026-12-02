"use client";

import { useEffect, useRef, useState } from "react";
import { Marker, type GeoJSONSource, type Map as MapLibreMap, type MapMouseEvent } from "maplibre-gl";
import type { FeatureCollection, LineString } from "geojson";
import { calculateTrafficMinutes, TRAFFIC_DAYS, TRAFFIC_INTERVALS, type TrafficDay } from "./traffic-profile";
import { newTrafficRoad, readTraffic, saveTraffic, trafficKey, trafficNumber, type TrafficDayData, type TrafficDirection, type TrafficPlace, type TrafficStore } from "./traffic-store";

type Roads = FeatureCollection<LineString, { name: string; road: boolean; oneway?: string; trafficId?: string }>;
const empty: Roads = { type: "FeatureCollection", features: [] };
const places: [TrafficPlace, string][] = [["unknown", "Inconnue"], ["annecy", "Annecy"], ["outskirts", "Périphérie"], ["outside", "Hors Annecy"]];
const format = (value: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 3 }).format(value);

export function TrafficPanel({ projectId, map, ready, open, blocked, onEditingChange }: { projectId: string; map: MapLibreMap | null; ready: boolean; open: boolean; blocked: boolean; onEditingChange: (editing: boolean) => void }) {
  const key = trafficKey(projectId);
  const [store, setStore] = useState<TrafficStore>({ version: 1, roads: [] });
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState("");
  const [selecting, setSelecting] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [roads, setRoads] = useState<Roads>(empty);
  const [roadStatus, setRoadStatus] = useState("Chargement des routes…");
  const [roadId, setRoadId] = useState("");
  const [direction, setDirection] = useState<TrafficDirection>("forward");
  const [day, setDay] = useState<TrafficDay>("lundi");
  const snapshot = useRef<string | null>(null);
  const finishSelection = useRef<HTMLButtonElement>(null);
  const current = useRef({ selecting, open, blocked }); current.current = { selecting, open, blocked };
  const road = store.roads.find((item) => item.id === roadId);
  const entry = road?.directions[direction][day];
  const selectedIds = JSON.stringify(store.roads.map((item) => item.id));
  const selectedIdsRef = useRef(new Set<string>()); selectedIdsRef.current = new Set(store.roads.map((item) => item.id));

  useEffect(() => {
    try { const raw = localStorage.getItem(key); const value = readTraffic(raw); snapshot.current = raw; setStore(value); setRoadId(value.roads[0]?.id ?? ""); setLoaded(true); }
    catch { setMessage("Lecture du trafic impossible. Les données existantes sont conservées."); }
  }, [key]);
  useEffect(() => { onEditingChange(open && (selecting || dirty)); return () => onEditingChange(false); }, [open, selecting, dirty, onEditingChange]);
  useEffect(() => { if (selecting && window.matchMedia("(max-width: 760px)").matches) finishSelection.current?.scrollIntoView({ block: "nearest" }); }, [selecting]);
  useEffect(() => {
    if (!dirty) return;
    const preventLoss = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", preventLoss);
    return () => window.removeEventListener("beforeunload", preventLoss);
  }, [dirty]);
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch("/data/tresums/voies.json").then((response) => { if (!response.ok) throw Error(); return response.json(); }).then((data: Roads) => {
      if (data.type !== "FeatureCollection" || !Array.isArray(data.features)) throw Error();
      if (!cancelled) { setRoads({ ...data, features: data.features.filter((feature) => feature.geometry?.type === "LineString" && feature.properties?.road === true && feature.id !== undefined).map((feature) => ({ ...feature, properties: { ...feature.properties, trafficId: String(feature.id) } })) }); setRoadStatus("Routes OSM chargées : leurs tracés ne sont pas des mesures."); }
    }).catch(() => { if (!cancelled) setRoadStatus("Routes indisponibles. Les données enregistrées restent conservées."); });
    return () => { cancelled = true; };
  }, [open]);
  useEffect(() => {
    if (!map || !ready || !open) return;
    map.addSource("traffic-roads", { type: "geojson", data: empty, attribution: '© <a href="https://www.openstreetmap.org/copyright">contributeurs OpenStreetMap</a> — ODbL' });
    map.addSource("traffic-selected", { type: "geojson", data: empty });
    map.addLayer({ id: "traffic-roads-line", type: "line", source: "traffic-roads", paint: { "line-color": "#a0442f", "line-width": 5, "line-opacity": 0.8 } });
    map.addLayer({ id: "traffic-selected-line", type: "line", source: "traffic-selected", paint: { "line-color": "#007d73", "line-width": 7 } });
    const click = (event: MapMouseEvent) => {
      if (!current.current.open || !current.current.selecting || current.current.blocked) return;
      const feature = map.queryRenderedFeatures([[event.point.x - 8, event.point.y - 8], [event.point.x + 8, event.point.y + 8]], { layers: ["traffic-roads-line"] })[0];
      if (!feature || typeof feature.properties?.trafficId !== "string") { setMessage("Aucune route trouvée ici. Touchez une ligne rouge."); return; }
      const id = feature.properties.trafficId, name = String(feature.properties?.name || "Route sans nom");
      if (selectedIdsRef.current.has(id)) { setRoadId(id); setMessage("Ce tronçon est déjà retenu. Choisissez une autre ligne ou terminez la sélection."); return; }
      selectedIdsRef.current.add(id);
      const osmOrientation = feature.properties.oneway === "-1" ? "reverse" : "forward";
      setStore((previous) => previous.roads.some((item) => item.id === id) ? previous : { ...previous, roads: [...previous.roads, newTrafficRoad(id, name, osmOrientation)] });
      setRoadId(id); setDirty(true); setMessage("Tronçon ajouté au brouillon. Choisissez les suivants, puis terminez la sélection.");
    };
    map.on("click", click);
    return () => { map.off("click", click); for (const id of ["traffic-selected-line", "traffic-roads-line"]) if (map.getLayer(id)) map.removeLayer(id); for (const id of ["traffic-selected", "traffic-roads"]) if (map.getSource(id)) map.removeSource(id); };
  }, [map, ready, open]);
  useEffect(() => {
    if (!map || !ready || !open) return;
    (map.getSource("traffic-roads") as GeoJSONSource | undefined)?.setData(selecting ? roads : empty);
    const ids = new Set(JSON.parse(selectedIds) as string[]);
    (map.getSource("traffic-selected") as GeoJSONSource | undefined)?.setData({ ...roads, features: roads.features.filter((item) => ids.has(String(item.id))) });
  }, [map, ready, open, selecting, roads, selectedIds]);
  useEffect(() => {
    if (!map || !open || !road) return;
    const feature = roads.features.find((item) => String(item.id) === road.id);
    const coordinates = feature?.geometry.coordinates;
    if (!coordinates || coordinates.length < 2) return;
    const markers = [coordinates[0], coordinates[coordinates.length - 1]].map((point, index) => {
      const element = document.createElement("div"); element.className = "traffic-endpoint"; element.textContent = index ? "B" : "A"; element.setAttribute("aria-label", `Extrémité ${element.textContent}`);
      return new Marker({ element }).setLngLat([point[0], point[1]]).addTo(map);
    });
    return () => markers.forEach((marker) => marker.remove());
  }, [map, open, road?.id, roads]);

  const update = (change: Partial<TrafficDayData>) => {
    if (!road) return;
    setStore((previous) => ({ ...previous, roads: previous.roads.map((item) => item.id !== road.id ? item : { ...item, directions: { ...item.directions, [direction]: { ...item.directions[direction], [day]: { ...item.directions[direction][day], ...change } } } }) }));
    setDirty(true); setMessage("Modifications non enregistrées.");
  };
  const save = () => {
    try { snapshot.current = saveTraffic(localStorage, key, snapshot.current, store); setDirty(false); setMessage("Tronçons enregistrés dans ce navigateur."); }
    catch (error) { setMessage(error instanceof Error && error.message === "Conflit entre onglets" ? "Le trafic a changé dans un autre onglet. Copiez votre saisie avant de recharger ; aucun écrasement n’a eu lieu." : "Enregistrement impossible. Vérifiez le stockage du navigateur ; votre saisie reste affichée."); }
  };
  const discard = () => {
    if (!window.confirm("Abandonner les modifications de trafic non enregistrées ? Les données enregistrées ne seront pas modifiées.")) return;
    const restored = readTraffic(snapshot.current);
    setStore(restored); setRoadId(restored.roads[0]?.id ?? ""); setDirty(false); setSelecting(false); setMessage("Modifications abandonnées. Les données enregistrées sont conservées.");
  };
  const profile = entry?.profile.map((value) => trafficNumber(value) ?? NaN) ?? [];
  const volume = entry ? trafficNumber(entry.volume) : null;
  const result = entry ? calculateTrafficMinutes(volume, profile) : null;
  const hourly = result?.status === "valid" ? Array.from({ length: 24 }, (_, hour) => result.minutes.slice(hour * 60, hour * 60 + 60).reduce((a, b) => a + b, 0)) : null;
  const maxHour = Math.max(...(hourly ?? []), 1);

  return <section className={`traffic-panel${selecting ? " is-selecting" : ""}`} aria-label="Étape 3 : tronçons du projet">
    <h3>3. Choisir les tronçons</h3>
    <p>Sélectionnez les tronçons à lier au projet. Leur sens suit le tracé OpenStreetMap ; vous pouvez l’inverser. Vérifiez la circulation sur le terrain.</p>
    <p role="status">{roadStatus}</p>
    <div className="project-actions"><button type="button" disabled={!loaded || !ready || blocked || selecting || roads.features.length === 0} onClick={() => { setSelecting(true); setMessage(""); }}>Choisir des tronçons sur la carte</button>{selecting && <button ref={finishSelection} type="button" onClick={() => setSelecting(false)}>Terminer la sélection</button>}<button type="button" disabled={!loaded || !dirty} onClick={save}>Enregistrer les tronçons</button>{dirty && <button type="button" onClick={discard}>Abandonner les modifications</button>}</div>
    {selecting && <p role="status">Touchez plusieurs routes rouges sur la carte. Les tronçons retenus sont en vert. Terminez la sélection, puis enregistrez le trafic.</p>}
    {message && <p role="status">{message}</p>}
    {!store.roads.length && <p>Aucun tronçon retenu ; aucune donnée de trafic n’est renseignée.</p>}
    {store.roads.length > 0 && <><label className="project-field">Tronçon retenu<select value={roadId} onChange={(event) => setRoadId(event.target.value)}>{store.roads.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.id})</option>)}</select></label>
      {road && <><p>Les repères A et B indiquent les extrémités du tracé OSM. Les sens sont indépendants ; vérifiez leur circulation réelle.</p><button type="button" disabled={selecting} onClick={() => { if (window.confirm("Retirer ce tronçon et toutes ses données de trafic du brouillon ?")) { const remaining = store.roads.filter((item) => item.id !== road.id); setStore({ ...store, roads: remaining }); setRoadId(remaining[0]?.id ?? ""); setDirty(true); setMessage("Modification non enregistrée."); } }}>Retirer ce tronçon</button>
        {roadStatus.startsWith("Routes OSM chargées") && !roads.features.some((feature) => String(feature.id) === road.id) && <p role="alert">Ce tronçon enregistré ne figure plus dans l’extrait des routes. Ses données sont conservées, mais son tracé et ses repères sont indisponibles.</p>}
        <label className="project-field">Sens du tronçon<select value={road.orientation ?? (roads.features.find((feature) => String(feature.id) === road.id)?.properties.oneway === "-1" ? "reverse" : "forward")} onChange={(event) => { const orientation = event.target.value as TrafficDirection; setStore((previous) => ({ ...previous, roads: previous.roads.map((item) => item.id === road.id ? { ...item, orientation } : item) })); setDirty(true); setMessage("Modification non enregistrée."); }}><option value="forward">A vers B</option><option value="reverse">B vers A</option></select></label>
        <p>A et B suivent l’ordre des coordonnées OSM. Le sens choisi décrit ce tronçon pour le projet ; il ne modifie pas OpenStreetMap et ne confirme pas une règle de circulation.</p>
        <details><summary>Données de trafic précédentes</summary><p>Les données déjà saisies restent disponibles ici. Les profils proposés sont hypothétiques et non calibrés pour Annecy.</p>
        <label className="project-field">Sens du trafic<select value={direction} onChange={(event) => setDirection(event.target.value as TrafficDirection)}><option value="forward">A vers B</option><option value="reverse">B vers A</option></select></label>
        <label className="project-field">Jour<select value={day} onChange={(event) => setDay(event.target.value as TrafficDay)}>{TRAFFIC_DAYS.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        {entry && <><label className="project-field">Volume journalier<input type="number" min="0" step="any" value={entry.volume} onChange={(event) => update({ volume: event.target.value })} placeholder="Inconnu" /></label>
          <label className="project-field">Unité<input value={entry.unit} onChange={(event) => update({ unit: event.target.value })} /></label>
          <label className="project-field">Véhicules concernés<input value={entry.modes} onChange={(event) => update({ modes: event.target.value })} placeholder="Inconnus" /></label>
          <label className="project-field">Date de la donnée<input type="date" value={entry.date} onChange={(event) => update({ date: event.target.value })} /></label>
          <label className="project-field">Type de jour<input value={entry.dayType} onChange={(event) => update({ dayType: event.target.value })} /></label>
          <label className="project-field">Nature de la valeur<select value={entry.provenance} onChange={(event) => update({ provenance: event.target.value as TrafficDayData["provenance"] })}><option value="unknown">Inconnue</option><option value="assumption">Hypothèse</option><option value="estimate">Estimation</option><option value="measurement">Mesure</option></select></label>
          <label className="project-field">Source<input value={entry.source} onChange={(event) => update({ source: event.target.value })} placeholder="Inconnue" /></label>
          {([['origin', 'Origine'], ['destination', 'Destination']] as const).map(([field, label]) => <label className="project-field" key={field}>{label}<select value={entry[field]} onChange={(event) => update({ [field]: event.target.value as TrafficPlace })}>{places.map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>)}
          <label className="project-field">Trafic traversant qui continue en voiture ?<select value={entry.throughByCar} onChange={(event) => update({ throughByCar: event.target.value as TrafficDayData["throughByCar"] })}><option value="unknown">Inconnu</option><option value="yes">Oui</option><option value="no">Non</option></select></label>
          <p>Ces indications décrivent une origine et une destination sans répartir le volume entre catégories. Le sens ne les détermine pas et aucune proportion n’est supposée. {entry.throughByCar === "yes" ? "Ce trafic reste compté ; sa captation V0 est nulle." : "La captation reste inconnue sans renseignement."} Ne pas additionner les tronçons comme des trajets distincts.</p>
          <h4>Profil sur 24 h</h4><p>Modifiez les parts de ce jour. La somme doit être égale à 100 %. Le volume est réparti uniformément dans chaque tranche.</p>
          <div className="traffic-table-wrap"><table><thead><tr><th>Tranche</th><th>Part (%)</th><th>Unités par minute en moyenne</th></tr></thead><tbody>{TRAFFIC_INTERVALS.map((interval, index) => <tr key={interval.label}><th scope="row">{interval.label}</th><td><input aria-label={`Part ${interval.label} (%)`} type="number" min="0" max="100" step="any" value={entry.profile[index]} onChange={(event) => { const next = [...entry.profile]; next[index] = event.target.value; update({ profile: next }); }} /></td><td>{result?.status === "valid" ? format(result.minutes[TRAFFIC_INTERVALS.slice(0, index).reduce((sum, item) => sum + item.minutes, 0)]) : "Inconnue"}</td></tr>)}</tbody></table></div>
          {result?.status === "invalid" && <p role="alert">{result.reason === "profile" ? "Profil invalide : indiquez six parts positives ou nulles dont la somme est 100 %." : "Volume invalide : indiquez une valeur positive ou nulle."}</p>}
          {result?.status === "unknown" && <p>Volume inconnu : aucun débit calculé.</p>}
          {hourly && <><p>Total journalier : <strong>{format(volume!)} {entry.unit || "unités/jour"}</strong>. Les barres montrent le nombre moyen par heure ; les calculs conservent les décimales.</p><div className="traffic-chart" role="img" aria-label={`Profil de ${day}, ${direction === "forward" ? "A vers B" : "B vers A"}, en valeurs moyennes par heure`}>{hourly.map((value, hour) => <div className="traffic-bar" key={hour} title={`${hour} h : ${format(value)}`}><div className="traffic-track"><span style={{ height: `${value / maxHour * 100}%` }} /></div><small>{hour % 3 === 0 ? `${hour}h` : ""}</small></div>)}</div><details><summary>Valeurs heure par heure</summary><table><thead><tr><th>Heure</th><th>Volume moyen</th></tr></thead><tbody>{hourly.map((value, hour) => <tr key={hour}><th scope="row">{hour} h – {hour + 1} h</th><td>{format(value)}</td></tr>)}</tbody></table></details></>}
        </>}</details>
      </>}
    </>}
    <p>Enregistré uniquement dans ce navigateur, pour ce projet. Aucun partage automatique entre jours, sens ou tronçons. Train hors périmètre.</p>
  </section>;
}
