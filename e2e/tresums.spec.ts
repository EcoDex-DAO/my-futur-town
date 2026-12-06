import { test, expect } from "@playwright/test";

test("masque les anciens outils tout en conservant leurs données", async ({ page }) => {
  const previous = JSON.stringify({ version: 1, parcels: ["ancien"], items: [] });
  await page.addInitScript((raw) => localStorage.setItem("mft-tresums-v0", raw), previous);
  await page.route("https://tiles.openfreemap.org/styles/liberty", (route) => route.fulfill({ json: { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#e5eee8" } }] } }));
  await page.goto("/");
  await expect(page.getByText("Chargement de la carte d’Annecy…")).toBeHidden({ timeout: 90000 });
  await page.getByRole("button", { name: "Menu Trésums" }).click();
  await expect(page.getByText("Outils V0 existants")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Créer un projet" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("mft-tresums-v0"))).toBe(previous);
});
