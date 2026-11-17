const standard = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });
const precise = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 4 });

/** Small values (below 10) get more decimals, e.g. 0,0055 or 13,59. */
export function formatNumber(value: number): string {
  return Math.abs(value) < 10 ? precise.format(value) : standard.format(value);
}

export function formatPercent(value: number): string {
  const sign = value > 0 ? "+" : "";
  const formatted = value.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}${formatted}%`;
}

export function formatDate(
  isoDate: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" },
): string {
  const formatted = new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-GB", options);
  // en-GB shortens September to "Sept"; use "Sep" like the other months.
  return formatted.replace(/\bSept\b/, "Sep");
}

/** Local date as YYYY-MM-DD, so the date doesn't shift because of UTC. */
export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toIsoDate(date);
}

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Full timestamp in local time, e.g. "16 Nov, 09:18". */
export function formatDateTime(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${date.getDate()} ${MONTH_LABELS[date.getMonth()]}, ${time}`;
}