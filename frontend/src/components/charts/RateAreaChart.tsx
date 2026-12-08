import { useId, useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { getMonthTicks } from "../../lib/chartTicks";
import { formatDate, formatNumber } from "../../lib/format";
import type { HistoryPoint } from "../../lib/types";
import { TOOLTIP_STYLE } from "./tooltipStyle";

const DAY_MS = 86_400_000;
const LONG_RANGE_DAYS = 180;

export type RateAreaChartProps = {
  points: HistoryPoint[];
  label: string;
  heightClass?: string;
};

export function RateAreaChart({ points, label, heightClass = "h-64" }: RateAreaChartProps) {
  const gradientId = `rate-fill-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  const first = points[0]?.rate_date;
  const last = points.at(-1)?.rate_date;
  const spanDays = first && last ? (Date.parse(last) - Date.parse(first)) / DAY_MS : 0;
  const isLongRange = spanDays > LONG_RANGE_DAYS;
  const tickFormat: Intl.DateTimeFormatOptions = isLongRange
    ? { month: "short", year: "2-digit" }
    : { day: "numeric", month: "short" };

  // Long ranges are labelled by month, so give each month exactly one tick.
  // Short ranges keep the ticks Recharts picks.
  const ticks = useMemo(
    () => (isLongRange ? getMonthTicks(points.map((point) => point.rate_date)) : undefined),
    [isLongRange, points],
  );

  return (
    <div className={`${heightClass} w-full`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" style={{ stopColor: "var(--color-primary)" }} stopOpacity={0.25} />
              <stop offset="100%" style={{ stopColor: "var(--color-primary)" }} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--color-line)" vertical={false} />
          <XAxis
            dataKey="rate_date"
            ticks={ticks}
            tickFormatter={(value: string) => formatDate(value, tickFormat)}
            tick={{ fill: "var(--color-muted)", fontSize: 12 }}
            tickMargin={8}
            axisLine={false}
            tickLine={false}
            minTickGap={24}
          />
          <YAxis
            domain={["auto", "auto"]}
            padding={{ top: 16, bottom: 8 }}
            tickFormatter={(value: number) => formatNumber(value)}
            tick={{ fill: "var(--color-muted)", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={72}
          />
          <Tooltip
            formatter={(value) => [formatNumber(Number(value)), label]}
            labelFormatter={(value) => formatDate(String(value))}
            {...TOOLTIP_STYLE}
          />
          <Area
            type="monotone"
            dataKey="rate"
            stroke="var(--color-primary)"
            strokeWidth={2.5}
            fill={`url(#${gradientId})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
