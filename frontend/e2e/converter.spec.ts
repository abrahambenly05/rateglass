import { expect, test } from "@playwright/test";

import { mockApi } from "./mockApi";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("converts an amount and swaps the currencies", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Open converter" }).click();

  await expect(page).toHaveURL(/\/converter/);
  await expect(page).toHaveTitle("Currency converter · RateGlass");

  const result = page.locator('output[for="cv-amount cv-from cv-to"]');
  // The default is 1000 USD, at the dummy rate of 16.000 IDR.
  await expect(result).toHaveText("16.000.000 IDR");

  // Indonesian decimal comma.
  await page.getByLabel("Amount").fill("2,5");
  await expect(result).toHaveText("40.000 IDR");
  // The amount is kept in the URL, so the page can be shared.
  expect(new URL(page.url()).searchParams.get("amount")).toBe("2,5");

  await page.getByRole("button", { name: "Swap currencies" }).click();
  // Wait until the swap has reached the page before typing. Otherwise the new amount can be
  // saved with the old currencies and undo the swap.
  await expect(page.getByLabel("From", { exact: true })).toHaveValue("IDR");
  await expect(page.getByLabel("To", { exact: true })).toHaveValue("USD");

  await page.getByLabel("Amount").fill("32000");
  await expect(result).toHaveText("2 USD");
});

test("switches the rate source to the ECB", async ({ page }) => {
  await page.goto("/converter");
  const ecb = page.getByRole("button", { name: "ECB", exact: true });

  await ecb.click();

  await expect(ecb).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('output[for="cv-amount cv-from cv-to"]')).toHaveText(
    "16.100.000 IDR",
  );
  await expect(page.getByText("ECB reference rate · published 30 Nov 2026")).toBeVisible();
});
