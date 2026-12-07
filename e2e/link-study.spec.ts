import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  test(`enregistre et reprend une liaison aller-retour à ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.route("https://tiles.openfreemap.org/styles/liberty", (route) => route.fulfill({ json: { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#e5eee8" } }] } }));
    await page.route("**/api/bus-route", (route) => route.fulfill({ json: { status: "candidate", geometry: [[6.1, 45.9], [6.11, 45.91]], distanceM: 900, warnings: [] } }));
    const project = JSON.stringify({ version: 1, projects: [{ id: "p", name: "Projet fictif", parking: null, flows: [], zone: { kind: "polygon", points: [[6.13, 45.89], [6.131, 45.89], [6.131, 45.891], [6.13, 45.891]] } }] });
    await page.addInitScript((value) => { if (!localStorage.getItem("mft-tresums-projects-v1")) localStorage.setItem("mft-tresums-projects-v1", value); }, project);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Chargement de la carte d’Annecy…")).toBeHidden({ timeout: 90000 });
    await page.getByRole("button", { name: "Menu Trésums" }).click();
    await page.getByText("Comparer les bus Trésum–gare").click();
    await page.getByText("Définir la liaison aller-retour").click();
    const panel = page.getByRole("region", { name: "Liaison du projet" });
    await expect(panel.getByLabel("Sens à définir")).toBeVisible({ timeout: 90000 });
    await expect(panel.getByLabel("Ajouter un arrêt existant").locator("option[value='0:2TRE']")).toHaveCount(1, { timeout: 90000 });
    await panel.getByLabel("Ajouter un arrêt existant").selectOption("0:2TRE");
    await panel.getByRole("button", { name: "Ajouter cet arrêt" }).click();
    await panel.getByLabel("Ajouter un arrêt existant").selectOption("0:GSU3");
    await panel.getByRole("button", { name: "Ajouter cet arrêt" }).click();
    await panel.getByRole("button", { name: "Proposer les trajets de ce sens" }).click();
    await expect(panel.getByLabel("Durée du segment 1 (minutes, hypothèse)")).toHaveValue("3");
    await panel.getByLabel("Durée du segment 1 (minutes, hypothèse)").fill("7");
    await panel.getByLabel("Sens à définir").selectOption("retour");
    await panel.getByRole("button", { name: "Reprendre les arrêts aller en ordre inverse" }).click();
    await panel.getByRole("button", { name: "Proposer les trajets de ce sens" }).click();
    await expect(panel.getByLabel("Durée du segment 1 (minutes, hypothèse)")).toHaveValue("3");
    await panel.getByRole("button", { name: "Valider et enregistrer les deux sens" }).click();
    await expect(panel.getByText("Liaison aller-retour enregistrée", { exact: false })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("mft-tresums-projects-v1"))).toBe(project);
    await page.screenshot({ path: `specs/045-desserte-bus/captures/liaison-${width}.png` });
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByText("Chargement de la carte d’Annecy…")).toBeHidden({ timeout: 90000 });
    await page.getByRole("button", { name: "Menu Trésums" }).click();
    await page.getByText("Comparer les bus Trésum–gare").click();
    await page.getByText("Définir la liaison aller-retour").click();
    await expect(panel.getByLabel("Durée du segment 1 (minutes, hypothèse)")).toHaveValue("7");
    const changed = await page.evaluate(() => { const key = "mft-project-link-v1:p"; const raw = localStorage.getItem(key)! + " "; localStorage.setItem(key, raw); return raw; });
    await panel.getByRole("button", { name: "Valider et enregistrer les deux sens" }).click();
    await expect(panel.getByText("La liaison a changé dans un autre onglet", { exact: false })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("mft-project-link-v1:p"))).toBe(changed);
  });
}

test("enregistre une liaison théorique sans données SIBRA", async ({ page }) => {
  await page.route("https://tiles.openfreemap.org/styles/liberty", (route) => route.fulfill({ json: { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#e5eee8" } }] } }));
  await page.route("**/data/sibra*.json", (route) => route.fulfill({ status: 503 }));
  const project = JSON.stringify({ version: 1, projects: [{ id: "p", name: "Projet fictif", parking: null, flows: [], zone: { kind: "polygon", points: [[6.13, 45.89], [6.131, 45.89], [6.131, 45.891], [6.13, 45.891]] } }] });
  await page.addInitScript((value) => localStorage.setItem("mft-tresums-projects-v1", value), project);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByText("Chargement de la carte d’Annecy…")).toBeHidden({ timeout: 90000 });
  await page.getByRole("button", { name: "Menu Trésums" }).click();
  await page.getByText("Comparer les bus Trésum–gare").click();
  await page.getByText("Définir la liaison aller-retour").click();
  const panel = page.getByRole("region", { name: "Liaison du projet" });
  await expect(panel.getByLabel("Sens à définir")).toBeVisible();
  for (const [index, name, lon] of [[1, "Parking proposé", "6.13"], [2, "Destination proposée", "6.14"]] as const) {
    await panel.getByRole("button", { name: "Ajouter un arrêt proposé" }).click();
    await panel.getByLabel(`Nom de l’arrêt proposé ${index}`).fill(name);
    await panel.getByLabel(`Longitude de l’arrêt ${index}`).fill(lon);
    await panel.getByLabel(`Latitude de l’arrêt ${index}`).fill("45.9");
  }
  await expect(panel.getByText("Compatibilité inconnue", { exact: false })).toBeVisible();
  await panel.getByLabel("Durée du segment 1 (minutes, hypothèse)").fill("8");
  await panel.getByLabel("Sens à définir").selectOption("retour");
  await panel.getByRole("button", { name: "Reprendre les arrêts aller en ordre inverse" }).click();
  await panel.getByLabel("Durée du segment 1 (minutes, hypothèse)").fill("9");
  await panel.getByRole("button", { name: "Valider et enregistrer les deux sens" }).click();
  await expect(panel.getByText("Liaison aller-retour enregistrée", { exact: false })).toBeVisible();
});
