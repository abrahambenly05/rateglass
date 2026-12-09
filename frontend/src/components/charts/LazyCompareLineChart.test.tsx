import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LazyCompareLineChart } from "./LazyCompareLineChart";

vi.mock("./CompareLineChart", () => ({
  CompareLineChart: ({ data }: { data: unknown[] }) => (
    <p>Compare chart with {data.length} points</p>
  ),
}));

type Entry = { isIntersecting: boolean };

let notifyObserver: ((entries: Entry[]) => void) | undefined;

class FakeIntersectionObserver {
  observe = vi.fn();
  disconnect = vi.fn();

  constructor(callback: (entries: Entry[]) => void) {
    notifyObserver = callback;
  }
}

const DATA = [
  { date: "2026-12-07", ecb: 18390, bi: 18400 },
  { date: "2026-12-08", ecb: 18398, bi: 18404 },
];

afterEach(() => {
  vi.unstubAllGlobals();
  notifyObserver = undefined;
});

describe("LazyCompareLineChart", () => {
  it("loads the chart only when it comes near the screen", async () => {
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
    render(<LazyCompareLineChart data={DATA} formatValue={String} />);

    expect(screen.queryByText("Compare chart with 2 points")).toBeNull();

    act(() => notifyObserver?.([{ isIntersecting: true }]));

    expect(await screen.findByText("Compare chart with 2 points")).toBeTruthy();
  });

  it("loads the chart at once when IntersectionObserver is not available", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<LazyCompareLineChart data={DATA} formatValue={String} />);

    expect(await screen.findByText("Compare chart with 2 points")).toBeTruthy();
  });
});
