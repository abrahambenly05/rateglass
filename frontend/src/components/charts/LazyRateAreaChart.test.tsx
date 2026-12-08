import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { LazyRateAreaChart } from "./LazyRateAreaChart";

// The real chart needs a browser layout; a stand-in shows when it has been loaded.
vi.mock("./RateAreaChart", () => ({
  RateAreaChart: ({ label }: { label: string }) => <p>Chart for {label}</p>,
}));

type ObserverCallback = (entries: Array<{ isIntersecting: boolean }>) => void;

let notifyObserver: ObserverCallback | undefined;
const disconnect = vi.fn();

class FakeIntersectionObserver {
  constructor(callback: ObserverCallback) {
    notifyObserver = callback;
  }
  observe() {}
  disconnect() {
    disconnect();
  }
}

beforeEach(() => {
  notifyObserver = undefined;
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
  disconnect.mockClear();
});

it("waits to load the chart until it is near the screen", async () => {
  render(<LazyRateAreaChart points={[]} label="USD/IDR" />);

  expect(screen.queryByText("Chart for USD/IDR")).not.toBeInTheDocument();

  act(() => notifyObserver?.([{ isIntersecting: true }]));

  expect(await screen.findByText("Chart for USD/IDR")).toBeInTheDocument();
  expect(disconnect).toHaveBeenCalled();
});

it("loads the chart at once when the browser cannot watch the screen", async () => {
  vi.stubGlobal("IntersectionObserver", undefined);

  render(<LazyRateAreaChart points={[]} label="USD/IDR" />);

  expect(await screen.findByText("Chart for USD/IDR")).toBeInTheDocument();
});
