import { useMemo } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { getMonthTicks } from "../../lib/chartTicks";
import { formatDate, formatNumber } from "../../lib/format";
import { TOOLTIP_STYLE } from "./tooltipStyle";

const ECB_COLOR = "var(--color-accent)";
const BI_COLOR = "var(--color-primary)";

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

// "2026-08-12" -> "Aug 2026"
function formatMonth(date: string): string {
  const [year, month] = date.split("-");
  return `${MONTH_LABELS[Number(month) - 1]} ${year}`;
}

export type CompareChartPoint = {
  date: string;
  ecb: number | null;
  bi: number | null;
};

export type CompareLineChartProps = {
  data: CompareChartPoint[];
  /** Formats a rate in the tooltip. */
  formatValue: (value: number) => string;
};

/** ECB and Bank Indonesia rates for one currency, as two lines on one chart. */
export function CompareLineChart({ data, formatValue }: CompareLineChartProps) {
  // One axis tick per month, on the first date that has data. The first month is
  // skipped: it only starts partway through and its label would sit on the Y axis.
  const monthTicks = useMemo(() => getMonthTicks(data.map((point) => point.date)), [data]);

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--color-line)" vertical={false} />
          <XAxis
            dataKey="date"
            ticks={monthTicks}
            tickFormatter={formatMonth}
            tickMargin={8}
            tick={{ fill: "var(--color-muted)", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={["auto", "auto"]}
            padding={{ top: 16, bottom: 8 }}
            tickFormatter={(value: number) => formatNumber(value)}
            width={80}
            tick={{ fill: "var(--color-muted)", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value) => formatValue(Number(value))}
            labelFormatter={(label) => formatDate(String(label))}
            {...TOOLTIP_STYLE}
          />
          <Legend />
          <Line
            type="monotone"
            dataKey="ecb"
            name="ECB"
            stroke={ECB_COLOR}
            strokeWidth={2}
            dot={false}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="bi"
            name="Bank Indonesia"
            stroke={BI_COLOR}
            strokeWidth={2}
            dot={false}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
