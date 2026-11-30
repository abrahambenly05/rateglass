import { useQuery } from "@tanstack/react-query";

import { api } from "../lib/api";
import type { Currency } from "../lib/types";

export function useCurrencies() {
  return useQuery({
    queryKey: ["currencies"],
    queryFn: async () => (await api.get<Currency[]>("/currencies")).data,
    staleTime: Infinity,
  });
}
