import { describe, expect, it } from "vitest";

import { getMonthTicks } from "./chartTicks";

// 15 Jan 2024, then the first day of every month from February to December 2024.
const ELEVEN_MONTHS = [
  "2024-01-15",
  ...Array.from({ length: 11 }, (_, index) => `2024-${String(index + 2).padStart(2, "0")}-01`),
];

describe("getMonthTicks", () => {
  it("puts one tick on the first date of each month, skipping the first month", () => {
    const dates = [
      "2026-03-27",
      "2026-03-30",
      "2026-04-01",
      "2026-04-02",
      "2026-04-30",
      "2026-05-04",
      "2026-05-05",
    ];

    expect(getMonthTicks(dates)).toEqual(["2026-04-01", "2026-05-04"]);
  });

  it("returns no ticks when the data covers a single month", () => {
    expect(getMonthTicks([])).toEqual([]);
    expect(getMonthTicks(["2026-11-20", "2026-11-27"])).toEqual([]);
  });

  it("keeps every month up to maxTicks", () => {
    expect(getMonthTicks(ELEVEN_MONTHS)).toHaveLength(11);
  });

  it("keeps every second month when there are more months than maxTicks", () => {
    expect(getMonthTicks(ELEVEN_MONTHS, 6)).toEqual([
      "2024-02-01",
      "2024-04-01",
      "2024-06-01",
      "2024-08-01",
      "2024-10-01",
      "2024-12-01",
    ]);
  });
});
