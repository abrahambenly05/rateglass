import { expect, test } from "@playwright/test";

import type { AppNotification } from "../src/lib/types";
import { mockApi, signIn } from "./mockApi";

// Dummy notifications from two triggered alerts. Neither has a link, so clicking one
// marks it as read without leaving the page.
const NOTIFICATIONS: AppNotification[] = [
  {
    id: 1,
    title: "USD/IDR rose above 15.950",
    body: "The Bank Indonesia reference rate is now 16.000.",
    link: null,
    is_read: false,
    created_at: "2026-11-30T10:00:00Z",
  },
  {
    id: 2,
    title: "SGD/IDR fell below 12.050",
    body: "The Bank Indonesia reference rate is now 12.000.",
    link: null,
    is_read: false,
    created_at: "2026-11-30T09:00:00Z",
  },
];

test.beforeEach(async ({ page }) => {
  await mockApi(page, { notifications: NOTIFICATIONS });
  await signIn(page);
});

test("marks a notification as read and updates the bell", async ({ page }) => {
  await page.goto("/notifications");

  await expect(page.getByRole("link", { name: "Notifications, 2 unread" })).toBeVisible();
  await expect(page.getByText("2 unread", { exact: true })).toBeVisible();

  const usdNotification = page.getByRole("button", { name: "USD/IDR rose above 15.950" });
  await expect(usdNotification).toContainText("Unread");
  await usdNotification.click();

  await expect(usdNotification).not.toContainText("Unread");
  await expect(page.getByRole("link", { name: "Notifications, 1 unread" })).toBeVisible();
  await expect(page.getByText("1 unread", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "SGD/IDR fell below 12.050" })).toContainText(
    "Unread",
  );
});

test("marks all notifications as read", async ({ page }) => {
  await page.goto("/notifications");
  await expect(page.getByRole("link", { name: "Notifications, 2 unread" })).toBeVisible();

  const markAll = page.getByRole("button", { name: "Mark all as read" });
  await markAll.click();

  await expect(page.getByText("You're all caught up")).toBeVisible();
  await expect(page.getByRole("link", { name: "Notifications", exact: true })).toBeVisible();
  await expect(markAll).toBeDisabled();
});
