import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

import { useRateHistory } from "../../hooks/useRates";
import { daysAgo, formatDate, formatNumber } from "../../lib/format";
import { ChangeBadge } from "../ui/ChangeBadge";
import { ErrorState } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";

const RANGES = [
  { label: "1W", days: 7 },
  { label: "1M", days: 30 },
  { label: "3M", days: 90 },
  { label: "1Y", days: 365 },
]

type TrendChartProps = {
  base?: string;
};

export function TrendChart({ base = "USD" }: TrendChartProps) {
  const [range, setRange] = useState(RANGES[1]);
  const { data, isPending, isError, refetch } = useRateHistory({
    base,
    start: daysAgo(range.days),
  });

  const latest = data?.points.at(-1);
  
  return (
    <section
      aria-labelledby="trend-heading"
      className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="trend-heading" className="text-sm font-semibold text-muted">
            {base} / IDR · last {range.label}
          </h2>
          {latest && data && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-3xl font-bold">Rp{formatNumber(latest.rate)}</span>
              <ChangeBadge value={data.stats.change_percent} />
            </div>
          )}
        </div>

        <div role="group" aria-label="Time Range" className="flex gap-1 rounded-xl bg-soft p-1">
          {RANGES.map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={option.label === range.label}
              onClick={() => setRange(option)}
              className={`h-9 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                option.label === range.label
                  ? "bg-primary text-white"
                  : "text-muted hover:text-ink"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {isPending && <Skeleton className="h-64 w-full" />}
      {isError && <ErrorState onRetry={() => void refetch()} />}

      {data && (
        <>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.points} margin={{ top: 8, right: 8, bottom: 0, left: 8}}>
                <defs>
                  <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#eeeaf9" vertical={false} />
                <XAxis
                  dataKey="rate_date"
                  tickFormatter={(value: string) => 
                    formatDate(value, { day: "numeric", month: "short" })
                  }
                  tick={{ fill: "#5b5785", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  domain={["auto", "auto"]}
                  tickFormatter={(value: number) => formatNumber(value)}
                  tick={{ fill: "#5b5785", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={72}
                />
                <Tooltip
                  formatter={(value) => [formatNumber(Number(value)), `${base}/IDR`]}
                  labelFormatter={(label) => formatDate(String(label))}
                  contentStyle={{ borderRadius: 12, borderColor: "#e7e2f7" }}
                />
                <Area
                  type="monotone"
                  dataKey="rate"
                  stroke="#7c3aed"
                  strokeWidth={2.5}
                  fill="url(#trendFill)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "High", value: formatNumber(data.stats.high), tone: "text-up" },
              { label: "Low", value: formatNumber(data.stats.low), tone: "text-down" },
              { label: "Average", value: formatNumber(data.stats.average), tone: "" },
              { label: "Data points", value: formatNumber(data.points.length), tone: "" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl bg-background px-4 py-3">
                <dt className="text-xs text-muted">{stat.label}</dt>
                <dd className={`text-lg font-bold ${stat.tone}`}>{stat.value}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}