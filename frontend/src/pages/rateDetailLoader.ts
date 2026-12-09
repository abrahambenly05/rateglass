import type { LoaderFunctionArgs } from "react-router-dom";

import { currenciesQuery } from "../hooks/useCurrencies";
import { latestRatesQuery, rateHistoryQuery } from "../hooks/useRates";
import { daysAgo } from "../lib/format";
import { queryClient } from "../lib/queryClient";

/** How many days of history the rate detail page shows when it opens (the 1M range). */
export const DEFAULT_RANGE_DAYS = 30;

/** The rate source asked for in the URL: the ECB when asked for, Bank Indonesia otherwise. */
export function providerFromSearch(search: URLSearchParams): "BI" | "ECB" {
  return search.get("provider") === "ECB" ? "ECB" : "BI";
}

/**
 * Starts loading the rate detail page's data while the page's code downloads, instead of after
 * it. It doesn't wait for the data: the page shows its skeleton as before, and its queries pick
 * up the requests that are already running, so nothing is fetched twice.
 */
export function rateDetailLoader({ params, request }: LoaderFunctionArgs) {
  const base = (params.base ?? "USD").toUpperCase();
  const provider = providerFromSearch(new URL(request.url).searchParams);

  void queryClient.prefetchQuery(currenciesQuery());
  void queryClient.prefetchQuery(latestRatesQuery(provider));
  void queryClient.prefetchQuery(
    rateHistoryQuery({ base, provider, start: daysAgo(DEFAULT_RANGE_DAYS) }),
  );

  return null;
}
