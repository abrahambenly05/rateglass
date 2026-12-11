import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import type { RateHistoryResponse } from "../src/lib/types";
import { mockApi } from "./mockApi";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("rate detail exports the selected range as a CSV file", async ({ page }) => {
  await page.goto("/rates/usd");
  await expect(page.getByRole("heading", { name: "USD to IDR" })).toBeVisible();

  const chart = page.getByRole("region", { name: "Rate chart" });
  await expect(chart.getByText("Change (1M)")).toBeVisible();

  // Switch to 1Y and keep the data the page receives, to compare the file against it.
  const historyResponse = page.waitForResponse(
    (response) => new URL(response.url()).pathname === "/rates/history",
  );
  await chart.getByRole("button", { name: "1Y", exact: true }).click();
  const history = (await (await historyResponse).json()) as RateHistoryResponse;
  expect(history.points.length).toBeGreaterThan(0);

  // The button stays disabled while the previous range is still on screen.
  const exportButton = chart.getByRole("button", { name: "Export USD/IDR 1Y history as CSV" });
  await expect(exportButton).toBeEnabled();

  const downloadPromise = page.waitForEvent("download");
  await exportButton.click();
  const download = await downloadPromise;

  const dates = history.points.map((point) => point.rate_date);
  expect(download.suggestedFilename()).toBe(`rateglass_USD-IDR_BI_${dates[0]}_${dates.at(-1)}.csv`);

  const lines = [
    "date,base,quote,provider,rate",
    ...history.points.map((point) => `${point.rate_date},USD,IDR,BI,${point.rate}`),
  ];
  const text = await readFile(await download.path(), "utf8");
  // Byte order mark first so Excel reads UTF-8, then CRLF line endings.
  expect(text).toBe(`\uFEFF${lines.join("\r\n")}\r\n`);
});
