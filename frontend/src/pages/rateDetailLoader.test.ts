import type { LoaderFunctionArgs } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { latestRatesQuery } from "../hooks/useRates";
import { api } from "../lib/api";
import { daysAgo } from "../lib/format";
import { queryClient } from "../lib/queryClient";
import { rateDetailLoader } from "./rateDetailLoader";

vi.mock("../lib/api", () => ({
  api: { get: vi.fn().mockResolvedValue({ data: [] }) },
}));

function load(url: string, base: string) {
  return rateDetailLoader({ params: { base }, request: { url } } as unknown as LoaderFunctionArgs);
}

afterEach(() => {
  queryClient.clear();
  vi.mocked(api.get).mockClear();
});

describe("rateDetailLoader", () => {
  it("starts fetching the page's data without waiting for it", async () => {
    expect(load("http://localhost/rates/usd?provider=ECB", "usd")).toBeNull();

    await vi.waitFor(() => {
      expect(api.get).toHaveBeenCalledWith("/currencies");
      expect(api.get).toHaveBeenCalledWith("/rates/latest", { params: { provider: "ECB" } });
      expect(api.get).toHaveBeenCalledWith("/rates/history", {
        params: { base: "USD", start: daysAgo(30), end: undefined, provider: "ECB" },
      });
    });

    // Stored under the same key the page's hook reads, so the page doesn't fetch it again.
    await vi.waitFor(() => {
      expect(queryClient.getQueryData(latestRatesQuery("ECB").queryKey)).toEqual([]);
    });
  });

  it("uses Bank Indonesia when the URL asks for any other source", async () => {
    load("http://localhost/rates/eur?provider=xyz", "eur");

    await vi.waitFor(() => {
      expect(api.get).toHaveBeenCalledWith("/rates/latest", { params: { provider: "BI" } });
      expect(api.get).toHaveBeenCalledWith("/rates/history", {
        params: { base: "EUR", start: daysAgo(30), end: undefined, provider: "BI" },
      });
    });
  });
});
