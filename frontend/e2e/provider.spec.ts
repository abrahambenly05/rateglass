import { expect, test, type Page } from "@playwright/test";

import { MOCK_API_URL } from "../playwright.config";
import { mockApi, signIn } from "./mockApi";

/** Records the source of every latest-rates and rate-history request the page makes. */
function watchRateSources(page: Page): string[] {
  const providers: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      request.method() === "GET" &&
      (url.pathname === "/rates/latest" || url.pathname === "/rates/history")
    ) {
      providers.push(url.searchParams.get("provider") ?? "");
    }
  });
  return providers;
}

/** Like a slow first response from the real API: the page is ready before the account is. */
async function slowAccount(page: Page): Promise<void> {
  await page.route(`${MOCK_API_URL}/auth/me`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.fallback();
  });
}

test("the converter and currencies list start on the user's default source", async ({ page }) => {
  await mockApi(page, { defaultProvider: "ECB" });
  await signIn(page);
  await slowAccount(page);
  const providers = watchRateSources(page);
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

test("the rate detail page starts on the user's default source", async ({ page }) => {
  await mockApi(page, { defaultProvider: "ECB" });
  await signIn(page);
  await slowAccount(page);
  const providers = watchRateSources(page);

  await page.goto("/rates/usd");
  const source = page.getByRole("group", { name: "Rate source" });
  await expect(source.getByRole("button", { name: "ECB", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  // The dummy ECB rate for USD is 16.100 IDR.
  await expect(page.getByRole("region", { name: "Rate chart" })).toContainText("16.100");

  // Neither the route loader nor the page loads Bank Indonesia rates first.
  expect(providers.length).toBeGreaterThan(0);
  expect(providers).not.toContain("BI");
});

test("the rate detail page keeps the source named in the link", async ({ page }) => {
  await mockApi(page, { defaultProvider: "ECB" });
  await signIn(page);

  await page.goto("/rates/usd?provider=BI");
  const source = page.getByRole("group", { name: "Rate source" });
  await expect(source.getByRole("button", { name: "Bank Indonesia", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("region", { name: "Rate chart" })).toContainText("16.000");
});
