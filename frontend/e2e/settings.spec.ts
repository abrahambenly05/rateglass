import { expect, test } from "@playwright/test";

import { getProviderName } from "../src/lib/providers";
import { mockApi, signIn } from "./mockApi";

test("changing the default rate source updates the dashboard", async ({ page }) => {
  await mockApi(page, {
    favorites: [{ id: 1, base: "USD", quote: "IDR", created_at: "2026-11-30T10:00:00Z" }],
  });
  await signIn(page);

  // The demo user starts on Bank Indonesia: the dummy USD rate is 16.000 IDR.
  await page.goto("/dashboard");
  const card = page.getByRole("link", { name: /^USD \/ IDR/ });
  await expect(card).toContainText("16.000");

  await page.goto("/settings");
  const source = page.getByRole("group", { name: "Default rate source" });
  const ecb = source.getByRole("button", { name: getProviderName("ECB"), exact: true });
  await ecb.click();
  await expect(ecb).toHaveAttribute("aria-pressed", "true");

  const save = page.getByRole("button", { name: "Save changes" });
  await save.click();
  await expect(page.getByRole("status")).toHaveText("Your settings have been saved.");
  await expect(save).toBeDisabled();

  // A fresh page load, so the dashboard reads the saved setting back from the API.
  // The dummy ECB rate for USD is 16.100 IDR.
  await page.goto("/dashboard");
  await expect(card).toContainText("16.100");
});
