const standard = new Intl.NumberFormat("id-ID", { 
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const precise = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 4 });

/**
 * Values of 10 or more get two decimals, or none for whole numbers: 13,80 and 18.390.
 * This is the same rule as the backend's format_rate, so alerts and notifications show
 * the same number. Small values (below 10) keep up to four decimals, e.g. 0,0055.
 */
export function formatNumber(value: number): string {
  if (Math.abs(value) < 10) return precise.format(value);
  const formatted = standard.format(value);
  return formatted.endsWith(",00") ? formatted.slice(0, -3) : formatted;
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

/**
 * Read a number typed the Indonesian way ("18.250,50") or the English way ("18250.5").
 * Returns null when the text is not a valid number of 0 or more.
 */
export function parseDecimal(text: string): number | null {
  let normalized = text.trim().replace(/\s/g, "");
  if (normalized === "") return null;

  const lastComma = normalized.lastIndexOf(",");
  const lastDot = normalized.lastIndexOf(".");

  if (lastComma !== -1 && lastDot !== -1) {
    // Both are used: whichever comes last is the decimal separator.
    const thousands = lastComma > lastDot ? "." : ",";
    normalized = normalized.split(thousands).join("").replace(",", ".");
  } else if (lastComma !== -1) {
    // Only commas: a comma is the decimal separator, e.g. "0,5".
    normalized = normalized.replace(",", ".");
  } else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(normalized)) {
    // Only dots in groups of three: thousand separators, e.g. "18.250" or "1.000.000".
    normalized = normalized.split(".").join("");
  }

  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  return Number(normalized);
}

/** Shows a stored number in an input the Indonesian way, e.g. 1.164 -> "1,164". */
export function toDecimalInput(value: number): string {
  return String(value).replace(".", ",");
}