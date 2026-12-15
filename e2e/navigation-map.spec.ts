import { test, expect } from "@playwright/test";

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`navigation carte ${viewport.width}px sans API conserve le stockage`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.route("**/health", (route) => route.abort());
    await page.goto("/");
    await page.evaluate(() => localStorage.setItem("navigation-test-sentinel", "conservé"));
    await page.reload();
    await expect(page.locator(".map canvas")).toBeVisible();
    await expect(page.getByLabel("Vue actuelle")).toContainText("Annecy");
    for (const name of ["Menu Bus", "Menu Couches de référence", "Menu Bilan", "Menu Scénarios multimodaux", "Menu Trésums"]) {
      const button = page.getByRole("button", { name });
      await expect(button.locator("span")).toBeVisible();
      await button.click();
      await expect(button).toHaveAttribute("aria-expanded", "true");
      await expect(page.getByRole("button", { name: "Fermer le menu" })).toBeVisible();
      await page.getByRole("button", { name: "Fermer le menu" }).click();
      await expect(button).toHaveAttribute("aria-expanded", "false");
    }
    await page.getByRole("button", { name: "Menu Couches de référence" }).click();
    const roads = page.getByLabel("Réseau viaire");
    await roads.uncheck();
    await expect(roads).not.toBeChecked();
    await roads.check();
    expect(await page.evaluate(() => localStorage.getItem("navigation-test-sentinel"))).toBe("conservé");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
