import { expect, test, type Page } from "@playwright/test";

import { DEMO_PASSWORD, DEMO_USER, mockApi } from "./mockApi";

const NEW_PASSWORD = "new-dummy-password";

/**
 * Signs in through the login form. These tests don't use signIn(), because its saved
 * token would come back on every page load, even after the account signs out.
 */
async function signInWithForm(page: Page, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(DEMO_USER.email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function signOut(page: Page) {
  await page.evaluate(() => localStorage.removeItem("rateglass_token"));
}

async function changePassword(page: Page, current: string, next: string) {
  await page.getByRole("button", { name: "Change password" }).click();
  await page.getByLabel("Current password", { exact: true }).fill(current);
  await page.getByLabel("New password", { exact: true }).fill(next);
  await page.getByLabel("Confirm new password", { exact: true }).fill(next);
  await page.getByRole("button", { name: "Update password" }).click();
}

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  await signInWithForm(page, DEMO_PASSWORD);
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/settings");
});

test("changes the password, so only the new one signs in", async ({ page }) => {
  await changePassword(page, DEMO_PASSWORD, NEW_PASSWORD);
  await expect(page.getByRole("status")).toHaveText("Your password has been changed.");

  await signOut(page);
  await signInWithForm(page, DEMO_PASSWORD);
  await expect(page.getByRole("alert")).toHaveText("Incorrect email or password.");

  await signInWithForm(page, NEW_PASSWORD);
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("rejects a wrong current password", async ({ page }) => {
  await changePassword(page, "wrong-password", NEW_PASSWORD);
  await expect(page.getByRole("alert")).toHaveText("Current password is incorrect.");
});

test("deletes the account and signs out", async ({ page }) => {
  await page.getByRole("button", { name: "Delete account" }).click();
  await page.getByLabel("Enter your password to confirm").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Delete my account" }).click();

  // Back on the home page, with the saved token gone.
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Exchange rates");
  expect(await page.evaluate(() => localStorage.getItem("rateglass_token"))).toBeNull();

  // The deleted account can no longer sign in.
  await signInWithForm(page, DEMO_PASSWORD);
  await expect(page.getByRole("alert")).toHaveText("Incorrect email or password.");
});
