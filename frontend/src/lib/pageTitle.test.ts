import { describe, expect, it } from "vitest";

import { formatPageTitle, rateDetailTitle } from "./pageTitle";

describe("formatPageTitle", () => {
  it("adds the app name after the page title", () => {
    expect(formatPageTitle("Currency converter")).toBe("Currency converter · RateGlass");
  });

  it("uses the home title when there is no page title", () => {
    expect(formatPageTitle()).toBe("RateGlass · Exchange rates, crystal clear");
  });
});

describe("rateDetailTitle", () => {
  it("shows the currency code from the URL in capitals", () => {
    expect(rateDetailTitle({ base: "usd" })).toBe("USD to IDR");
  });
});
