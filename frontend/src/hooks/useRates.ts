import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "../lib/api";
import type { LatestRatesResponse, RateHistoryResponse } from "../lib/types";

export function useLatestRates(provider = "BI") {
  return useQuery({
    queryKey: ["rates", "latest", provider],
    queryFn: async () =>
      (await api.get<LatestRatesResponse>("/rates/latest", { params: { provider } })).data,
    placeholderData: keepPreviousData,
  });
}

type RateHistoryParams = {
  base: string;
  start: string;
  end?: string;
  provider?: string;
};

export function useRateHistory({ base, start, end, provider = "BI" }: RateHistoryParams) {
  return useQuery({
    queryKey: ["rates", "history", provider, base, start, end],
    queryFn: async () =>
      (
        await api.get<RateHistoryResponse>("/rates/history", {
          params: { base, start, end, provider },
        })
      ).data,
    placeholderData: keepPreviousData,
  });
}
