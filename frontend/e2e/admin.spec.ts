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
