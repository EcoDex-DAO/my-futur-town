import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  test(`supprimer uniquement le projet confirmé à ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.route("https://tiles.openfreemap.org/styles/liberty", (route) => route.fulfill({ json: { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#e5eee8" } }] } }));
    await page.route("**/data/sibra.json", (route) => route.fulfill({ json: { metadata: { sourceUrl: "fixture", attribution: "fixture", license: "fixture", validFrom: "2026-01-01", validTo: "2026-12-31", generatedAt: "2026-01-01" }, lines: [] } }));
    const project = (id: string, name: string) => ({ id, name, parking: null, flows: [], zone: { kind: "polygon", points: [[6.13, 45.89], [6.131, 45.89], [6.131, 45.891], [6.13, 45.891]] } });
    const initial = JSON.stringify({ version: 1, projects: [project("a", "Premier"), project("b", "Second")] });
    await page.addInitScript((raw) => { localStorage.setItem("mft-tresums-projects-v1", raw); localStorage.setItem("mft-roundabout-v1:b", "données conservées"); localStorage.setItem("mft-tresums-v0", "données anciennes conservées"); }, initial);
    await page.goto("/");
    await expect(page.getByText("Chargement de la carte d’Annecy…")).toBeHidden({ timeout: 90000 });
    await page.getByRole("button", { name: "Menu Trésums" }).click();
    await expect(page.getByText("Outils V0 existants")).toHaveCount(0);
    const remove = page.getByRole("button", { name: "Supprimer ce projet" });
    page.once("dialog", (dialog) => dialog.dismiss());
    await remove.click();
    expect(await page.evaluate(() => localStorage.getItem("mft-tresums-projects-v1"))).toBe(initial);
    page.once("dialog", (dialog) => dialog.accept());
    await remove.click();
    await expect(page.getByLabel("Projet enregistré")).toHaveValue("a");
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("mft-tresums-projects-v1")!).projects.map((p: { id: string }) => p.id))).toEqual(["a"]);
    expect(await page.evaluate(() => localStorage.getItem("mft-roundabout-v1:b"))).toBe("données conservées");
    expect(await page.evaluate(() => localStorage.getItem("mft-tresums-v0"))).toBe("données anciennes conservées");
    await page.evaluate(() => localStorage.setItem("mft-tresums-projects-v1", "modification concurrente"));
    page.once("dialog", (dialog) => dialog.accept());
    await remove.click();
    await expect(page.getByRole("alert").filter({ hasText: "Suppression impossible" })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("mft-tresums-projects-v1"))).toBe("modification concurrente");
  });
}
