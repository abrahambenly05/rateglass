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

test("edits the direction and target of an alert", async ({ page }) => {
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
  await page.getByRole("button", { name: "Edit", exact: true }).click();

  // The form switches to this alert and starts from its current target.
  await expect(page.getByRole("heading", { name: "Edit USD / IDR alert" })).toBeVisible();
  const target = page.getByLabel("Target rate");
  await expect(target).toHaveValue("17000");

  await page.getByRole("button", { name: "Below" }).click();
  await target.fill("15500");
  await page.getByRole("button", { name: "Save changes" }).click();

  // The dummy USD rate is 16.000 IDR, so the new target is 500 away.
  await expect(page.getByText("USD / IDR below 15.500")).toBeVisible();
  await expect(page.getByText("Now 16.000 · 500 away")).toBeVisible();
  await expect(page.getByText("USD / IDR above 17.000")).toBeHidden();
  // After saving, the form is ready for a new alert again.
  await expect(page.getByRole("heading", { name: "New alert" })).toBeVisible();
});

test("re-arms a triggered alert", async ({ page }) => {
  await mockApi(page, {
    alerts: [
      {
        id: 1,
        base: "SGD",
        quote: "IDR",
        provider: "BI",
        direction: "below",
        target_rate: 12050,
        triggered_at: "2026-11-30T09:00:00Z",
        triggered_rate: 12000,
        created_at: "2026-11-28T08:00:00Z",
      },
    ],
  });
  await signIn(page);
  await page.goto("/alerts");

  await expect(page.getByText("Triggered 30 Nov 2026 at 12.000")).toBeVisible();
  await expect(page.getByRole("button", { name: "Triggered 1" })).toBeVisible();

  await page.getByRole("button", { name: "Re-arm" }).click();

  // Watching again. The dummy SGD rate of 12.000 is still below the target.
  await expect(
    page.getByText("Now 12.000 · target reached, triggers after the next sync"),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Watching 1" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Triggered 0" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit", exact: true })).toBeVisible();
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
