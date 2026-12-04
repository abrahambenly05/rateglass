import { expect, test } from "@playwright/test";

import { DEMO_PASSWORD, DEMO_USER, mockApi } from "./mockApi";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("sends signed-out visitors to the login page", async ({ page }) => {
  await page.goto("/alerts");

  await expect(page).toHaveURL(/\/login$/);
  await expect(page).toHaveTitle("Sign in · RateGlass");
});

test("signs in and returns to the page the visitor asked for", async ({ page }) => {
  await page.goto("/alerts");
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel("Email").fill(DEMO_USER.email);
  await page.getByLabel("Password").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL(/\/alerts$/);
  await expect(page.getByRole("heading", { name: "Rate alerts" })).toBeVisible();
});

test("shows an error when the password is wrong", async ({ page }) => {
  await page.goto("/login");

  await page.getByLabel("Email").fill(DEMO_USER.email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});
