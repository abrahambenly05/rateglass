import { describe, expect, it } from "vitest";

import { historyCsvFilename, historyToCsv, toCsv } from "./csv";
import type { RateHistoryResponse } from "./types";

// Dummy rates for the tests, not real published values.
const HISTORY: RateHistoryResponse = {
  provider: "BI",
  base: "CNY",
  quote: "IDR",
  start: "2026-10-28",
  end: "2026-11-27",
  points: [
    { rate_date: "2026-10-28", rate: 2720.15 },
    { rate_date: "2026-10-29", rate: 2727.4 },
  ],
  stats: { high: 2727.4, low: 2720.15, average: 2723.78, change: 7.25, change_percent: 0.27 },
};

describe("toCsv", () => {
  it("joins cells with commas and rows with CRLF", () => {
    expect(
      toCsv([
        ["a", "b"],
        [1, 2.5],
      ]),
    ).toBe("a,b\r\n1,2.5\r\n");
  });

  it("quotes cells that contain commas, quotes or line breaks", () => {
    expect(toCsv([["Hong Kong, SAR", 'say "hi"']])).toBe('"Hong Kong, SAR","say ""hi"""\r\n');
  });
});

describe("historyToCsv", () => {
  it("writes a header and one row per day with plain numbers", () => {
    expect(historyToCsv(HISTORY)).toBe(
      "date,base,quote,provider,rate\r\n" +
        "2026-10-28,CNY,IDR,BI,2720.15\r\n" +
        "2026-10-29,CNY,IDR,BI,2727.4\r\n",
    );
  });
});

describe("historyCsvFilename", () => {
  it("names the pair, the source, and the first and last dates", () => {
    expect(historyCsvFilename(HISTORY)).toBe("rateglass_CNY-IDR_BI_2026-10-28_2026-10-29.csv");
  });
});
