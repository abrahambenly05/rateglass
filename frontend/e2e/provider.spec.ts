import { expect, test, type Page } from "@playwright/test";

import { MOCK_API_URL } from "../playwright.config";
import { mockApi, signIn } from "./mockApi";

/** Records the source of every latest-rates request the page makes. */
function watchLatestRates(page: Page): string[] {
  const providers: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (request.method() === "GET" && url.pathname === "/rates/latest") {
      providers.push(url.searchParams.get("provider") ?? "");
    }
  });
  return providers;
}

test("the converter and currencies list start on the user's default source", async ({ page }) => {
  await mockApi(page, { defaultProvider: "ECB" });
  await signIn(page);
  // Like a slow first response from the real API: the page is ready before the account is.
  await page.route(`${MOCK_API_URL}/auth/me`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.fallback();
  });
  const providers = watchLatestRates(page);
  const source = page.getByRole("group", { name: "Rate source" });
  const ecb = source.getByRole("button", { name: "ECB", exact: true });

  // No provider in the link, so the converter uses the default. The dummy ECB rate is 16.100 IDR.
  await page.goto("/converter");
  await expect(ecb).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('output[for="cv-amount cv-from cv-to"]')).toHaveText("16.100.000 IDR");
  await expect(page.getByText("ECB reference rate · published 30 Nov 2026")).toBeVisible();

  await page.goto("/currencies");
  await expect(ecb).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/ECB reference, 30 Nov 2026/)).toBeVisible();
  await expect(page.getByRole("row", { name: /US Dollar/ })).toContainText("16.100");

  // The pages wait for the account before fetching, so they never load Bank Indonesia first.
  expect(providers.length).toBeGreaterThan(0);
  expect(providers).not.toContain("BI");
});

test("a source in the link wins over the default source", async ({ page }) => {
  await mockApi(page, { defaultProvider: "ECB" });
  await signIn(page);

  await page.goto("/converter?provider=BI");
  const source = page.getByRole("group", { name: "Rate source" });
  await expect(source.getByRole("button", { name: "Bank Indonesia", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator('output[for="cv-amount cv-from cv-to"]')).toHaveText("16.000.000 IDR");
});
