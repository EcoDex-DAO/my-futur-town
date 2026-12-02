"use client";

import { useEffect, useRef, useState } from "react";
import { TRAFFIC_DAYS, type TrafficDay } from "./traffic-profile";
import { ROUNDABOUT_EXAMPLE_KEY, USERS, newBranch, newRoundabout, outgoing, readRoundabout, roundaboutKey, saveRoundabout, sumPercent, type Branch, type Roundabout, type UserKind } from "./roundabout";

const fmt = (n: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(n);
const numeric = (value: string) => value.trim() === "" || Number.isFinite(Number(value)) && Number(value) >= 0;
const completeOrEmpty = (values: string[]) => values.every((v) => !v.trim()) || sumPercent(values) === "valid";

export function RoundaboutPanel({ projectId, blocked, onEditingChange, example = false }: { projectId: string; blocked: boolean; onEditingChange: (editing: boolean) => void; example?: boolean }) {
  const [opened, setOpened] = useState(false);
  const [model, setModel] = useState<Roundabout>(newRoundabout);
  const [step, setStep] = useState(1);
  const [branchId, setBranchId] = useState("sevrier");
  const [user, setUser] = useState<UserKind>("travail");
  const [day, setDay] = useState<TrafficDay>("lundi");
  const [dirty, setDirty] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);
  const [error, setError] = useState("");
  const snapshot = useRef<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const key = example ? ROUNDABOUT_EXAMPLE_KEY : roundaboutKey(projectId);
  const branch = model.branches.find((item) => item.id === branchId) ?? model.branches[0];
  const destinationKeys = (b: Branch) => [...model.branches.filter((item) => item.id !== b.id).map((item) => item.id), "parking", "unknown"];
  useEffect(() => { onEditingChange(opened && dirty); return () => onEditingChange(false); }, [opened, dirty, onEditingChange]);
  useEffect(() => { if (!dirty) return; const listener = (event: BeforeUnloadEvent) => event.preventDefault(); window.addEventListener("beforeunload", listener); return () => window.removeEventListener("beforeunload", listener); }, [dirty]);
  useEffect(() => { if (opened && dialog.current && !dialog.current.open) dialog.current.showModal(); }, [opened]);
  const open = () => {
    try { const raw = localStorage.getItem(key); const value = readRoundabout(raw); snapshot.current = raw; setHasSaved(raw !== null); setModel(value); setBranchId(value.branches[0].id); setStep(1); setError(""); setDirty(false); setOpened(true); }
    catch { setError("Lecture impossible : les données existantes sont conservées."); }
  };
  const close = () => {
    if (dirty && !window.confirm("Fermer sans enregistrer les modifications du giratoire ?")) return;
    dialog.current?.close(); setOpened(false); setDirty(false); setError("");
  };
  const change = (next: Roundabout) => { setModel(next); setDirty(true); setError(""); };
  const updateBranch = (id: string, patch: Partial<Branch>) => change({ ...model, branches: model.branches.map((b) => b.id === id ? { ...b, ...patch } : b) });
  const save = () => {
    try { snapshot.current = saveRoundabout(localStorage, key, snapshot.current, model); setHasSaved(true); setDirty(false); setError(example ? "Brouillon d’exemple enregistré dans ce navigateur." : "Giratoire enregistré dans ce navigateur."); }
    catch (e) { setError(e instanceof Error && e.message === "Conflit entre onglets" ? "Les données ont changé dans un autre onglet : aucun écrasement. Copiez votre saisie avant de recharger." : "Enregistrement impossible. Les données existantes restent intactes et votre saisie reste affichée."); }
  };
  const next = () => {
    if (step === 1 && (model.branches.length < 2 || model.branches.some((b) => !b.name.trim() || !numeric(b.volume)))) { setError("Indiquez au moins deux branches nommées et des volumes positifs ou laissés inconnus."); return; }
    if (step === 2 && model.branches.some((b) => !completeOrEmpty(USERS.map((u) => b.users[u])) || !completeOrEmpty(destinationKeys(b).map((key) => b.destinations[key] ?? "")))) { setError("Pour chaque répartition, laissez toutes les cases vides ou complétez-les jusqu’à 100 % ; utilisez zéro quand la part est nulle."); return; }
    setStep(step + 1); setError("");
  };
  const targets = branch ? destinationKeys(branch) : [];
  const profilesValid = model.branches.every((b) => USERS.every((u) => TRAFFIC_DAYS.every((d) => sumPercent(b.profiles[u][d]) === "valid")));
  return <section className="roundabout-entry" aria-label="Étape 3 : circulation autour du projet">
    {example ? <><h3>Exemple Trésum + Providence</h3><p>Brouillon indépendant, sans zone définie. Les volumes, destinations et occupation sont inconnus ; seuls les profils exploratoires convenus sont préremplis. Il ne consulte ni ne remplace votre projet enregistré.</p></> : <><h3>3. Circulation autour du projet</h3><p>Étudiez les entrées et les destinations avec un rond-point fictif commun aux deux giratoires proches.</p></>}
    <button type="button" disabled={blocked} onClick={open}>{example ? "Ouvrir l’exemple" : "Définir la circulation"}</button>
    {!opened && error && <p role="alert">{error}</p>}
    {opened && <dialog ref={dialog} className="roundabout-dialog" aria-labelledby="roundabout-title" onCancel={(event) => { event.preventDefault(); close(); }}>
      <header className="roundabout-header"><div><h2 id="roundabout-title">Circulation autour du projet</h2><p>Rond-point fictif · Étape {step} sur 3</p></div><button type="button" onClick={close}>Fermer</button></header>
      <div className="roundabout-body">
        <p>Les deux giratoires sont représentés par un seul point fictif. Les branches sont des directions d’étude, pas des tracés vérifiés ni des comptages.</p>
        {step === 1 && <><h3>1. Branches et véhicules entrants</h3><p>Ajoutez ou renommez les branches. Laissez vide une donnée inconnue ; zéro signifie aucun véhicule.</p>
          <svg className="roundabout-diagram" viewBox="0 0 400 240" role="img" aria-label="Schéma fictif des branches autour du rond-point"><circle cx="200" cy="120" r="32" fill="none" stroke="currentColor" strokeWidth="6" />{model.branches.map((b, i) => { const angle = 2 * Math.PI * i / model.branches.length - Math.PI / 2; const x = Math.cos(angle), y = Math.sin(angle); return <g key={b.id}><line x1={200 + x * 35} y1={120 + y * 35} x2={200 + x * 72} y2={120 + y * 72} stroke="currentColor" strokeWidth="3" /><text x={200 + x * 105} y={124 + y * 102} textAnchor="middle">{i + 1}</text></g>; })}</svg><p>Les numéros du schéma correspondent aux branches ci-dessous. Le dessin ne représente pas leur géographie réelle.</p>
          {model.branches.map((b, i) => <fieldset key={b.id} className="roundabout-branch"><legend>Branche {i + 1}</legend><label>Nom<input value={b.name} onChange={(e) => updateBranch(b.id, { name: e.target.value })} /></label><label>Véhicules entrants par jour<input type="number" min="0" step="any" placeholder="Inconnu" value={b.volume} onChange={(e) => updateBranch(b.id, { volume: e.target.value })} /></label><label>Source<input placeholder="Inconnue" value={b.source} onChange={(e) => updateBranch(b.id, { source: e.target.value })} /></label><label>Période<input placeholder="Inconnue" value={b.period} onChange={(e) => updateBranch(b.id, { period: e.target.value })} /></label>{model.branches.length > 2 && <button type="button" onClick={() => { if (!window.confirm("Retirer cette branche et ses données du brouillon ?")) return; const branches = model.branches.filter((item) => item.id !== b.id).map((item) => { const destinations = { ...item.destinations }; delete destinations[b.id]; return { ...item, destinations }; }); change({ ...model, branches }); if (branchId === b.id) setBranchId(branches[0].id); }}>Retirer cette branche</button>}</fieldset>)}
          <button type="button" onClick={() => change({ ...model, branches: [...model.branches, newBranch(crypto.randomUUID(), "")] })}>Ajouter une branche</button></>}
        {step >= 2 && branch && <label className="project-field">Branche entrante<select value={branch.id} onChange={(e) => setBranchId(e.target.value)}>{model.branches.map((b) => <option value={b.id} key={b.id}>{b.name}</option>)}</select></label>}
        {step === 2 && branch && <><h3>2. Usagers et destinations</h3><p>Pour chaque liste, complétez toutes les parts à 100 % ou laissez-la entièrement inconnue. Les deux listes sont indépendantes : leur croisement ne peut pas être déduit.</p>
          <fieldset className="roundabout-grid"><legend>Catégories d’usagers (%)</legend>{USERS.map((u) => <label key={u}>{u}<input type="number" min="0" max="100" step="any" placeholder="Inconnu" value={branch.users[u]} onChange={(e) => updateBranch(branch.id, { users: { ...branch.users, [u]: e.target.value } })} /></label>)}</fieldset>
          <fieldset className="roundabout-grid"><legend>Destinations depuis {branch.name} (%)</legend>{targets.map((key) => <label key={key}>{key === "parking" ? "Parking" : key === "unknown" ? "Inconnue" : model.branches.find((b) => b.id === key)?.name}<input type="number" min="0" max="100" step="any" placeholder="Inconnue" value={branch.destinations[key] ?? ""} onChange={(e) => updateBranch(branch.id, { destinations: { ...branch.destinations, [key]: e.target.value } })} /></label>)}</fieldset>
          <h4>Croisement des usagers et des destinations</h4><p>Les répartitions par usager et par destination ne suffisent pas à déterminer leur croisement. Ces valeurs restent inconnues : aucune répartition croisée n’est saisie dans cet outil. Sur petit écran, faites défiler le tableau horizontalement.</p>
          <div className="traffic-table-wrap"><table aria-label="Croisement usagers et destinations"><thead><tr><th>Usager</th>{targets.map((key) => <th key={key}>{key === "parking" ? "Parking" : key === "unknown" ? "Inconnue" : model.branches.find((b) => b.id === key)?.name}</th>)}</tr></thead><tbody>{USERS.map((u) => <tr key={u}><th scope="row">{u}</th>{targets.map((key) => <td key={key}>Inconnu</td>)}</tr>)}</tbody></table></div>
          <h4>Sorties par branche</h4><p>Le transit direct désigne ici tous les passages d’une branche à une autre sans stationnement, quel que soit le motif. Il exclut les véhicules qui ressortent du parking. Le total reste inconnu tant que ces sorties ne sont pas connues.</p><ul>{model.branches.map((b) => { const value = outgoing(model, b.id); return <li key={b.id}><strong>{b.name}</strong> : transit direct uniquement, hors sorties du parking : {value === null ? "inconnu" : `${fmt(value)} véhicules/jour`} ; total : inconnu.</li>; })}</ul><p>Les destinations inconnues restent non attribuées ; elles peuvent rendre le transit direct lui-même inconnu.</p></>}
        {step === 3 && branch && <><h3>3. Profils horaires</h3><p>Profils hypothétiques, non mesurés et non calibrés pour Annecy. Les parts de chaque profil doivent totaliser 100 %. Les valeurs initiales répartissent uniformément les six tranches exploratoires convenues.</p>
          <label className="project-field">Catégorie d’usagers<select value={user} onChange={(e) => setUser(e.target.value as UserKind)}>{USERS.map((u) => <option key={u} value={u}>{u}</option>)}</select></label><label className="project-field">Jour<select value={day} onChange={(e) => setDay(e.target.value as TrafficDay)}>{TRAFFIC_DAYS.map((d) => <option key={d}>{d}</option>)}</select></label>
          <div className="traffic-table-wrap"><table><thead><tr><th>Tranche</th><th>Part (%)</th></tr></thead><tbody>{branch.profiles[user][day].map((value, i) => <tr key={i}><th scope="row">{String(i * 2).padStart(2, "0")}–{String(i * 2 + 2).padStart(2, "0")} h</th><td><input aria-label={`Part ${i * 2}–${i * 2 + 2} h`} type="number" min="0" max="100" step="any" value={value} onChange={(e) => { const profile = [...branch.profiles[user][day]]; profile[i] = e.target.value; updateBranch(branch.id, { profiles: { ...branch.profiles, [user]: { ...branch.profiles[user], [day]: profile } } }); }} /></td></tr>)}</tbody></table></div>
          {!profilesValid && <p role="alert">Un profil doit contenir 12 parts positives ou nulles totalisant 100 %.</p>}
          <label className="project-field">Occupation initiale du parking (véhicules)<input type="number" min="0" step="any" placeholder="Inconnue" value={model.initialOccupancy} onChange={(e) => change({ ...model, initialOccupancy: e.target.value })} /></label><p>Les véhicules traversants continuent directement. Un véhicule stationné peut sortir un autre jour. Sans données de stationnement et de sortie suffisantes, l’occupation et les sorties du parking restent inconnues.</p></>}
        {error && <p role={error.includes("enregistré dans ce navigateur") ? "status" : "alert"}>{error}</p>}
      </div>
      <footer className="roundabout-footer">{step > 1 && <button type="button" onClick={() => { setStep(step - 1); setError(""); }}>Retour</button>}{step < 3 && <button type="button" onClick={next}>Valider et continuer</button>}{step === 3 && <button type="button" disabled={!profilesValid || !numeric(model.initialOccupancy)} onClick={save}>{example ? "Enregistrer le brouillon d’exemple" : "Enregistrer le giratoire"}</button>}{step < 3 && <button type="button" disabled={!dirty && (!example || hasSaved)} onClick={save}>{example ? "Enregistrer le brouillon d’exemple" : "Enregistrer le brouillon"}</button>}{example && <span>Zone inconnue · stockage distinct de vos projets.</span>}</footer>
    </dialog>}
  </section>;
}
