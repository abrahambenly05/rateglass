import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { mockApi } from "./mockApi";

const PAGES = [
  { name: "home", path: "/" },
  { name: "converter", path: "/converter" },
  { name: "currencies", path: "/currencies" },
  { name: "rate detail", path: "/rates/usd" },
  { name: "compare", path: "/compare" },
  { name: "about", path: "/about" },
  { name: "login", path: "/login" },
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

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

for (const theme of ["light", "dark"] as const) {
  test.describe(`${theme} mode`, () => {
    // The app follows the system setting, so this switches its theme.
    test.use({ colorScheme: theme });

    for (const { name, path } of PAGES) {
      test(`${name} page has no WCAG A or AA violations`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
        await page.waitForLoadState("networkidle");

        expect(await findViolations(page)).toEqual([]);
      });
    }
  });
}
