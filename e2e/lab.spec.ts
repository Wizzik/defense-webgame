import { expect, test } from "./fixtures";

test("the Lab measures a hero, marks an old result and goes back to the menu", async ({ page }) => {
  await page.goto("/?seed=1&debug=1&lang=en");
  await page.locator("#lab").click();
  await expect(page.locator("#lab-screen")).toBeVisible();
  await expect(page.locator("#menu")).toBeHidden();
  await page.locator("#lab-measure").click();
  const dps = page.locator("#lab-summary tbody tr").first().locator("td").nth(1);
  await expect(dps).toHaveText(/^\d+$/, { timeout: 20_000 });
  expect(Number(await dps.textContent())).toBeGreaterThan(0);
  await expect(page.locator("#lab-sources tbody tr").first()).toBeVisible();
  await expect(page.locator("#lab-result")).not.toHaveClass(/stale/);

  await page.locator("#lab-count").fill("20");
  await expect(page.locator("#lab-result")).toHaveClass(/stale/);
  await expect(page.locator("#lab-status")).toHaveText("Settings changed. Measure again.");

  await page.locator("#lab-back").click();
  await expect(page.locator("#lab-screen")).toBeHidden();
  await expect(page.locator("#menu")).toBeVisible();
});
