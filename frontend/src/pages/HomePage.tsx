import { Link } from "react-router-dom";

import { QuickConvert } from "../components/home/QuickConvert";
import { RateCard } from "../components/home/RateCard";
import { TrendChart } from "../components/home/TrendChart";
import { ErrorState } from "../components/ui/ErrorState";
import { Skeleton } from "../components/ui/Skeleton";
import { useLatestRates } from "../hooks/useRates";
import { formatDate } from "../lib/format";
import type { LatestRate } from "../lib/types";

const FEATURED = ["USD", "SGD", "EUR", "JPY", "CNY"];

export function HomePage() {
  const { data, isPending, isError, refetch } = useLatestRates();
  const rates = data?.rates ?? [];

  const featured = FEATURED.map((code) => rates.find((rate) => rate.base === code)).filter(
    (rate): rate is LatestRate => rate !== undefined,
  );
  const latestDate = rates.find((rate) => rate.base === "USD")?.rate_date;

  return (
    <div className="flex flex-col gap-12">
      <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <span className="self-start rounded-full bg-soft px-3 py-1.5 text-sm font-semibold text-primary-dark">
            {latestDate ? `Reference rates · ${formatDate(latestDate)}` : "Reference rates"}
          </span>
          <h1 className="text-5xl leading-tight font-bold tracking-tight">
            Exchange rates, <span className="text-primary">crystal clear.</span>
          </h1>
          <p className="max-w-lg text-lg leading-relaxed text-muted">
            Track daily reference rates from the European Central Bank and Bank Indonesia, convert
            between currencies, and explore how rates have moved over time.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/converter"
              className="rounded-xl bg-primary px-5 py-3.5 font-semibold text-white hover:bg-primary-dark"
            >
              Open converter
            </Link>
            <Link
              to="/rates/usd"
              className="rounded-xl border border-accent bg-surface px-5 py-3.5 font-semibold text-primary-dark hover:bg-soft"
            >
              View USD/IDR chart
            </Link>
          </div>
        </div>

        {isPending && <Skeleton className="h-96 w-full rounded-2xl" />}
        {isError && <ErrorState onRetry={() => void refetch()} />}
        {rates.length > 0 && <QuickConvert rates={rates} />}
      </section>

      <section aria-labelledby="major-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="major-heading" className="text-2xl font-bold">
            Major currencies to IDR
          </h2>
          <Link to="/currencies" className="font-semibold text-primary hover:text-primary-dark">
            See all currencies
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {isPending &&
            FEATURED.map((code) => <Skeleton key={code} className="h-32 rounded-2xl" />)}
          {featured.map((rate) => (
            <RateCard key={rate.base} rate={rate} />
          ))}
        </div>
      </section>

      <TrendChart base="USD" />
    </div>
  );
}
