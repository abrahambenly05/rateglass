import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import type { AppNotification, Favorite, RateAlert } from "../src/lib/types";
import { mockApi, signIn } from "./mockApi";

type PageToScan = {
  name: string;
  path: string;
  /** Needs a signed-in user */
  signedIn?: boolean;
  /** Needs an admin account */
  admin?: boolean;
};

const PAGES: PageToScan[] = [
  { name: "home", path: "/" },
  { name: "converter", path: "/converter" },
  { name: "currencies", path: "/currencies" },
  { name: "rate detail", path: "/rates/usd" },
  { name: "compare", path: "/compare" },
  { name: "about", path: "/about" },
  { name: "login", path: "/login" },
  { name: "dashboard", path: "/dashboard", signedIn: true },
  { name: "alerts", path: "/alerts", signedIn: true },
  { name: "notifications", path: "/notifications", signedIn: true },
  { name: "settings", path: "/settings", signedIn: true },
  { name: "admin", path: "/admin", signedIn: true, admin: true },
];

// Dummy data, so the signed-in pages are scanned with content and not only their empty states.
const FAVORITES: Favorite[] = [
  { id: 1, base: "USD", quote: "IDR", created_at: "2026-11-29T08:00:00Z" },
  { id: 2, base: "EUR", quote: "IDR", created_at: "2026-11-29T08:05:00Z" },
];

// One active alert and one that has already been triggered.
const ALERTS: RateAlert[] = [
  {
    id: 1,
    base: "USD",
    quote: "IDR",
    provider: "BI",
    direction: "above",
    target_rate: 16500,
    triggered_at: null,
    triggered_rate: null,
    created_at: "2026-11-29T08:00:00Z",
  },
  {
    id: 2,
    base: "SGD",
    quote: "IDR",
    provider: "BI",
    direction: "below",
    target_rate: 12050,
    triggered_at: "2026-11-30T09:00:00Z",
    triggered_rate: 12000,
    created_at: "2026-11-28T08:00:00Z",
  },
];

// One unread and one read notification, so both styles are checked.
const NOTIFICATIONS: AppNotification[] = [
  {
    id: 1,
    title: "SGD/IDR fell below 12.050",
    body: "The Bank Indonesia reference rate is now 12.000.",
    link: null,
    is_read: false,
    created_at: "2026-11-30T09:00:00Z",
  },
  {
    id: 2,
    title: "USD/IDR rose above 15.950",
    body: "The Bank Indonesia reference rate is now 16.000.",
    link: null,
    is_read: true,
    created_at: "2026-11-29T10:00:00Z",
  },
];

// WCAG 2.1 level A and AA rules.
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/** Runs axe on the page and lists each violation with the elements it found. */
async function findViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations.map((violation) => ({
    rule: violation.id,
    impact: violation.impact,
    elements: violation.nodes.map((node) => ({
      target: node.target.join(" "),
      problem: node.failureSummary,
    })),
  }));
}

for (const theme of ["light", "dark"] as const) {
  test.describe(`${theme} mode`, () => {
    // The app follows the system setting, so this switches its theme.
    test.use({ colorScheme: theme });

    for (const { name, path, signedIn, admin } of PAGES) {
      test(`${name} page has no WCAG A or AA violations`, async ({ page }) => {
        await mockApi(page, {
          admin,
          favorites: FAVORITES,
          alerts: ALERTS,
          notifications: NOTIFICATIONS,
        });
        if (signedIn) {
          await signIn(page);
        }

        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
        await page.waitForLoadState("networkidle");

        expect(await findViolations(page)).toEqual([]);
      });
    }
  });
}
