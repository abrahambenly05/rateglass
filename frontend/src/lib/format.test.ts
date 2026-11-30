import { afterEach, describe, expect, it, vi } from "vitest";

import {
  daysAgo,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  parseDecimal,
  toDecimalInput,
  toIsoDate,
} from "./format";

describe("parseDecimal", () => {
  it.each([
    ["18.250,50", 18250.5],
    ["1.000.000", 1000000],
    ["18.250", 18250],
    ["0,5", 0.5],
    ["16500", 16500],
  ])("reads the Indonesian format %s", (text, expected) => {
    expect(parseDecimal(text)).toBe(expected);
  });

  it.each([
    ["18,250.50", 18250.5],
    ["18250.5", 18250.5],
    ["0.0055", 0.0055],
    ["1.5", 1.5],
  ])("reads the English format %s", (text, expected) => {
    expect(parseDecimal(text)).toBe(expected);
  });

  it("ignores surrounding and inner spaces", () => {
    expect(parseDecimal(" 1 000,25 ")).toBe(1000.25);
  });

  it.each(["", "   ", "abc", "-5", "1,2,3", "12a", ".5", "5."])(
    "returns null for invalid input %j",
    (text) => {
      expect(parseDecimal(text)).toBeNull();
    },
  );
});

describe("toDecimalInput", () => {
  it("uses a comma as the decimal separator", () => {
    expect(toDecimalInput(1.164)).toBe("1,164");
    expect(toDecimalInput(16500)).toBe("16500");
  });

  it("round-trips through parseDecimal", () => {
    expect(parseDecimal(toDecimalInput(0.0055))).toBe(0.0055);
  });
});

describe("formatNumber", () => {
  it("uses Indonesian separators with two decimals for larger values", () => {
    expect(formatNumber(16250.5)).toBe("16.250,50");
    expect(formatNumber(13.5912)).toBe("13,59");
  });

  it("keeps up to 4 decimals for values below 10", () => {
    expect(formatNumber(0.0055)).toBe("0,0055");
    expect(formatNumber(1.16444)).toBe("1,1644");
  });

  it("shows two decimals for values that are not whole numbers", () => {
    expect(formatNumber(13.8)).toBe("13,80");
    expect(formatNumber(20181.2)).toBe("20.181,20");
  });

  it("drops the decimals of whole numbers", () => {
    expect(formatNumber(18390)).toBe("18.390");
  });
});

describe("formatPercent", () => {
  it("adds a plus sign to positive changes", () => {
    expect(formatPercent(1.25)).toBe("+1,25%");
  });

  it("keeps the minus sign on negative changes", () => {
    expect(formatPercent(-0.5)).toBe("-0,50%");
  });

  it("shows zero without a sign", () => {
    expect(formatPercent(0)).toBe("0,00%");
  });
});

describe("formatDate", () => {
  it("formats an ISO date as day, short month and year", () => {
    expect(formatDate("2026-11-20")).toBe("20 Nov 2026");
  });

  it('shortens September to "Sep" instead of "Sept"', () => {
    expect(formatDate("2026-09-05")).toBe("5 Sep 2026");
  });

  it("accepts custom options", () => {
    expect(formatDate("2026-10-20", { day: "numeric", month: "short" })).toBe("20 Oct");
  });
});

describe("formatDateTime", () => {
  it("shows the day, month and 24-hour local time", () => {
    const localTime = new Date(2026, 10, 16, 9, 18);

    expect(formatDateTime(localTime.toISOString())).toBe("16 Nov, 09:18");
  });
});

describe("toIsoDate and daysAgo", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("pads the month and day", () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("counts back from today across a month boundary", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 3, 10, 0));

    expect(daysAgo(0)).toBe("2026-11-03");
    expect(daysAgo(7)).toBe("2026-10-27");
  });
});
