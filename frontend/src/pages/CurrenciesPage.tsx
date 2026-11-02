import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { ChangeBadge } from "../components/ui/ChangeBadge";
import { ErrorState } from "../components/ui/ErrorState";
import { Skeleton } from "../components/ui/Skeleton";
import { useCurrencies } from "../hooks/useCurrencies";
import { useLatestRates } from "../hooks/useRates";
import { HOME_CURRENCY } from "../lib/convert";
import { formatDate, formatNumber } from "../lib/format";
import { CURRENCY_REGIONS, REGIONS, type Region } from "../lib/regions";
import type { Currency, LatestRate } from "../lib/types";

const PROVIDERS = [
  { code: "BI", name: "Bank Indonesia" },
  { code: "ECB", name: "ECB" },
];

type SortKey = "code" | "rate" | "change";

type SortState = {
  key: SortKey;
  direction: "asc" | "desc";
};

type Row = Currency & {
  latest: LatestRate | null;
}

function sortValue(row: Row, key: SortKey): number | null {
  if (!row.latest) return null;
  return key === "rate" ? row.latest.rate : row.latest.change_percent;
}

type SortHeaderProps = {
  label: string;
  sortKey: SortKey;
  sort: SortState;
  onSort: (key: SortKey) => void;
  align?: "left" | "right";
};

function sortHeader({ label, sortKey, sort, onSort, align = "left" }: SortHeaderProps) {
  const isActive = sort.key === sortKey;
  const ariaSort = isActive ? (sort.direction === "asc" ? "ascending" : "descending") : "none";
  const arrow = isActive ? (sort.direction === "asc" ? "↑" : "↓") : "↕";

  return (
    <th
      scope="col"
      aria-sort={ariaSort}
      className={`py-3 font-semibold ${align === "right" ? "text-right" : "text-left"}`} 
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center gap-1 hover:text-ink ${isActive ? "text-ink" : ""}`}
      >
        {label}
        <span aria-hidden="true">{arrow}</span>
      </button>
    </th>
  );
}

export function CurrenciesPage() {
  const [params, setParams] = useSearchParams();
  const provider = params.get("provider") === "ECB" ? "ECB" : "BI";
  const providerName = PROVIDERS.find((item) => item.code === provider)

  const [search, setSearch] = useState("");
  const [region, setRegion] = useState<Region | "All">("All");
  const [sort, setSort] = useState<SortState>({ key: "code", direction: "asc" });
  
  const currenciesQuery = useCurrencies();
  const ratesQuery = useLatestRates(provider);

  const allRows = useMemo<Row[]>(() => {
    const rateByCode = new Map((ratesQuery.data?.rates ?? []).map((rate) => [rate.base, rate]));
    return (currenciesQuery.data ?? [])
      .filter((currency) => currency.code !== HOME_CURRENCY)
      .map((currency) => ({ ...currency, latest: rateByCode.get(currency.code) ?? null }));
  }, [currenciesQuery.data, ratesQuery.data]);
  
  const rown = useMemo(() => {
    const term = search.trim().toLowerCase();
    const factor = sort.direction === "asc" ? 1 : -1;

    return allRows
      .filter((row) => region === "All" || CURRENCY_REGIONS[row.code] === region)
      .filter(
        (row) => 
          term === "" ||
          row.code.toLowerCase().includes(term) ||
          row.name.toLowerCase().includes(term),
      )
      .sort((a, b) => {
        if (sort.key === "code") {
          return a.code.localeCompare(b.code) * factor;
        }
        const aValue = sortValue(a, sort.key);
        const bValue = sortValue(b, sort.key);
        // Currencies without a rate always go to the bottom.
        if (aValue === null && bValue === null) return a.code.localeCompare(b.code);
        if (aValue === null) return 1;
        if (bValue === null) return -1;
        return (aValue - bValue) * factor;
      });
  }, [allRows, region, search, sort]);

  const publishedCount = allRows.filter((row) => row.latest !== null).length;
  const latestDate = (ratesQuery.data?.rates ?? []).reduce<string | null>(
    (max, rate) => (max === null || rate.rate_date > max ? rate.rate_date : max),
    null,
  );

  function handleSort(key: sortKey) {
    setSort((previous) =>
      previous.key === key
        ? { key, direction: previous.direction === "asc" ? "desc" : "asc" }
        : { key, direction: key === code ? "asc" : "desc" },
      );
  }

  const isLoading = currenciesQuery.isPending || ratesQuery.isPending;
  const isError = currenciesQuery.isError || ratesQuery.isError;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold tracking-tight">Currencies</h1>
          <p className="text-muted">
            {isLoading
              ? "Loading reference rates..."
              : `${publishedCount} currencies against the Indonesian Rupiah · ${providerName} references${
                latestDate ? `, ${formatDate(latestDate)}` : ""
              }`}
          </p>
        </div>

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
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <label htmlFor="currency-search" className="sr-only">
            Search currencies
          </label>
          <svg
            viewBox="0 0 24 24"
            className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-primary"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input
            id="currency-search"
            type="search"
            placeholder="Search by name or code"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-12 w-full rounded-xl border border-line bg-surface pr-4 pl-11 outline-none focus:border-primary" 
          />
        </div>

        <div role="group" aria-label="Region" className="flex flex-wrap gap-2">
          {(["All", ...REGIONS] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === region}
              onClick={() => setRegion(option)}
              className={`h-10 rounded-full px-4 text-sm font-semibold transition-colors ${
                option === region
                  ? "bg-primary text-white"
                  : "border border-line bg-surface text-muted hover:text-ink"
              }`} 
            >
              {option}
            </button>
          ))}
        </div>
    </div>

    {isLoading && <Skeleton className="h-96 w-full rounded-2xl" />}

    {!isLoading && isError && (
      <ErrorState
        onRetry={() => {
          void currenciesQuery.refetch();
          void ratesQuery.refetch();
        }} 
      /> 
    )}

    
  );
}
