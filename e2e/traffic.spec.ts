import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  test(`trafic par tronçon, sens et jour à ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.route("https://tiles.openfreemap.org/styles/liberty", (route) => route.fulfill({ json: { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#e5eee8" } }] } }));
    await page.route("**/data/sibra.json", (route) => route.fulfill({ json: { metadata: { sourceUrl: "fixture", attribution: "fixture", license: "fixture", validFrom: "2026-01-01", validTo: "2026-12-31", generatedAt: "2026-01-01" }, lines: [] } }));
    await page.route("**/data/tresums/voies.json", (route) => route.fulfill({ json: { type: "FeatureCollection", features: [{ type: "Feature", id: "test-road", properties: { name: "Rue témoin", road: true }, geometry: { type: "LineString", coordinates: [[6.11, 45.8992], [6.15, 45.8992]] } }] } }));
    await page.addInitScript(() => {
      if (!localStorage.getItem("mft-tresums-projects-v1")) localStorage.setItem("mft-tresums-projects-v1", JSON.stringify({ version: 1, projects: [{ id: "p", name: "Projet test", parking: null, flows: [], zone: { kind: "polygon", points: [[6.13, 45.89], [6.131, 45.89], [6.131, 45.891], [6.13, 45.891]] } }] }));
    });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Chargement de la carte d’Annecy…")).toBeHidden({ timeout: 90000 });
    await page.getByRole("button", { name: "Menu Trésums" }).click();
    const panel = page.getByRole("region", { name: "Étape 3 : trafic théorique" });
    await expect(panel.getByText("Routes OSM chargées", { exact: false })).toBeVisible();
    await panel.getByRole("button", { name: "Choisir un tronçon sur la carte" }).click();
    const canvas = page.locator(".map canvas");
    const box = await canvas.boundingBox();
    if (!box) throw Error("Carte absente");
    await expect.poll(async () => {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      return panel.getByLabel("Tronçon retenu").count();
    }, { timeout: 15000 }).toBe(1);
    await expect(panel.getByLabel("Tronçon retenu")).toHaveValue("test-road");
    await expect(page.locator(".traffic-endpoint")).toHaveCount(2);
    await panel.getByLabel("Volume journalier").fill("1200");
    await panel.locator("select").nth(4).selectOption("annecy");
    await panel.locator("select").nth(5).selectOption("outside");
    await panel.locator("select").nth(6).selectOption("yes");
    await expect(panel.getByText("sa captation V0 est nulle", { exact: false })).toBeVisible();
    await expect(panel.getByText("Total journalier", { exact: false })).toContainText("1 200");
    await expect(panel.getByRole("img", { name: /Profil de lundi/ })).toBeVisible();
    await panel.getByRole("img", { name: /Profil de lundi/ }).scrollIntoViewIfNeeded();
    await page.screenshot({ path: `specs/040-trafic-theorique/captures/trafic-${width}.png` });
    await panel.locator("select").nth(2).selectOption("mardi");
    await expect(panel.getByLabel("Volume journalier")).toHaveValue("");
    await panel.getByLabel("Volume journalier").fill("0");
    await panel.locator("select").nth(1).selectOption("reverse");
    await expect(panel.getByLabel("Volume journalier")).toHaveValue("");
    await panel.getByRole("button", { name: "Enregistrer le trafic" }).click();
    await expect(panel.getByText("Trafic enregistré dans ce navigateur.")).toBeVisible();
    const raw = await page.evaluate(() => localStorage.getItem("mft-traffic-v1:p"));
    expect(raw).toContain('"volume":"1200"');
    expect(raw).toContain('"destination":"outside"');
    expect(raw).toContain('"throughByCar":"yes"');
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByText("Chargement de la carte d’Annecy…")).toBeHidden({ timeout: 90000 });
    const menu = page.getByRole("button", { name: "Menu Trésums" });
    if (await menu.getAttribute("aria-expanded") !== "true") await menu.click();
    await expect(panel.getByLabel("Volume journalier")).toHaveValue("1200");
    await expect(page.locator(".traffic-endpoint")).toHaveCount(2);
    await panel.getByLabel("Part 00–06 (%)").fill("5");
    await expect(panel.getByRole("alert")).toContainText("Profil invalide");
    await panel.getByLabel("Part 00–06 (%)").fill("4");
    const external = JSON.stringify({ version: 1, roads: [] });
    const other = await page.context().newPage();
    await other.goto("/health", { waitUntil: "domcontentloaded" });
    await other.evaluate((value) => localStorage.setItem("mft-traffic-v1:p", value), external);
    await panel.getByRole("button", { name: "Enregistrer le trafic" }).click();
    await expect(panel.getByText("Le trafic a changé dans un autre onglet", { exact: false })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("mft-traffic-v1:p"))).toBe(external);
    await other.close();
  });
}
