import { expect, test } from "@playwright/test";

import { mockApi } from "./mockApi";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("shows the latest reference rates", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("RateGlass · Exchange rates, crystal clear");
  await expect(page.getByText("Reference rates · 30 Nov 2026")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Major currencies to IDR" })).toBeVisible();
});

test("quick convert updates as the user types", async ({ page }) => {
  await page.goto("/");
  const result = page.locator('output[for="qc-amount"]');

  // The default is 100 USD, at the dummy rate of 16.000 IDR.
  await expect(result).toHaveText("1.600.000");

  await page.getByLabel("Amount").fill("250");
  await expect(result).toHaveText("4.000.000");

  await page.getByLabel("Foreign currency").selectOption("SGD");
  await expect(result).toHaveText("3.000.000");
});
