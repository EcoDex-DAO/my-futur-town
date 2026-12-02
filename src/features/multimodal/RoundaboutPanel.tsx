"use client";

import { useEffect, useRef, useState } from "react";
import { ROUNDABOUT_EXAMPLE_KEY, newBranch, newRoundabout, movementStatus, readRoundabout, roundaboutKey, saveRoundabout, sumPercent, captureEstimate, captureRateValid, captureTotal, type Branch, type Roundabout } from "./roundabout";
import { MovementEditor, ProfileEditor } from "./RoundaboutMovements";

const numeric = (value: string) => value.trim() === "" || Number.isFinite(Number(value)) && Number(value) >= 0;

export function RoundaboutPanel({ projectId, blocked, onEditingChange, example = false }: { projectId: string; blocked: boolean; onEditingChange: (editing: boolean) => void; example?: boolean }) {
  const [opened, setOpened] = useState(false);
  const [model, setModel] = useState<Roundabout>(newRoundabout);
  const [step, setStep] = useState(1);
  const [branchId, setBranchId] = useState("sevrier");
  const [dirty, setDirty] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);
  const [error, setError] = useState("");
  const snapshot = useRef<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const key = example ? ROUNDABOUT_EXAMPLE_KEY : roundaboutKey(projectId);
  const branch = model.branches.find((item) => item.id === branchId) ?? model.branches[0];
  const destinationKeys = (b: Branch) => model.branches.filter((item) => item.id !== b.id).map((item) => item.id);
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
    if (step === 2 && model.branches.some((b) => movementStatus(b, model.branches) === "invalid")) { setError("Les parts doivent être comprises entre 0 et 100 % et leur somme ne peut pas dépasser 100 %."); return; }
    setStep(step + 1); setError("");
  };
  const profilesValid = model.branches.every((b) => destinationKeys(b).every((id) => {
    const share = b.movements?.[id] ?? "";
    const volume = b.volume.trim() && share.trim() ? Number(b.volume) * Number(share) / 100 : null;
    const p = b.movementProfiles?.[id];
    return volume === null || volume === 0 ? !p || sumPercent(p.shares) === "valid" : !!p && sumPercent(p.shares) === "valid";
  }));
  return <section className="roundabout-entry" aria-label="Étape 3 : circulation autour du projet">
    {example ? <><h3>Exemple Trésum + Providence</h3><p>Brouillon indépendant, sans zone définie. Les volumes et répartitions sont inconnus. Il ne consulte ni ne remplace votre projet enregistré.</p></> : <><h3>3. Circulation autour du projet</h3><p>Étudiez les entrées et les destinations avec un rond-point fictif commun aux deux giratoires proches.</p></>}
    <button type="button" disabled={blocked} onClick={open}>{example ? "Ouvrir l’exemple" : "Définir la circulation"}</button>
    {!opened && error && <p role="alert">{error}</p>}
    {opened && <dialog ref={dialog} className="roundabout-dialog" aria-labelledby="roundabout-title" onCancel={(event) => { event.preventDefault(); close(); }}>
      <header className="roundabout-header"><div><h2 id="roundabout-title">Circulation autour du projet</h2><p>Rond-point fictif · Étape {step} sur 4</p></div><button type="button" onClick={close}>Fermer</button></header>
      <div className="roundabout-body">
        <p>Les deux giratoires sont représentés par un seul point fictif. Les branches sont des directions d’étude, pas des tracés vérifiés ni des comptages.</p>
        {step === 1 && <><h3>1. Branches et véhicules entrants</h3><p>Ajoutez ou renommez les branches. Laissez vide une donnée inconnue ; zéro signifie aucun véhicule.</p>
          <svg className="roundabout-diagram" viewBox="0 0 400 240" role="img" aria-label="Schéma fictif des branches autour du rond-point"><circle cx="200" cy="120" r="32" fill="none" stroke="currentColor" strokeWidth="6" />{model.branches.map((b, i) => { const angle = 2 * Math.PI * i / model.branches.length - Math.PI / 2; const x = Math.cos(angle), y = Math.sin(angle); return <g key={b.id}><line x1={200 + x * 35} y1={120 + y * 35} x2={200 + x * 72} y2={120 + y * 72} stroke="currentColor" strokeWidth="3" /><text x={200 + x * 105} y={124 + y * 102} textAnchor="middle">{i + 1}</text></g>; })}</svg><p>Les numéros du schéma correspondent aux branches ci-dessous. Le dessin ne représente pas leur géographie réelle.</p>
          {model.branches.map((b, i) => <fieldset key={b.id} className="roundabout-branch"><legend>Branche {i + 1}</legend><label>Nom<input value={b.name} onChange={(e) => updateBranch(b.id, { name: e.target.value })} /></label><label>Véhicules entrants par jour<input type="number" min="0" step="any" placeholder="Inconnu" value={b.volume} onChange={(e) => updateBranch(b.id, { volume: e.target.value })} /></label><label>Source<input placeholder="Inconnue" value={b.source} onChange={(e) => updateBranch(b.id, { source: e.target.value })} /></label><label>Période<input placeholder="Inconnue" value={b.period} onChange={(e) => updateBranch(b.id, { period: e.target.value })} /></label>{model.branches.length > 2 && <button type="button" onClick={() => { if (!window.confirm("Retirer cette branche et ses données du brouillon ?")) return; const branches = model.branches.filter((item) => item.id !== b.id); change({ ...model, branches }); if (branchId === b.id) setBranchId(branches[0].id); }}>Retirer cette branche</button>}</fieldset>)}
          <button type="button" onClick={() => change({ ...model, branches: [...model.branches, newBranch(crypto.randomUUID(), "")] })}>Ajouter une branche</button></>}
        {step === 3 && branch && <label className="project-field">Branche entrante<select value={branch.id} onChange={(e) => setBranchId(e.target.value)}>{model.branches.map((b) => <option value={b.id} key={b.id}>{b.name}</option>)}</select></label>}
        {step === 2 && <MovementEditor model={model} updateBranch={updateBranch} />}
        {step === 3 && branch && <ProfileEditor model={model} branch={branch} updateBranch={updateBranch} />}
        {step === 4 && <><h3>4. Captation journalière</h3><p>Pour ce calcul, les véhicules entrants sont considérés comme des voitures. C’est une hypothèse : le résultat est une estimation, pas un comptage ni le nombre de places occupées.</p><p>Choisissez un taux pour chaque branche. Laissez vide si le taux est inconnu ; 0 % signifie aucune voiture captée.</p>
          {model.branches.map((b) => { const estimate = captureEstimate(b); const rate = b.capture?.rate ?? ""; return <fieldset key={b.id} className="roundabout-branch"><legend>{b.name}</legend><p>Flux entrant : {b.volume.trim() ? `${b.volume} véhicules/jour` : "inconnu"}</p><label>Taux de captation (%)<input type="number" min="0" max="100" step="any" placeholder="Inconnu" value={rate} aria-invalid={!captureRateValid(rate)} onChange={(e) => updateBranch(b.id, { capture: { rate: e.target.value, source: b.capture?.source ?? "" } })} /></label>{!captureRateValid(rate) && <p role="alert">Le taux doit être compris entre 0 et 100 %.</p>}<label>Provenance du taux ou hypothèse<input placeholder="Hypothèse à préciser" value={b.capture?.source ?? ""} onChange={(e) => updateBranch(b.id, { capture: { rate, source: e.target.value } })} /></label><p>Captation estimée : {estimate === null ? "inconnue" : `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(estimate)} voitures/jour`}</p></fieldset>; })}
          <p><strong>Total estimé : {captureTotal(model) === null ? "inconnu (données incomplètes)" : `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(captureTotal(model)!)} voitures/jour`}</strong></p></>}
        {error && <p role={error.includes("enregistré dans ce navigateur") ? "status" : "alert"}>{error}</p>}
      </div>
      <footer className="roundabout-footer">{step > 1 && <button type="button" onClick={() => { setStep(step - 1); setError(""); }}>Retour</button>}{step < 3 && <button type="button" onClick={next}>Valider et continuer</button>}{step === 3 && <button type="button" disabled={!profilesValid} onClick={next}>Valider et continuer</button>}{step === 4 && <button type="button" disabled={model.branches.some((b) => !captureRateValid(b.capture?.rate ?? ""))} onClick={save}>Valider et enregistrer</button>}<button type="button" disabled={!dirty && (!example || hasSaved)} onClick={save}>{example ? "Enregistrer le brouillon d’exemple" : "Enregistrer le brouillon"}</button>{step === 3 && !profilesValid && <span>Complétez chaque profil commencé et chaque flux connu non nul avant validation.</span>}{example && <span>Zone inconnue · stockage distinct de vos projets.</span>}</footer>
    </dialog>}
  </section>;
}
