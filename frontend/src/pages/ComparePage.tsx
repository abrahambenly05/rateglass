import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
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

import { TOOLTIP_STYLE } from "../components/charts/tooltipStyle";
import { CurrencySelect } from "../components/converter/CurrencySelect";
import { ErrorState } from "../components/ui/ErrorState";
import { Skeleton } from "../components/ui/Skeleton";
import { useCurrencies } from "../hooks/useCurrencies";
import { useLatestRates, useRateHistory } from "../hooks/useRates";
import { HOME_CURRENCY } from "../lib/convert";
import { formatDate, formatNumber } from "../lib/format";
import type { LatestRate } from "../lib/types";

const DEFAULT_BASE = "USD";
const HISTORY_MONTHS = 3;

const ECB_COLOR = "var(--color-accent)";
const BI_COLOR = "var(--color-primary)";

// Always two decimals, so values line up in the cards and the table.
const twoDecimals = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatRate(value: number): string {
  return twoDecimals.format(value);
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

// "2026-08-12" -> "Aug 2026"
function formatMonth(date: string): string {
  const [year, month] = date.split("-");
  return `${MONTH_LABELS[Number(month) - 1]} ${year}`;
}

function monthsAgo(months: number): string {
  const date = new Date();
  date.setMonth(date.getMonth() - months);
  return date.toISOString().slice(0, 10);
}

function formatSignedPercent(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${twoDecimals.format(Math.abs(value))}%`;
}

// Difference of Bank Indonesia against the ECB, in percent.
function getDifferencePercent(ecbRate: number, biRate: number): number {
  return ((biRate - ecbRate) / ecbRate) * 100;
}

type ChartPoint = {
  date: string;
  ecb: number | null;
  bi: number | null;
};

type ProviderCardProps = {
  name: string;
  rate: LatestRate | undefined;
  quote: string;
};

function ProviderCard({ name, rate, quote }: ProviderCardProps) {
  return (
    <div className="flex flex-col gap-2 rounded-3xl border border-line bg-surface p-6">
      <span className="text-sm font-semibold text-muted">{name}</span>
      {rate ? (
        <>
          <span className="text-3xl font-bold tracking-tight">{formatRate(rate.rate)}</span>
          <span className="text-sm text-muted">
            {quote} · Published {formatDate(rate.rate_date)}
          </span>
        </>
      ) : (
        <span className="text-muted">Not published</span>
      )}
    </div>
  );
}

export function ComparePage() {
  const [params, setParams] = useSearchParams();
  const [start] = useState(() => monthsAgo(HISTORY_MONTHS));

  const currenciesQuery = useCurrencies();
  const ecbLatestQuery = useLatestRates("ECB");
  const biLatestQuery = useLatestRates("BI");

  const ecbByCode = useMemo(
    () => new Map((ecbLatestQuery.data?.rates ?? []).map((rate) => [rate.base, rate])),
    [ecbLatestQuery.data],
  );
  const biByCode = useMemo(
    () => new Map((biLatestQuery.data?.rates ?? []).map((rate) => [rate.base, rate])),
    [biLatestQuery.data],
  );

  // Only currencies that both providers publish can be compared.
  const sharedCurrencies = useMemo(
    () =>
      (currenciesQuery.data ?? []).filter(
        (currency) =>
          currency.code !== HOME_CURRENCY &&
          ecbByCode.has(currency.code) &&
          biByCode.has(currency.code),
      ),
    [currenciesQuery.data, ecbByCode, biByCode],
  );

  const requestedBase = (params.get("base") ?? DEFAULT_BASE).toUpperCase();
  const base = sharedCurrencies.some((currency) => currency.code === requestedBase)
    ? requestedBase
    : (sharedCurrencies[0]?.code ?? DEFAULT_BASE);

  const ecbHistoryQuery = useRateHistory({ base, start, provider: "ECB" });
  const biHistoryQuery = useRateHistory({ base, start, provider: "BI" });

  const chartData = useMemo<ChartPoint[]>(() => {
    const byDate = new Map<string, ChartPoint>();
    for (const point of ecbHistoryQuery.data?.points ?? []) {
      byDate.set(point.rate_date, { date: point.rate_date, ecb: point.rate, bi: null });
    }
    for (const point of biHistoryQuery.data?.points ?? []) {
      const existing = byDate.get(point.rate_date);
      if (existing) {
        existing.bi = point.rate;
      } else {
        byDate.set(point.rate_date, { date: point.rate_date, ecb: null, bi: point.rate });
      }
    }
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [ecbHistoryQuery.data, biHistoryQuery.data]);

  // One axis tick per month, on the first date that has data. The first month is
  // skipped: it only starts partway through and its label would sit on the Y axis.
  const monthTicks = useMemo(() => {
    const firstMonth = chartData[0]?.date.slice(0, 7);
    const seen = new Set<string>();
    return chartData
      .map((point) => point.date)
      .filter((date) => {
        const month = date.slice(0, 7);
        if (month === firstMonth || seen.has(month)) return false;
        seen.add(month);
        return true;
      });
  }, [chartData]);

  const ecbRate = ecbByCode.get(base);
  const biRate = biByCode.get(base);
  const difference = ecbRate && biRate ? biRate.rate - ecbRate.rate : null;
  const differencePercent =
    ecbRate && biRate ? getDifferencePercent(ecbRate.rate, biRate.rate) : null;

  function selectBase(code: string) {
    setParams({ base: code }, { replace: true });
  }

  const isLoading =
    currenciesQuery.isPending || ecbLatestQuery.isPending || biLatestQuery.isPending;
  const isError = currenciesQuery.isError || ecbLatestQuery.isError || biLatestQuery.isError;
  const isHistoryLoading = ecbHistoryQuery.isPending || biHistoryQuery.isPending;
  const isHistoryError = ecbHistoryQuery.isError || biHistoryQuery.isError;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-bold tracking-tight">Compare providers</h1>
          <p className="text-muted">
            See how the European Central Bank and Bank Indonesia reference rates differ for the same
            pair.
          </p>
        </div>
        {!isLoading && !isError && (
          <div className="w-full sm:max-w-xs">
            <CurrencySelect
              id="compare-base"
              label="Currency"
              value={base}
              currencies={sharedCurrencies}
              onChange={selectBase}
            />
          </div>
        )}
      </div>

      {isLoading && <Skeleton className="h-96 w-full rounded-3xl" />}

      {!isLoading && isError && (
        <ErrorState
          onRetry={() => {
            void currenciesQuery.refetch();
            void ecbLatestQuery.refetch();
            void biLatestQuery.refetch();
          }}
        />
      )}

      {!isLoading && !isError && (
        <>
          <section aria-label="Latest rates" className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <ProviderCard name="European Central Bank" rate={ecbRate} quote={HOME_CURRENCY} />
            <div className="flex flex-col gap-2 rounded-3xl bg-soft p-6">
              <span className="text-sm font-semibold text-primary-dark">Difference</span>
              {difference !== null && differencePercent !== null ? (
                <>
                  <span className="text-3xl font-bold tracking-tight">
                    {formatRate(Math.abs(difference))} {HOME_CURRENCY}
                  </span>
                  <span className="text-sm text-muted">
                    {difference === 0
                      ? "Both providers publish the same rate"
                      : `Bank Indonesia is ${twoDecimals.format(
                          Math.abs(differencePercent),
                        )}% ${difference > 0 ? "higher" : "lower"}`}
                  </span>
                </>
              ) : (
                <span className="text-muted">Not available</span>
              )}
            </div>
            <ProviderCard name="Bank Indonesia" rate={biRate} quote={HOME_CURRENCY} />
          </section>

          <section
            aria-labelledby="compare-chart-heading"
            className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-6"
          >
            <h2 id="compare-chart-heading" className="text-xl font-bold">
              Last {HISTORY_MONTHS} months
            </h2>

            {isHistoryLoading && <Skeleton className="h-72 w-full rounded-2xl" />}

            {!isHistoryLoading && isHistoryError && (
              <ErrorState
                onRetry={() => {
                  void ecbHistoryQuery.refetch();
                  void biHistoryQuery.refetch();
                }}
              />
            )}

            {!isHistoryLoading && !isHistoryError && (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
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
                      formatter={(value) => formatRate(Number(value))}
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
            )}
          </section>

          <section
            aria-labelledby="compare-table-heading"
            className="flex flex-col gap-2 rounded-3xl border border-line bg-surface p-6"
          >
            <h2 id="compare-table-heading" className="text-xl font-bold">
              All pairs both providers publish
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-140 border-collapse text-sm">
                <thead>
                  <tr className="text-xs text-muted">
                    <th scope="col" className="py-3 text-left font-semibold">
                      Pair
                    </th>
                    <th scope="col" className="py-3 text-right font-semibold">
                      ECB
                    </th>
                    <th scope="col" className="py-3 text-right font-semibold">
                      Bank Indonesia
                    </th>
                    <th scope="col" className="py-3 text-right font-semibold">
                      Difference
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sharedCurrencies.map((currency) => {
                    const ecb = ecbByCode.get(currency.code);
                    const bi = biByCode.get(currency.code);
                    if (!ecb || !bi) return null;
                    const isSelected = currency.code === base;

                    return (
                      <tr
                        key={currency.code}
                        className={`border-t border-line ${isSelected ? "bg-soft/60" : ""}`}
                      >
                        <td className="py-3">
                          <button
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => selectBase(currency.code)}
                            className="font-semibold text-primary-dark hover:underline"
                          >
                            {currency.code} / {HOME_CURRENCY}
                          </button>
                        </td>
                        <td className="py-3 text-right tabular-nums">{formatRate(ecb.rate)}</td>
                        <td className="py-3 text-right tabular-nums">{formatRate(bi.rate)}</td>
                        <td className="py-3 text-right font-semibold tabular-nums">
                          {formatSignedPercent(getDifferencePercent(ecb.rate, bi.rate))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <p className="text-sm text-muted">
            Providers publish at different times of day and from different markets, so small gaps
            are normal. Neither is the rate you get when you exchange money.
          </p>
        </>
      )}
    </div>
  );
}