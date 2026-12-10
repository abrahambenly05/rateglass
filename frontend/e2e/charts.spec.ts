import { expect, test, type Page } from "@playwright/test";

import { MOCK_API_URL } from "../playwright.config";
import { mockApi } from "./mockApi";

// A phone-sized screen, like the Lighthouse mobile audit. The home and compare charts then
// start well below the fold, further than the 200px margin at which a chart starts loading.
test.use({ viewport: { width: 390, height: 640 } });

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

/**
 * Collects the URLs of requests whose address contains `part`. The dev server serves each
 * source file on its own, so a chart's code shows up as a request for its .tsx file.
 */
function watchRequests(page: Page, part: string): string[] {
  const urls: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes(part)) urls.push(request.url());
  });
  return urls;
}

/** Counts the GET requests to each path of the fake API. */
function countApiCalls(page: Page): Map<string, number> {
  const counts = new Map<string, number>();
  page.on("request", (request) => {
    if (request.method() !== "GET" || !request.url().startsWith(MOCK_API_URL)) return;
    const path = new URL(request.url()).pathname;
    counts.set(path, (counts.get(path) ?? 0) + 1);
  });
  return counts;
}

test("home page loads its chart only when it scrolls into view", async ({ page }) => {
  const chartCode = watchRequests(page, "/charts/RateAreaChart");

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Major currencies to IDR" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(chartCode).toEqual([]);

  await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
  await expect(page.locator(".recharts-wrapper")).toBeVisible();
  expect(chartCode.length).toBeGreaterThan(0);
});

test("rate detail fetches its data once and switches the chart range", async ({ page }) => {
  const apiCalls = countApiCalls(page);

  await page.goto("/rates/usd");
  await expect(page.getByRole("heading", { name: "USD to IDR" })).toBeVisible();

  const chart = page.getByRole("region", { name: "Rate chart" });
  await chart.scrollIntoViewIfNeeded();
  await expect(chart.locator(".recharts-wrapper")).toBeVisible();

  // The route loader starts these requests, and the page reuses them instead of asking again.
  expect(Object.fromEntries(apiCalls)).toEqual({
    "/currencies": 1,
    "/rates/latest": 1,
    "/rates/history": 1,
  });

  await chart.getByRole("button", { name: "1Y", exact: true }).click();
  await expect(chart.getByText("Change (1Y)")).toBeVisible();
  await expect(chart.locator(".recharts-wrapper")).toBeVisible();
});

test("compare page loads its chart only when it scrolls into view", async ({ page }) => {
  const chartCode = watchRequests(page, "/charts/CompareLineChart");

  await page.goto("/compare");
  await expect(page.getByRole("region", { name: "Latest rates" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(chartCode).toEqual([]);

  const chart = page.getByRole("region", { name: "Last 3 months" });
  await chart.scrollIntoViewIfNeeded();
  await expect(chart.locator(".recharts-wrapper")).toBeVisible();
  await expect(chart.getByText("ECB")).toBeVisible();
  await expect(chart.getByText("Bank Indonesia")).toBeVisible();
  expect(chartCode.length).toBeGreaterThan(0);
});
