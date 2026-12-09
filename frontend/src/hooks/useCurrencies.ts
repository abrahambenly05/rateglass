import { queryOptions, useQuery } from "@tanstack/react-query";

import { api } from "../lib/api";
import type { Currency } from "../lib/types";

/** The currency list query, shared by the hook and by route loaders that fetch it early. */
export function currenciesQuery() {
  return queryOptions({
    queryKey: ["currencies"],
    queryFn: async () => (await api.get<Currency[]>("/currencies")).data,
    staleTime: Infinity,
  });
}

export function useCurrencies() {
  return useQuery(currenciesQuery());
}
