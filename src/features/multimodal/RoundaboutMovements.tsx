"use client";

import { useState } from "react";
import { defaultProfile, incomingProfileStatus, movementOutgoing, movementStatus, sumPercent, type Branch, type Roundabout } from "./roundabout";

const fmt = (n: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(n);
const targets = (model: Roundabout, branch: Branch) => model.branches.filter((b) => b.id !== branch.id);
type Props = { model: Roundabout; updateBranch: (id: string, patch: Partial<Branch>) => void };

/** Profil du volume entrant total ; les anciens profils par mouvement restent distincts. */
export function IncomingProfileEditor({ branch, updateBranch }: Pick<Props, "updateBranch"> & { branch: Branch }) {
  const profile = branch.incomingProfile ?? { shares: Array<string>(12).fill(""), source: "" };
  const enteredShares = profile.shares.filter((value) => value.trim() !== "");
  const total = enteredShares.reduce((sum, value) => sum + Number(value), 0);
  const volume = branch.volume.trim() && Number.isFinite(Number(branch.volume)) && Number(branch.volume) >= 0 ? Number(branch.volume) : null;
  const update = (next: typeof profile) => updateBranch(branch.id, { incomingProfile: next });
  return <><h3>2. Profil du flux entrant</h3><p>Répartissez le flux entrant journalier de {branch.name} entre les tranches de deux heures. Les cases vides restent inconnues ; les profils précédents par mouvement sont conservés séparément.</p>
    {!branch.incomingProfile && <button type="button" onClick={() => update({ shares: defaultProfile("lundi"), source: "Hypothèse historique de semaine, répartie uniformément sur deux heures" })}>Utiliser le profil historique de semaine</button>}<p>Profil proposé : hypothèse historique du lundi au vendredi, répartie uniformément dans chaque période. Ce n’est pas un comptage.</p>
    <div className="traffic-table-wrap"><table aria-label={"Profil entrant de " + branch.name}><thead><tr><th>Tranche</th><th>Part du flux entrant</th><th>Véhicules estimés</th></tr></thead><tbody>
      {profile.shares.map((value, index) => { const interval = `${String(index * 2).padStart(2, "0")}–${String(index * 2 + 2).padStart(2, "0")} h`; const number = value.trim() ? Number(value) : NaN; return <tr key={interval}><th scope="row">{interval}</th><td><input aria-label={"Profil entrant " + interval + " (%)"} type="number" min="0" max="100" step="any" placeholder="Inconnu" value={value} onChange={(event) => { const shares = [...profile.shares]; shares[index] = event.target.value; update({ ...profile, shares }); }} /></td><td>{volume === null || !Number.isFinite(number) || number < 0 || number > 100 ? "Inconnu" : fmt(volume * number / 100)}</td></tr>; })}
    </tbody></table></div>
    <p>Total : {enteredShares.length && Number.isFinite(total) ? fmt(total) + " %" : "inconnu"} — {incomingProfileStatus(profile) === "valid" ? "cohérent" : incomingProfileStatus(profile) === "invalid" ? "invalide : vérifiez les valeurs et le total" : "incomplet"}.</p>
    <label className="project-field">Provenance du profil entrant<input value={profile.source} placeholder="Hypothèse à préciser" onChange={(event) => update({ ...profile, source: event.target.value })} /></label>
  </>;
}

export function MovementEditor({ model, updateBranch }: Props) {
  return <><h3>3. Répartition entre branches</h3><p>Pour chaque entrée, indiquez les parts connues vers les autres branches. Le solde reste inconnu. Lorsque le total atteint 100 %, les cases vides représentent 0 % pour le calcul, sans modifier la saisie. Une branche de sortie n’est pas une destination finale. Sur petit écran, faites défiler le tableau horizontalement.</p>
    <div className="traffic-table-wrap"><table aria-label="Répartition entre branches"><thead><tr><th>Entrée</th>{model.branches.map((b) => <th key={b.id}>{b.name}</th>)}<th>Total saisi</th><th>Solde inconnu</th></tr></thead><tbody>{model.branches.map((b) => {
      const sum = targets(model, b).reduce((n, target) => n + (Number(b.movements?.[target.id]) || 0), 0);
      return <tr key={b.id}><th scope="row">{b.name}</th>{model.branches.map((target) => <td key={target.id}>{target.id === b.id ? "—" : <input aria-label={b.name + " vers " + target.name + " (%)"} type="number" min="0" max="100" step="any" placeholder="Inconnu" value={b.movements?.[target.id] ?? ""} onChange={(e) => updateBranch(b.id, { movements: { ...b.movements, [target.id]: e.target.value } })} />}</td>)}<td>{fmt(sum)} %</td><td>{movementStatus(b, model.branches) === "invalid" ? "Invalide" : fmt(Math.max(0, 100 - sum)) + " %"}</td></tr>;
    })}</tbody></table></div>
    <p>Les anciennes destinations finales et catégories d’usagers restent conservées. Les sorties du parking seront étudiées ultérieurement.</p><h4>Flux sortants calculés</h4><p>Un solde ou une contribution inconnue rend le flux complet inconnu.</p><ul>{model.branches.map((b) => { const value = movementOutgoing(model, b.id); return <li key={b.id}>{b.name} : {value === null ? "inconnu" : fmt(value) + " véhicules/jour"}</li>; })}</ul></>;
}

export function ProfileEditor({ model, branch, updateBranch }: Props & { branch: Branch }) {
  const [copySource, setCopySource] = useState("");
  const [copyTarget, setCopyTarget] = useState("");
  const exits = targets(model, branch);
  const source = exits.find((b) => b.id === copySource);
  const sourceProfile = source ? branch.movementProfiles?.[source.id] : undefined;
  const emptyProfile = () => ({ shares: Array<string>(12).fill(""), source: "" });
  const setProfile = (id: string, profile: { shares: string[]; source: string }) => updateBranch(branch.id, { movementProfiles: { ...branch.movementProfiles, [id]: profile } });
  const volumeFor = (id: string) => {
    const share = branch.movements?.[id] ?? "";
    return branch.volume.trim() && share.trim() ? Number(branch.volume) * Number(share) / 100 : null;
  };
  return <><h3>3. Profil par flux</h3><p>Pour chaque sortie depuis {branch.name}, répartissez le flux journalier entre les 12 tranches de deux heures. Chaque colonne doit totaliser 100 %. Les valeurs sont des hypothèses modifiables, pas des comptages. Sur petit écran, faites défiler le tableau horizontalement.</p>
    <div className="traffic-table-wrap"><table aria-label={"Profils horaires depuis " + branch.name}><thead><tr><th scope="col">Tranche</th>{exits.map((exit) => <th scope="col" key={exit.id}>Vers {exit.name}<br /><small>Volume journalier : {volumeFor(exit.id) === null ? "inconnu" : fmt(volumeFor(exit.id)!) + " véhicules"}</small></th>)}</tr></thead>
      <tbody>{Array.from({ length: 12 }, (_, i) => { const interval = `${String(i * 2).padStart(2, "0")}–${String(i * 2 + 2).padStart(2, "0")} h`; return <tr key={i}><th scope="row">{interval}</th>{exits.map((exit) => { const profile = branch.movementProfiles?.[exit.id]; const value = profile?.shares[i] ?? ""; const volume = volumeFor(exit.id); return <td key={exit.id}><input aria-label={"Vers " + exit.name + " : " + interval + " (%)"} type="number" min="0" max="100" step="any" placeholder="Inconnu" value={value} onChange={(e) => { const next = profile ?? emptyProfile(); const shares = [...next.shares]; shares[i] = e.target.value; setProfile(exit.id, { ...next, shares }); }} /><small>{volume === null || !value.trim() || !Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 100 ? "Véhicules : inconnu" : fmt(volume * Number(value) / 100) + " véhicules estimés"}</small></td>; })}</tr>; })}
      <tr><th scope="row">Total</th>{exits.map((exit) => { const profile = branch.movementProfiles?.[exit.id]; return <td key={exit.id}>{profile ? fmt(profile.shares.reduce((n, v) => n + (Number(v) || 0), 0)) + " % — " + (sumPercent(profile.shares) === "valid" ? "cohérent" : "incomplet ou invalide") : "Inconnu"}</td>; })}</tr>
      <tr><th scope="row">Provenance ou hypothèse</th>{exits.map((exit) => { const profile = branch.movementProfiles?.[exit.id]; return <td key={exit.id}><input aria-label={"Provenance vers " + exit.name} value={profile?.source ?? ""} placeholder="Hypothèse à préciser" onChange={(e) => setProfile(exit.id, { ...(profile ?? emptyProfile()), source: e.target.value })} /></td>; })}</tr></tbody></table></div>
    <p>Les valeurs affichées sont arrondies ; les calculs conservent les décimales.</p>
    <label className="project-field">Copier le profil depuis<select value={source?.id ?? ""} onChange={(e) => setCopySource(e.target.value)}><option value="">Choisir une sortie</option>{exits.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
    <label className="project-field">Copier vers<select value={copyTarget} onChange={(e) => setCopyTarget(e.target.value)}><option value="">Choisir un flux</option>{model.branches.flatMap((b) => targets(model, b).filter((t) => !source || b.id !== branch.id || t.id !== source.id).map((t) => <option key={b.id + "|" + t.id} value={b.id + "|" + t.id}>{b.name} vers {t.name}</option>))}</select></label>
    <button type="button" disabled={!copyTarget || !sourceProfile || sumPercent(sourceProfile.shares) !== "valid"} onClick={() => { if (!sourceProfile || !source) return; const [from, to] = copyTarget.split("|"); const target = model.branches.find((b) => b.id === from); if (!target || !targets(model, target).some((b) => b.id === to) || (from === branch.id && to === source.id)) return; if (target.movementProfiles?.[to] && !window.confirm("Remplacer le profil de ce flux ?")) return; updateBranch(from, { movementProfiles: { ...target.movementProfiles, [to]: { shares: [...sourceProfile.shares], source: sourceProfile.source ? "Copie : " + sourceProfile.source : "Copie d’une hypothèse" } } }); }}>Copier le profil</button>
  </>;
}
