import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import { LazyRateAreaChart } from "../components/charts/LazyRateAreaChart";
import { FavoriteButton } from "../components/favorites/FavoriteButton";
import { RecentRatesTable } from "../components/rates/RecentRatesTable";
import { ChangeBadge } from "../components/ui/ChangeBadge";
import { ErrorState } from "../components/ui/ErrorState";
import { Skeleton } from "../components/ui/Skeleton";
import { useCurrencies } from "../hooks/useCurrencies";
import { useRateProvider } from "../hooks/useRateProvider";
import { useLatestRates, useRateHistory } from "../hooks/useRates";
import { HOME_CURRENCY } from "../lib/convert";
import { downloadCsv, historyCsvFilename, historyToCsv } from "../lib/csv";
import { daysAgo, formatDate, formatNumber, formatPercent } from "../lib/format";
import { DEFAULT_RANGE_DAYS } from "./rateDetailLoader";

const PROVIDERS = [
  { code: "BI", name: "Bank Indonesia" },
  { code: "ECB", name: "ECB" },
];

type Range = {
  label: string;
  days: number | null;
};

const RANGES: Range[] = [
  { label: "1W", days: 7 },
  { label: "1M", days: DEFAULT_RANGE_DAYS },
  { label: "3M", days: 90 },
  { label: "6M", days: 180 },
  { label: "1Y", days: 365 },
  { label: "All", days: null },
];

const EARLIEST_DATE = "2000-01-01";

export function RateDetailPage() {
  const { base = "USD" } = useParams();
  const code = base.toUpperCase();

  const [, setParams] = useSearchParams();
  const { provider, isReady } = useRateProvider();
  const [range, setRange] = useState(RANGES[1]);

  const currenciesQuery = useCurrencies();
  const latestQuery = useLatestRates(provider, { enabled: isReady });
  const historyQuery = useRateHistory(
    {
      base: code,
      provider,
      start: range.days === null ? EARLIEST_DATE : daysAgo(range.days),
    },
    { enabled: isReady },
  );

  const currency = currenciesQuery.data?.find((item) => item.code === code);
  const latest = latestQuery.data?.rates.find((rate) => rate.base === code);
  const providerName = PROVIDERS.find((item) => item.code === provider)?.name;
  const stats = historyQuery.data?.stats;

  // While a new range loads, the previous range's data is still shown; don't export it.
  const canExport = !historyQuery.isPlaceholderData && (historyQuery.data?.points.length ?? 0) > 0;

  function exportHistory() {
    const history = historyQuery.data;
    if (!history) return;
    downloadCsv(historyCsvFilename(history), historyToCsv(history));
  }

  if (currenciesQuery.isPending || latestQuery.isPending) {
    return <Skeleton className="h-96 w-full rounded-3xl" />;
  }

  if (currenciesQuery.isError || latestQuery.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void currenciesQuery.refetch();
          void latestQuery.refetch();
        }}
      />
    );
  }

  if (!currency || code === HOME_CURRENCY) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center gap-4 py-12 text-center">
        <h1 className="text-3xl font-bold">No rate page for {code}</h1>
        <p className="text-lg text-muted">
          Pick a currency from the list to see its rate against the Indonesian Rupiah.
        </p>
        <Link
          to="/currencies"
          className="rounded-xl bg-primary px-5 py-3.5 font-semibold text-white hover:bg-primary-dark"
        >
          See all currencies
        </Link>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link to="/currencies" className="hover:text-primary-dark">
          Currencies
        </Link>{" "}
        / {code} to IDR
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex" aria-hidden="true">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-background bg-primary text-sm font-bold text-white">
              {code.slice(0, 2)}
            </span>
            <span className="-ml-2 flex h-12 w-12 items-center justify-center rounded-full border-4 border-background bg-soft text-sm font-bold text-primary-dark">
              ID
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-bold">{code} to IDR</h1>
            <p className="text-sm text-muted">
              {currency.name} to Indonesian Rupiah
              {latest ? ` · last updated ${formatDate(latest.rate_date)}` : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div role="group" aria-label="Rate source" className="flex gap-1 rounded-xl bg-soft p-1">
            {PROVIDERS.map((item) => (
              <button
                key={item.code}
                type="button"
                aria-pressed={item.code === provider}
                onClick={() => setParams({ provider: item.code }, { replace: true })}
                className={`h-10 rounded-lg px-4 text-sm font-semibold transition-colors ${
                  item.code === provider
                    ? "bg-surface text-primary-dark"
                    : "text-muted hover:text-ink"
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>
          <FavoriteButton base={code} />
          <Link
            to={`/converter?from=${code}&to=${HOME_CURRENCY}&provider=${provider}`}
            className="rounded-xl bg-primary px-4 py-2.5 font-semibold text-white hover:bg-primary-dark"
          >
            Convert {code}
          </Link>
        </div>
      </div>

      {!latest ? (
        <p className="rounded-2xl border border-line bg-surface p-6 text-down">
          {code} isn't published by {providerName}. Try the other source.
        </p>
      ) : (
        <>
          <section
            aria-label="Rate chart"
            className="flex flex-col gap-5 rounded-3xl border border-line bg-surface p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-sm text-muted">1 {code} equals</span>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-4xl font-bold tracking-tight">
                    {formatNumber(latest.rate)} <span className="text-xl text-muted">IDR</span>
                  </span>
                  <ChangeBadge value={latest.change_percent} />
                  {latest.change !== null && (
                    <span className="text-sm text-muted">
                      {latest.change > 0 ? "+" : ""}
                      {formatNumber(latest.change)} since the previous rate
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label="Time range"
                  className="flex flex-wrap gap-1 rounded-xl bg-soft p-1"
                >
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
                <button
                  type="button"
                  disabled={!canExport}
                  onClick={exportHistory}
                  aria-label={`Export CSV of ${code}/IDR ${range.label} history`}
                  className="h-11 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-primary-dark transition-colors hover:bg-soft disabled:opacity-50"
                >
                  Export CSV
                </button>
              </div>
            </div>

            {historyQuery.isPending && <Skeleton className="h-80 w-full" />}
            {historyQuery.isError && <ErrorState onRetry={() => void historyQuery.refetch()} />}

            {historyQuery.data && stats && (
              <>
                <LazyRateAreaChart
                  points={historyQuery.data.points}
                  label={`${code}/IDR`}
                  heightClass="h-80"
                />

                <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: "High", value: formatNumber(stats.high), tone: "text-up" },
                    { label: "Low", value: formatNumber(stats.low), tone: "text-down" },
                    { label: "Average", value: formatNumber(stats.average), tone: "" },
                    {
                      label: `Change (${range.label})`,
                      value:
                        stats.change_percent === null ? "–" : formatPercent(stats.change_percent),
                      tone: stats.change > 0 ? "text-up" : stats.change < 0 ? "text-down" : "",
                    },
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

          <RecentRatesTable base={code} provider={provider} />
        </>
      )}

      <p className="text-sm text-muted">
        Weekends and holidays show the last published rate. Source: {providerName} via Frankfurter.
      </p>
    </div>
  );
}
