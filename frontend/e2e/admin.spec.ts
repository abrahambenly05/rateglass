import { expect, test } from "@playwright/test";

import { MOCK_API_URL } from "../playwright.config";
import { mockApi, signIn } from "./mockApi";

test("a regular user sees no admin data", async ({ page }) => {
  await mockApi(page);
  await signIn(page);

  const adminRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().startsWith(`${MOCK_API_URL}/admin`)) adminRequests.push(request.url());
  });

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Admins only" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Admin panel" })).toBeHidden();

  // The page doesn't even ask the API for admin data.
  await page.waitForLoadState("networkidle");
  expect(adminRequests).toEqual([]);
});

test("an admin sees the overview and can filter the sync logs", async ({ page }) => {
  await mockApi(page, { admin: true });
  await signIn(page);
  await page.goto("/admin");

  await expect(page.getByRole("heading", { name: "Admin panel" })).toBeVisible();

  const overview = page.getByRole("region", { name: "Overview" });
  await expect(overview).toContainText("2 of 2 healthy");
  await expect(overview).toContainText("12.345");
  await expect(overview).toContainText("Across 2 users");

  // A header row and one row per sync run.
  const logs = page.getByRole("table");
  await expect(logs.getByRole("row")).toHaveCount(3);
  await expect(logs).toContainText("Bank Indonesia");
  await expect(logs).toContainText("Not published: SAR");

  await page.getByLabel("Provider").selectOption("ECB");
  await expect(logs.getByRole("row")).toHaveCount(2);
  await expect(logs).toContainText("European Central Bank");
  await expect(logs).not.toContainText("Bank Indonesia");
});

test("an admin can run a sync and sees its result", async ({ page }) => {
  await mockApi(page, { admin: true });
  // Holds the answer back, so the test can look at the page while the sync is running.
  let finishSync = () => {};
  const syncFinished = new Promise<void>((resolve) => {
    finishSync = resolve;
  });
  await page.route(`${MOCK_API_URL}/admin/sync`, async (route) => {
    await syncFinished;
    await route.fallback();
  });
  await signIn(page);
  await page.goto("/admin");

  const overview = page.getByRole("region", { name: "Overview" });
  const logs = page.getByRole("table");
  await expect(overview).toContainText("12.345");
  await expect(logs.getByRole("row")).toHaveCount(3);

  await page.getByRole("button", { name: "Run sync now" }).click();
  await expect(page.getByRole("button", { name: "Syncing..." })).toBeDisabled();

  finishSync();
  await expect(page.getByRole("button", { name: "Run sync now" })).toBeEnabled();
  // One new log per provider, and the overview counts the 2 x 19 new rates.
  await expect(logs.getByRole("row")).toHaveCount(5);
  await expect(overview).toContainText("12.383");
  await expect(page.getByRole("alert")).toBeHidden();
});

test("an admin can't start a sync while another one is running", async ({ page }) => {
  await mockApi(page, { admin: true, syncRunning: true });
  await signIn(page);
  await page.goto("/admin");

  const logs = page.getByRole("table");
  await expect(logs).toContainText("In progress");

  await page.getByRole("button", { name: "Run sync now" }).click();

  await expect(page.getByRole("alert")).toHaveText("A sync is already running.");
  await expect(logs.getByRole("row")).toHaveCount(4);
});

test("an admin can pause a currency and track it again", async ({ page }) => {
  await mockApi(page, { admin: true });
  await signIn(page);
  await page.goto("/admin");

  await page.getByRole("button", { name: "Tracked USD, click to pause" }).click();
  const paused = page.getByRole("button", { name: "Paused USD, click to track" });
  await expect(paused).toBeVisible();
  // Only USD changes.
  await expect(page.getByRole("button", { name: "Tracked EUR, click to pause" })).toBeVisible();

  // The change is stored by the API, not only shown on the page.
  await page.reload();
  await paused.click();
  await expect(page.getByRole("button", { name: "Tracked USD, click to pause" })).toBeVisible();
});
