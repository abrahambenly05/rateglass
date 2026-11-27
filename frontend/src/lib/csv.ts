import type { RateHistoryResponse } from "./types";

// Excel needs the byte order mark to read the file as UTF-8.
const BOM = "\uFEFF";

function escapeCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** Rows as CSV text: comma separated, CRLF line endings, quoted only when needed. */
export function toCsv(rows: (string | number)[][]): string {
  return (
    rows.map((row) => row.map((cell) => escapeCell(String(cell))).join(",")).join("\r\n") + "\r\n"
  );
}

/**
 * Rate history as CSV, one row per published day. Dates are ISO and rates are plain
 * numbers (dot decimals, no thousand separators), so spreadsheets and scripts read them
 * the same way.
 */
export function historyToCsv(history: RateHistoryResponse): string {
  return toCsv([
    ["date", "base", "quote", "provider", "rate"],
    ...history.points.map((point) => [
      point.rate_date,
      history.base,
      history.quote,
      history.provider,
      point.rate,
    ]),
  ]);
}

/** For example "rateglass_CNY-IDR_BI_2026-10-28_2026-11-27.csv". */
export function historyCsvFilename(history: RateHistoryResponse): string {
  const first = history.points[0]?.rate_date ?? history.start;
  const last = history.points.at(-1)?.rate_date ?? history.end;
  return `rateglass_${history.base}-${history.quote}_${history.provider}_${first}_${last}.csv`;
}

/** Starts a download of the CSV text in the browser. */
export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([BOM + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before the URL is released.
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
