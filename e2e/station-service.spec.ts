import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  test(`compare les dessertes de la gare à ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.route("https://tiles.openfreemap.org/styles/liberty", (route) => route.fulfill({ json: { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#e5eee8" } }] } }));
    const project = JSON.stringify({ version: 1, projects: [{ id: "p", name: "Projet fictif", parking: null, flows: [], zone: { kind: "polygon", points: [[6.13, 45.89], [6.131, 45.89], [6.131, 45.891], [6.13, 45.891]] } }] });
    await page.addInitScript((value) => localStorage.setItem("mft-tresums-projects-v1", value), project);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Chargement de la carte d’Annecy…")).toBeHidden({ timeout: 90000 });
    await page.getByRole("button", { name: "Menu Trésums" }).click();
    await page.getByText("Comparer les bus Trésum–gare").click();
    const panel = page.getByRole("region", { name: "Desserte théorique de la gare" });
    await expect(panel.getByLabel("Jour de service", { exact: true })).toBeVisible({ timeout: 90000 });
    await panel.getByLabel("Jour de service", { exact: true }).fill("2026-12-04");
    await panel.getByLabel("Début de la plage de deux heures").selectOption("8");
    await panel.getByLabel("Arrêt de départ").selectOption("0:2TRE");
    await panel.getByLabel("Arrêt d’arrivée").selectOption("0:GSU3");
    const table = panel.getByRole("table");
    await expect(table.getByRole("caption")).toContainText("0:2TRE");
    await expect(table.getByRole("row").filter({ hasText: "VIGNIERES" }).first()).toContainText("GARE QUAI SUD");
    await panel.getByLabel("Cadence souhaitée (minutes)").fill("5");
    await expect(panel.getByText(/Départs souhaités sans course proche/)).toBeVisible();
    await table.getByRole("row").nth(1).scrollIntoViewIfNeeded();
    await page.screenshot({ path: `specs/045-desserte-bus/captures/desserte-${width}.png` });
    await panel.getByLabel("Trajet").selectOption("retour");
    await panel.getByLabel("Arrêt de départ").selectOption("0:GSU3");
    await panel.getByLabel("Arrêt d’arrivée").selectOption("0:2TRE");
    await panel.getByLabel("Jour de service", { exact: true }).fill("2027-01-01");
    await expect(panel.getByRole("status")).toContainText("hors couverture");
    expect(await page.evaluate(() => localStorage.getItem("mft-tresums-projects-v1"))).toBe(project);
  });
}
