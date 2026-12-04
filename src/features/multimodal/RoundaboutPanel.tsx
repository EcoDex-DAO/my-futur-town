"use client";

import { useEffect, useRef, useState } from "react";
import { ROUNDABOUT_EXAMPLE_KEY, newBranch, newRoundabout, movementStatus, readRoundabout, roundaboutKey, saveRoundabout, sumPercent, captureEstimate, captureRateValid, captureTotal, calculateCaptureSizing, calculateCaptureModes, defaultParkingSizing, type Branch, type Roundabout } from "./roundabout";
import { MovementEditor, ProfileEditor } from "./RoundaboutMovements";

const numeric = (value: string) => value.trim() === "" || Number.isFinite(Number(value)) && Number(value) >= 0;

export function RoundaboutPanel({ projectId, blocked, onEditingChange, onShowParking, onParkingSaved, example = false, projectArea = null }: { projectId: string; blocked: boolean; onEditingChange: (editing: boolean) => void; onShowParking?: (height: number) => void; onParkingSaved?: (height: number | null) => void; example?: boolean; projectArea?: number | null }) {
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
  const sizing = model.parkingSizing ?? defaultParkingSizing(projectArea);
  const sizingResult = calculateCaptureSizing({ ...model, parkingSizing: sizing });
  const modes = model.captureModes ?? { peoplePerCar: "", bus: "", bike: "", walking: "" };
  const modeResult = calculateCaptureModes(model);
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
    try { const savedModel = step >= 5 && !model.parkingSizing ? { ...model, parkingSizing: sizing } : model; snapshot.current = saveRoundabout(localStorage, key, snapshot.current, savedModel); setModel(savedModel); setHasSaved(true); setDirty(false); const result = calculateCaptureSizing(savedModel); onParkingSaved?.(!result.error && result.height !== null && result.height > 0 ? result.height : null); setError(example ? "Brouillon d’exemple enregistré dans ce navigateur." : "Giratoire enregistré dans ce navigateur."); return true; }
    catch (e) { setError(e instanceof Error && e.message === "Conflit entre onglets" ? "Les données ont changé dans un autre onglet : aucun écrasement. Copiez votre saisie avant de recharger." : "Enregistrement impossible. Les données existantes restent intactes et votre saisie reste affichée."); return false; }
  };
  const next = () => {
    if (step === 1 && (model.branches.length < 2 || model.branches.some((b) => !b.name.trim() || !numeric(b.volume)))) { setError("Indiquez au moins deux branches nommées et des volumes positifs ou laissés inconnus."); return; }
    if (step === 2 && model.branches.some((b) => movementStatus(b, model.branches) === "invalid")) { setError("Les parts doivent être comprises entre 0 et 100 % et leur somme ne peut pas dépasser 100 %."); return; }
    if (step === 4 && model.branches.some((b) => !captureRateValid(b.capture?.rate ?? ""))) { setError("Chaque taux doit être compris entre 0 et 100 % ou laissé inconnu."); return; }
    if (step === 5 && sizingResult.error) { setError(sizingResult.error); return; }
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
      <header className="roundabout-header"><div><h2 id="roundabout-title">Circulation autour du projet</h2><p>Rond-point fictif · Étape {step} sur 6</p></div><button type="button" onClick={close}>Fermer</button></header>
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
        {step === 5 && <><h3>5. Hauteur indicative du parking</h3><p>Le coefficient est une hypothèse : il convertit les voitures captées par jour en places cibles. Ce n’est pas un calcul d’occupation ni une mesure. Les dimensions sont indicatives et ne garantissent pas la faisabilité.</p>
          {example ? <p>Cet exemple n’a pas de zone : pour voir un parking sur la carte, ouvrez la circulation de votre projet enregistré.</p> : <p>Après le calcul, « Enregistrer et voir le parking » affiche un volume simplifié sur la zone du projet.</p>}
          <p>Valeurs de départ modifiables : coefficient 0,5, hypothèse exploratoire non calibrée ; surface utilisable égale à 80 % de la zone du projet, hypothèse à vérifier ; 25 m² par place, dégagement compris, d’après le <a href="https://doc.cerema.fr/digitalCollection/DigitalCollectionAttachmentDownloadHandler.ashx?documentId=584694&amp;parentDocumentId=14411&amp;skipCopyright=true&amp;skipWatermark=true#page=64" target="_blank" rel="noreferrer">guide Cerema, p. 64</a> ; 3 m par niveau, hypothèse de simulation. Ces repères ne garantissent ni le nombre de places ni la conformité du projet.</p>
          {projectArea === null && <p>La surface du projet est inconnue : renseignez la surface utilisable par niveau.</p>}
          <button type="button" onClick={() => { const defaults = defaultParkingSizing(projectArea); change({ ...model, parkingSizing: { coefficient: sizing.coefficient.trim() ? sizing.coefficient : defaults.coefficient, areaPerLevel: sizing.areaPerLevel.trim() ? sizing.areaPerLevel : defaults.areaPerLevel, areaPerSpace: sizing.areaPerSpace.trim() ? sizing.areaPerSpace : defaults.areaPerSpace, levelHeight: sizing.levelHeight.trim() ? sizing.levelHeight : defaults.levelHeight } }); }}>Compléter les champs vides avec les valeurs proposées</button>
          <p>Captation estimée : {captureTotal(model) === null ? "inconnue" : `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(captureTotal(model)!)} voitures/jour`}</p>
          {([ ["coefficient", "Coefficient (places par voiture captée par jour)", "100"], ["areaPerLevel", "Surface utilisable par niveau (m²)", "1000000"], ["areaPerSpace", "Surface par place, circulation comprise (m²)", "1000"], ["levelHeight", "Hauteur par niveau (m)", "20"] ] as const).map(([field, label, max]) => <label className="project-field" key={field}>{label}<input type="number" min="0" max={max} step="any" placeholder="Inconnu" value={sizing[field]} onChange={(event) => change({ ...model, parkingSizing: { ...sizing, [field]: event.target.value } })} /></label>)}
          {sizingResult.error && <p role="alert">{sizingResult.error}</p>}
          <p>Capacité cible : <strong>{sizingResult.spaces === null ? "inconnue" : `${sizingResult.spaces} places`}</strong></p><p>Niveaux nécessaires : <strong>{sizingResult.levels === null ? "inconnus" : sizingResult.levels}</strong></p><p>Hauteur indicative : <strong>{sizingResult.height === null ? "inconnue" : `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(sizingResult.height)} m`}</strong></p>
          <p>Les niveaux sont arrondis au supérieur. La surface par niveau doit exclure les espaces non compris dans le ratio par place. La hauteur ne représente pas un plan architectural.</p></>}
        {step === 6 && <><h3>6. Répartition des usagers</h3><p>Estimation journalière des personnes arrivant dans les voitures captées. Saisissez des hypothèses modifiables ; ce ne sont ni des comptages ni des mesures du report modal. Une valeur vide reste inconnue.</p>
          {([ ["peoplePerCar", "Personnes par voiture captée", "20"], ["bus", "Part prenant le bus (%)", "100"], ["bike", "Part prenant le vélo (%)", "100"], ["walking", "Part allant à pied (%)", "100"] ] as const).map(([field, label, max]) => <label className="project-field" key={field}>{label}<input type="number" min="0" max={max} step="any" placeholder="Inconnu" value={modes[field]} onChange={(event) => change({ ...model, captureModes: { ...modes, [field]: event.target.value } })} /></label>)}
          {modeResult.error && <p role="alert">{modeResult.error}</p>}
          {([ ["people", "Personnes estimées"], ["bus", "Bus"], ["bike", "Vélo"], ["walking", "Marche"], ["remaining", "Autres ou non attribuées"] ] as const).map(([key, label]) => <p key={key}>{label} : <strong>{modeResult[key] === null ? "inconnu" : `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(modeResult[key]!)} personnes/jour`}</strong></p>)}
          <p>Les parts connues ne peuvent pas dépasser 100 %. Le solde reste inconnu tant que toutes les parts ne sont pas renseignées.</p></>}
        {error && <p role={error.includes("enregistré dans ce navigateur") ? "status" : "alert"}>{error}</p>}
      </div>
      <footer className="roundabout-footer">{step > 1 && <button type="button" onClick={() => { setStep(step - 1); setError(""); }}>Retour</button>}{step < 3 && <button type="button" onClick={next}>Valider et continuer</button>}{step === 3 && <button type="button" disabled={!profilesValid} onClick={next}>Valider et continuer</button>}{(step === 4 || step === 5) && <button type="button" onClick={next}>Valider et continuer</button>}{step === 6 && <button type="button" disabled={!!modeResult.error} onClick={save}>Valider et enregistrer</button>}{(step === 5 || step === 6) && onShowParking && <button type="button" disabled={sizingResult.height === null || sizingResult.height <= 0 || !!sizingResult.error || !!modeResult.error} onClick={() => { if (!save()) return; onShowParking(sizingResult.height!); dialog.current?.close(); setOpened(false); setDirty(false); setError(""); }}>Enregistrer et voir le parking</button>}<button type="button" disabled={!dirty && (!example || hasSaved)} onClick={save}>{example ? "Enregistrer le brouillon d’exemple" : "Enregistrer le brouillon"}</button>{step === 3 && !profilesValid && <span>Complétez chaque profil commencé et chaque flux connu non nul avant validation.</span>}{example && <span>Zone inconnue · stockage distinct de vos projets.</span>}</footer>
    </dialog>}
  </section>;
}
