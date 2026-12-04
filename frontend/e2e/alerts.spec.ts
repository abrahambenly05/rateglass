import { expect, test } from "@playwright/test";

import { mockApi, signIn } from "./mockApi";

test("creates an alert and lists it", async ({ page }) => {
  await mockApi(page);
  await signIn(page);
  await page.goto("/alerts");

  await expect(page.getByText("No alerts yet.")).toBeVisible();

  await page.getByLabel("Currency", { exact: true }).selectOption("SGD");
  await page.getByRole("button", { name: "Below" }).click();
  await page.getByLabel("Target rate").fill("11500");
  await page.getByRole("button", { name: "Create alert" }).click();

  // The dummy SGD rate is 12.000 IDR, so the target is 500 away
  await expect(page.getByText("SGD / IDR below 11.500")).toBeVisible();
  await expect(page.getByText("Now 12.000 · 500 away")).toBeVisible();
  await expect(page.getByRole("button", { name: "Watching 1" })).toBeVisible();
});

test("deletes an alert", async ({ page }) => {
  await mockApi(page, {
    alerts: [
      {
        id: 1,
        base: "USD",
        quote: "IDR",
        provider: "BI",
        direction: "above",
        target_rate: 17000,
        triggered_at: null,
        triggered_rate: null,
        created_at: "2026-11-30T10:00:00Z",
      },
    ],
  });
  await signIn(page);
  await page.goto("/alerts");

  await expect(page.getByText("USD / IDR above 17.000")).toBeVisible();
  await page.getByRole("button", { name: "Delete USD/IDR alert" }).click();

  await expect(page.getByText("USD / IDR above 17.000")).toBeHidden();
  await expect(page.getByText("No alerts yet.")).toBeVisible();
});
