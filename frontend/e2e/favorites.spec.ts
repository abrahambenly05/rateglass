import { expect, test } from "@playwright/test";

import { mockApi, signIn } from "./mockApi";

test("saves a pair on the rate detail page and shows it on the dashboard", async ({ page }) => {
  await mockApi(page);
  await signIn(page);
  await page.goto("/rates/usd");
  await expect(page.getByRole("heading", { name: "USD to IDR" })).toBeVisible();

  await page.getByRole("button", { name: "Save USD/IDR to favorites" }).click();

  const saved = page.getByRole("button", { name: "Remove USD/IDR from favorites" });
  await expect(saved).toHaveAttribute("aria-pressed", "true");
  await expect(saved).toContainText("Saved");

  // A fresh page load, so the dashboard reads the favorite back from the API.
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Your favorites (1)" })).toBeVisible();

  // The dummy BI rate for USD is 16.000 IDR.
  const card = page.getByRole("link", { name: /^USD \/ IDR/ });
  await expect(card).toContainText("16.000");

  await card.click();
  await expect(page).toHaveURL(/\/rates\/usd$/);
});

test("removes a saved pair and the dashboard shows it is empty", async ({ page }) => {
  await mockApi(page, {
    favorites: [{ id: 1, base: "USD", quote: "IDR", created_at: "2026-11-30T10:00:00Z" }],
  });
  await signIn(page);
  await page.goto("/rates/usd");

  const saved = page.getByRole("button", { name: "Remove USD/IDR from favorites" });
  await expect(saved).toHaveAttribute("aria-pressed", "true");
  await saved.click();

  const save = page.getByRole("button", { name: "Save USD/IDR to favorites" });
  await expect(save).toHaveAttribute("aria-pressed", "false");

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Your favorites (0)" })).toBeVisible();
  await expect(page.getByText("No favorites yet")).toBeVisible();
});
