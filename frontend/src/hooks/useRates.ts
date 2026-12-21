import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";

import { api } from "../lib/api";
import type { LatestRatesResponse, RateHistoryResponse } from "../lib/types";

type WaitOptions = {
  /** Set to false to wait, e.g. until the page knows which source to show */
  enabled?: boolean;
};

/** The latest rates query, shared by the hook and by route loaders that fetch it early. */
export function latestRatesQuery(provider = "BI") {
  return queryOptions({
    queryKey: ["rates", "latest", provider],
    queryFn: async () =>
      (await api.get<LatestRatesResponse>("/rates/latest", { params: { provider } })).data,
  });
}

export function useLatestRates(provider = "BI", { enabled }: WaitOptions = {}) {
  return useQuery({ ...latestRatesQuery(provider), placeholderData: keepPreviousData, enabled });
}

type RateHistoryParams = {
  base: string;
  start: string;
  end?: string;
  provider?: string;
};

/** The rate history query, shared by the hook and by route loaders that fetch it early. */
export function rateHistoryQuery({ base, start, end, provider = "BI" }: RateHistoryParams) {
  return queryOptions({
    queryKey: ["rates", "history", provider, base, start, end],
    queryFn: async () =>
      (
        await api.get<RateHistoryResponse>("/rates/history", {
          params: { base, start, end, provider },
        })
      ).data,
  });
}

export function useRateHistory(params: RateHistoryParams, { enabled }: WaitOptions = {}) {
  return useQuery({ ...rateHistoryQuery(params), placeholderData: keepPreviousData, enabled });
}
