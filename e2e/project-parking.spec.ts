import { expect, test } from "@playwright/test";
import { newRoundabout } from "../src/features/multimodal/roundabout";

for (const width of [1440, 390]) {
  test(`volume du parking du projet à ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.route("https://tiles.openfreemap.org/styles/liberty", (route) => route.fulfill({ json: { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#e5eee8" } }] } }));
    await page.route("**/data/sibra.json", (route) => route.fulfill({ json: { metadata: { sourceUrl: "fixture", attribution: "fixture", license: "fixture", validFrom: "2026-01-01", validTo: "2026-12-31", generatedAt: "2026-01-01" }, lines: [] } }));
    const project = { version: 1, projects: [{ id: "p", name: "Projet de test", parking: null, flows: [], zone: { kind: "polygon", points: [[6.13, 45.89], [6.131, 45.89], [6.131, 45.891], [6.13, 45.891]] } }] };
    const roundabout = newRoundabout();
    roundabout.branches.forEach((b) => { b.volume = "100"; b.movements = Object.fromEntries(roundabout.branches.filter((other) => other.id !== b.id).map((other) => [other.id, "50"])); b.outgoingCapture = { rate: "10", source: "hypothèse" }; });
    roundabout.captureModes = { peoplePerCar: "1.7", bus: "40", bike: "20", walking: "10" };
    roundabout.parkingSizing = { coefficient: "0.5", areaPerLevel: "100", areaPerSpace: "25", levelHeight: "3" };
    await page.addInitScript(({ project, roundabout }) => { localStorage.setItem("mft-tresums-projects-v1", JSON.stringify(project)); localStorage.setItem("mft-roundabout-v1:p", JSON.stringify(roundabout)); }, { project, roundabout });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Chargement de la carte d’Annecy…")).toBeHidden({ timeout: 90000 });
    await page.getByRole("button", { name: "Menu Trésums" }).click();
    await expect(page.getByText("Parking indicatif : 12 m.", { exact: false })).toBeVisible();
    await page.getByRole("button", { name: "Définir la circulation" }).click();
    const dialog = page.getByRole("dialog", { name: "Circulation autour du projet" });
    for (let step = 0; step < 4; step++) await dialog.getByRole("button", { name: "Valider et continuer" }).click();
    await expect(dialog.getByText("Parking · Étape 5 sur 5")).toBeVisible();
    await expect(dialog.getByText("Hauteur indicative :")).toContainText("12 m");
    await expect(dialog.getByText(/conserve son ancien calcul/)).toBeVisible();
    await dialog.getByRole("button", { name: "Ajouter les rampes et places adaptées au calcul" }).click();
    await expect(dialog.getByLabel("Part de places adaptées PMR (%)")).toHaveValue("2");
    await expect(dialog.getByLabel("Largeur de la rampe droite (m)")).toHaveValue("3.5");
    await expect(dialog.getByRole("alert")).toContainText("rampe et les accès");
    await dialog.getByLabel("Surface utilisable par niveau (m²)").fill("250");
    await expect(dialog.getByText("Niveaux estimés :")).toContainText("4");
    await expect(dialog.getByText("Hauteur indicative :")).toContainText("12 m");
    await dialog.getByRole("button", { name: "Enregistrer et voir le parking" }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole("region", { name: "Étape 4 : répartition du trafic" }).getByRole("button", { name: "Ouvrir la répartition du trafic" }).click();
    const trafficDialog = page.getByRole("dialog", { name: "Répartition du trafic" });
    await expect(trafficDialog.getByText("Étape 1 · Répartition des usagers")).toBeVisible();
    await expect(trafficDialog.getByLabel("Personnes par voiture captée")).toHaveValue("1.7");
    await expect(trafficDialog.getByLabel("Part prenant le bus (%)")).toHaveValue("40");
    await trafficDialog.getByRole("button", { name: "Fermer" }).click();
    await page.getByRole("button", { name: "Voir le parking sur la carte" }).click();
    await expect(page.locator(".maplibregl-canvas").first()).toBeVisible();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `specs/044-dimensionnement-parking/captures/parking-projet-${width}.png` });
    await page.getByRole("button", { name: "Masquer le parking" }).click();
    await expect(page.getByRole("button", { name: "Voir le parking sur la carte" })).toBeHidden();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("mft-roundabout-v1:p")!).parkingSizing.coefficient)).toBe("0.5");
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("mft-roundabout-v1:p")!).parkingSizing.design.pmrPercent)).toBe("2");
  });
}
