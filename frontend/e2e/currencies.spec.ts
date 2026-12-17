import { expect, test } from "@playwright/test";

import { mockApi } from "./mockApi";

test("marks a rate that is older than the date in the heading", async ({ page }) => {
  // Like Bank Indonesia skipping a currency for a day: JPY still has an older rate.
  await mockApi(page, { rateDates: { JPY: "2026-11-27" } });
  await page.goto("/currencies");

  await expect(page.getByText(/Bank Indonesia reference, 30 Nov 2026/)).toBeVisible();

  const list = page.getByRole("region", { name: "Currency list" });
  await expect(list.getByRole("row").filter({ hasText: "Japanese Yen" })).toContainText(
    "Rate of 27 Nov 2026",
  );
  await expect(list.getByRole("row").filter({ hasText: "US Dollar" })).not.toContainText("Rate of");
  // Only the older rate gets the note.
  await expect(list.getByText(/^Rate of/)).toHaveCount(1);
});
