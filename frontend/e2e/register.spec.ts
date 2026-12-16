import { expect, test } from "@playwright/test";

import { DEMO_PASSWORD, DEMO_USER, mockApi } from "./mockApi";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("creates an account and opens the dashboard", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("tab", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();

  await page.getByLabel("Full name").fill("New User");
  await page.getByLabel("Email").fill("new.user@example.com");
  await page.getByLabel("Password").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  // The greeting depends on the time of day, so only the first name is checked.
  await expect(page.getByRole("heading", { level: 1, name: /, New$/ })).toBeVisible();
  await expect(page.getByText("No favorites yet")).toBeVisible();
});

test("shows an error when the email is already registered", async ({ page }) => {
  await page.goto("/login?mode=register");

  await page.getByLabel("Full name").fill("Demo User");
  await page.getByLabel("Email").fill(DEMO_USER.email);
  await page.getByLabel("Password").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page.getByRole("alert")).toHaveText("Email is already registered.");
  await expect(page).toHaveURL(/\/login\?mode=register$/);
});
