import type { Page, Route } from "@playwright/test";

import { MOCK_API_URL } from "../playwright.config";
import type {
  Currency,
  LatestRate,
  LatestRatesResponse,
  RateHistoryResponse,
} from "../src/lib/types";

// Dummy reference rates, not real market data. Round numbers keep the expected results
// in the tests easy to check by hand.
export const LATEST_DATE = "2026-11-30";

const CURRENCIES: Currency[] = [
  { code: "IDR", name: "Indonesian Rupiah", symbol: "Rp" },
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥" },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥" },
];

/** IDR per 1 unit of each currency: [latest rate, previous rate]. */
const RATES: Record<string, Record<string, [number, number]>> = {
  BI: {
    USD: [16000, 15920],
    EUR: [17500, 17600],
    SGD: [12000, 11950],
    JPY: [105, 106],
    CNY: [2250, 2240],
  },
  ECB: {
    USD: [16100, 16050],
    EUR: [17600, 17650],
    SGD: [12100, 12080],
    JPY: [106, 106],
    CNY: [2260, 2255],
  },
};

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
};

function percent(rate: number, previous: number): number {
  return Number((((rate - previous) / previous) * 100).toFixed(4));
}

function latestRates(provider: string): LatestRatesResponse {
  const rates: LatestRate[] = Object.entries(RATES[provider] ?? {}).map(
    ([base, [rate, previous]]) => ({
      provider,
      base,
      quote: "IDR",
      rate,
      rate_date: LATEST_DATE,
      previous_rate: previous,
      change: rate - previous,
      change_percent: percent(rate, previous),
    }),
  );
  return { provider, quote: "IDR", rates };
}

function rateHistory(params: URLSearchParams): RateHistoryResponse {
  const provider = params.get("provider") ?? "BI";
  const base = (params.get("base") ?? "USD").toUpperCase();
  const start = params.get("start") ?? "2026-11-01";
  const end = params.get("end") ?? LATEST_DATE;
  const [rate, previous] = RATES[provider]?.[base] ?? [1, 1];

  return {
    provider,
    base,
    quote: "IDR",
    start,
    end,
    points: [
      { rate_date: start, rate: previous },
      { rate_date: end, rate },
    ],
    stats: {
      high: Math.max(rate, previous),
      low: Math.min(rate, previous),
      average: (rate + previous) / 2,
      change: rate - previous,
      change_percent: percent(rate, previous),
    },
  };
}

function reply(route: Route, json: unknown, status = 200) {
  return route.fulfill({ status, json, headers: CORS_HEADERS });
}

/** Answers every request to the fake API with dummy data. Unknown paths get a 404. */
export async function mockApi(page: Page): Promise<void> {
  await page.route(`${MOCK_API_URL}/**`, async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url());
    switch (url.pathname) {
      case "/currencies":
        return reply(route, CURRENCIES);
      case "/rates/latest":
        return reply(route, latestRates(url.searchParams.get("provider") ?? "BI"));
      case "/rates/history":
        return reply(route, rateHistory(url.searchParams));
      default:
        // Shows up in the terminal, so a missing mock is easy to spot.
        console.warn(`No mock for ${request.method()} ${url.pathname}`);
        return reply(route, { detail: "Not mocked." }, 404);
    }
  });
}
