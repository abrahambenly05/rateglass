import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { api } from "../lib/api";
import { useStartSync } from "./useAdmin";

vi.mock("../lib/api", () => ({
  api: { post: vi.fn().mockResolvedValue({ data: { detail: "Sync finished." } }) },
}));

// From backend/app/jobs/sync.py: each of the 2 providers may ask for rates for 90 seconds, and
// its last request can take up to 41 seconds more.
const LONGEST_SYNC_MS = 2 * (90 + 41) * 1000;

function wrapper({ children }: { children: ReactNode }) {
  return createElement(QueryClientProvider, { client: new QueryClient() }, children);
}

afterEach(() => {
  vi.mocked(api.post).mockClear();
});

describe("useStartSync", () => {
  it("waits at least as long as the slowest sync can take", async () => {
    const { result } = renderHook(() => useStartSync(), { wrapper });

    await act(() => result.current.mutateAsync());

    expect(api.post).toHaveBeenCalledTimes(1);
    const [path, , config] = vi.mocked(api.post).mock.calls[0];
    expect(path).toBe("/admin/sync");
    expect(config?.timeout).toBeGreaterThanOrEqual(LONGEST_SYNC_MS);
  });
});
