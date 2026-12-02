"use client";

import { useState } from "react";
import { movementOutgoing, movementStatus, sumPercent, type Branch, type Roundabout } from "./roundabout";

const fmt = (n: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(n);
const targets = (model: Roundabout, branch: Branch) => model.branches.filter((b) => b.id !== branch.id);
type Props = { model: Roundabout; updateBranch: (id: string, patch: Partial<Branch>) => void };

export function MovementEditor({ model, updateBranch }: Props) {
  return <><h3>2. Répartition entre branches</h3><p>Pour chaque entrée, indiquez les parts connues vers les autres branches. Le solde reste inconnu. Une branche de sortie n’est pas une destination finale. Sur petit écran, faites défiler le tableau horizontalement.</p>
    <div className="traffic-table-wrap"><table aria-label="Répartition entre branches"><thead><tr><th>Entrée</th>{model.branches.map((b) => <th key={b.id}>{b.name}</th>)}<th>Solde inconnu</th></tr></thead><tbody>{model.branches.map((b) => {
      const sum = targets(model, b).reduce((n, target) => n + (Number(b.movements?.[target.id]) || 0), 0);
      return <tr key={b.id}><th scope="row">{b.name}</th>{model.branches.map((target) => <td key={target.id}>{target.id === b.id ? "—" : <input aria-label={b.name + " vers " + target.name + " (%)"} type="number" min="0" max="100" step="any" placeholder="Inconnu" value={b.movements?.[target.id] ?? ""} onChange={(e) => updateBranch(b.id, { movements: { ...b.movements, [target.id]: e.target.value } })} />}</td>)}<td>{movementStatus(b, model.branches) === "invalid" ? "Invalide" : fmt(Math.max(0, 100 - sum)) + " %"}</td></tr>;
    })}</tbody></table></div>
    <p>Les anciennes destinations finales et catégories d’usagers restent conservées. Les sorties du parking seront étudiées ultérieurement.</p><h4>Flux sortants calculés</h4><p>Un solde ou une contribution inconnue rend le flux complet inconnu.</p><ul>{model.branches.map((b) => { const value = movementOutgoing(model, b.id); return <li key={b.id}>{b.name} : {value === null ? "inconnu" : fmt(value) + " véhicules/jour"}</li>; })}</ul></>;
}

export function ProfileEditor({ model, branch, updateBranch }: Props & { branch: Branch }) {
  const [targetId, setTargetId] = useState("");
  const [copyTarget, setCopyTarget] = useState("");
  const exits = targets(model, branch);
  const selected = exits.find((b) => b.id === targetId) ?? exits[0];
  const profile = branch.movementProfiles?.[selected.id];
  const share = branch.movements?.[selected.id] ?? "";
  const volume = branch.volume.trim() && share.trim() ? Number(branch.volume) * Number(share) / 100 : null;
  const setProfile = (p: { shares: string[]; source: string }) => updateBranch(branch.id, { movementProfiles: { ...branch.movementProfiles, [selected.id]: p } });
  return <><h3>3. Profil par flux</h3><p>Chaque profil répartit le volume journalier en douze tranches de deux heures. Les valeurs sont des hypothèses modifiables, pas des comptages.</p>
    <label className="project-field">Branche de sortie<select value={selected.id} onChange={(e) => setTargetId(e.target.value)}>{exits.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
    <p>Volume journalier : {volume === null ? "inconnu" : fmt(volume) + " véhicules/jour"}.</p>
    {!profile && <button type="button" onClick={() => setProfile({ shares: Array(12).fill(""), source: "" })}>Définir ce profil</button>}
    {profile && <><label className="project-field">Provenance ou hypothèse<input value={profile.source} placeholder="Hypothèse à préciser" onChange={(e) => setProfile({ ...profile, source: e.target.value })} /></label>
      <div className="traffic-table-wrap"><table><thead><tr><th>Tranche</th><th>Part (%)</th><th>Véhicules estimés</th></tr></thead><tbody>{profile.shares.map((value, i) => <tr key={i}><th scope="row">{String(i * 2).padStart(2, "0")}–{String(i * 2 + 2).padStart(2, "0")} h</th><td><input aria-label={"Part " + (i * 2) + "–" + (i * 2 + 2) + " h"} type="number" min="0" max="100" step="any" value={value} onChange={(e) => { const shares = [...profile.shares]; shares[i] = e.target.value; setProfile({ ...profile, shares }); }} /></td><td>{volume === null || !value.trim() ? "inconnu" : fmt(volume * Number(value) / 100)}</td></tr>)}</tbody></table></div>
      <p>Somme : {fmt(profile.shares.reduce((n, v) => n + (Number(v) || 0), 0))} % — {sumPercent(profile.shares) === "valid" ? "cohérent" : "incomplet ou invalide"}. Les valeurs affichées sont arrondies ; les calculs conservent les décimales.</p>
      <label className="project-field">Copier vers<select value={copyTarget} onChange={(e) => setCopyTarget(e.target.value)}><option value="">Choisir un flux</option>{model.branches.flatMap((b) => targets(model, b).filter((t) => b.id !== branch.id || t.id !== selected.id).map((t) => <option key={b.id + "|" + t.id} value={b.id + "|" + t.id}>{b.name} vers {t.name}</option>))}</select></label>
      <button type="button" disabled={!copyTarget || sumPercent(profile.shares) !== "valid"} onClick={() => { const [from, to] = copyTarget.split("|"); const target = model.branches.find((b) => b.id === from); if (!target || !targets(model, target).some((b) => b.id === to)) return; if (target.movementProfiles?.[to] && !window.confirm("Remplacer le profil de ce flux ?")) return; updateBranch(from, { movementProfiles: { ...target.movementProfiles, [to]: { shares: [...profile.shares], source: profile.source ? "Copie : " + profile.source : "Copie d’une hypothèse" } } }); }}>Copier le profil</button></>}
  </>;
}
