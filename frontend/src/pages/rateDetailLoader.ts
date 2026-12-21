import type { LoaderFunctionArgs } from "react-router-dom";

import { currenciesQuery } from "../hooks/useCurrencies";
import { latestRatesQuery, rateHistoryQuery } from "../hooks/useRates";
import { daysAgo } from "../lib/format";
import { queryClient } from "../lib/queryClient";
import { getToken } from "../lib/token";
import type { RateProvider } from "../lib/types";

/** How many days of history the rate detail page shows when it opens (the 1M range). */
export const DEFAULT_RANGE_DAYS = 30;

/** The rate source named in the URL, or null if the URL names none (or an unknown one). */
export function providerInUrl(search: URLSearchParams): RateProvider | null {
  const value = search.get("provider");
  return value === "BI" || value === "ECB" ? value : null;
}

/**
 * Starts loading the rate detail page's data while the page's code downloads, instead of after
 * it. It doesn't wait for the data: the page shows its skeleton as before, and its queries pick
 * up the requests that are already running, so nothing is fetched twice.
 */
export function rateDetailLoader({ params, request }: LoaderFunctionArgs) {
  const base = (params.base ?? "USD").toUpperCase();

  void queryClient.prefetchQuery(currenciesQuery());

  // Without a source in the URL, a signed-in user sees their default source, which is only
  // known once their account has loaded. Fetching Bank Indonesia now could be wasted, so the
  // page fetches the rates itself once it knows. Visitors get Bank Indonesia, as before.
  const provider =
    providerInUrl(new URL(request.url).searchParams) ?? (getToken() === null ? "BI" : null);
  if (provider === null) {
    return null;
  }

  void queryClient.prefetchQuery(latestRatesQuery(provider));
  void queryClient.prefetchQuery(
    rateHistoryQuery({ base, provider, start: daysAgo(DEFAULT_RANGE_DAYS) }),
  );

  return null;
}
