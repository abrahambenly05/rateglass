import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import { CurrencySelect } from "../components/converter/CurrencySelect";
import { MultiConvert } from "../components/converter/MultiConvert";
import { RangeCards } from "../components/converter/RangeCards";
import { ErrorState } from "../components/ui/ErrorState";
import { Skeleton } from "../components/ui/Skeleton";
import { useCurrencies } from "../hooks/useCurrencies";
import { useLatestRates } from "../hooks/useRates";
import { buildRateMap, convert, HOME_CURRENCY } from "../lib/convert";
import { formatDate, formatNumber } from "../lib/format";

const PROVIDERS = [
  { code: "BI", name: "Bank Indonesia" },
  { code: "ECB", name: "ECB" },
];

export function ConverterPage() {
  const [params, setParams] = useSearchParams();
  const provider = params.get("provider") === "ECB" ? "ECB" : "BI";

  const currenciesQuery = useCurrencies();
  const ratesQuery = useLatestRates(provider);

  const currencies = currenciesQuery.data ?? [];
  const codes = currencies.map((currency) => currency.code);
  const pickCode = (value: string | null, fallback: string) => {
    const code = (value ?? "").toUpperCase();
    return codes.includes(code) ? code : fallback;
  };

  const from = pickCode(params.get("from"), "USD");
  const to = pickCode(params.get("to"), HOME_CURRENCY);
  const amountText = params.get("amount") ?? "1000";

  const rateMap = useMemo(() => buildRateMap(ratesQuery.data?.rates ?? []), [ratesQuery.data]);

  function updateParams(changes: Record<string, string>) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        Object.entries(changes).forEach(([key, value]) => next.set(key, value));
        return next;
      },
      { replace: true },
    );
  }

  const amount = Number(amountText);
  const isValid = amountText.trim() !== "" && Number.isFinite(amount) && amount >= 0;
  const result = isValid ? convert(amount, from, to, rateMap) : null;
  const unitRate = convert(1, from, to, rateMap);
  const missing = [from, to].filter((code) => rateMap[code] === undefined);

  const foreign = from !== HOME_CURRENCY ? from : to !== HOME_CURRENCY ? to : null;
  const rateDate = ratesQuery.data?.rates.find((rate) => rate.base === foreign)?.rate_date;
  const providerName = PROVIDERS.find((item) => item.code === provider)?.name;

  const isLoading = currenciesQuery.isPending || ratesQuery.isPending;
  const isError = currenciesQuery.isError || ratesQuery.isError;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-4xl font-bold tracking-tight">Currency converter</h1>
        <p className="text-lg text-muted">
          Convert using the latest daily reference rate. Results update as you type.
        </p>
      </div>

      {isLoading && <Skeleton className="h-80 w-full rounded-3xl" />}

      {!isLoading && isError && (
        <ErrorState
          onRetry={() => {
            void currenciesQuery.refetch();
            void ratesQuery.refetch();
          }}
        />
      )}

      {!isLoading && !isError && (
        <>
          <section
            aria-label="Converter"
            className="flex flex-col gap-6 rounded-3xl border border-line bg-surface p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-end gap-4">
              <CurrencySelect
                id="cv-from"
                label="From"
                value={from}
                currencies={currencies}
                onChange={(code) => updateParams({ from: code })}
              />
              <button
                type="button"
                aria-label="Swap currencies"
                onClick={() => updateParams({ from: to, to: from })}
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-line bg-background text-primary hover:bg-soft"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 7h13l-3-3M20 17H7l3 3" />
                </svg>
              </button>
              <CurrencySelect
                id="cv-to"
                label="To"
                value={to}
                currencies={currencies}
                onChange={(code) => updateParams({ to: code })}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="cv-amount" className="text-sm font-semibold text-muted">
                  Amount
                </label>
                <input
                  id="cv-amount"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={amountText}
                  onChange={(event) => updateParams({ amount: event.target.value })}
                  className="h-16 min-w-0 rounded-xl border border-line bg-background px-5 text-2xl font-bold outline-none focus:border-primary"
                />
                {!isValid && <p className="text-sm text-down">Enter an amount of 0 or more.</p>}
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-semibold text-muted">Converted amount</span>
                <output
                  htmlFor="cv-amount cv-from cv-to"
                  className="flex h-16 min-w-0 items-center truncate rounded-xl bg-primary px-5 text-2xl font-bold text-white"
                >
                  {result === null ? "–" : `${formatNumber(result)} ${to}`}
                </output>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
              <div className="flex flex-col gap-1">
                {unitRate !== null ? (
                  <>
                    <span className="text-xl font-bold">
                      1 {from} = <span className="text-primary">{formatNumber(unitRate)}</span>{" "}
                      {to}
                    </span>
                    <span className="text-sm text-muted">
                      {providerName} reference rate
                      {rateDate ? ` · published ${formatDate(rateDate)}` : ""}
                    </span>
                  </>
                ) : (
                  <span className="text-sm text-down">
                    {missing.join(" and ")} isn't published by {providerName}. Try the other
                    source.
                  </span>
                )}
              </div>

              <div
                role="group"
                aria-label="Rate source"
                className="flex gap-1 rounded-xl bg-soft p-1"
              >
                {PROVIDERS.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    aria-pressed={item.code === provider}
                    onClick={() => updateParams({ provider: item.code })}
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
          </section>

          {foreign && rateMap[foreign] !== undefined && (
            <RangeCards base={foreign} provider={provider} />
          )}

          <MultiConvert
            amount={isValid ? amount : null}
            from={from}
            rateMap={rateMap}
            currencies={currencies}
          />

          <p className="text-center text-sm text-muted">
            Reference rates are for information only and differ from the rates banks and money
            changers offer.
          </p>
        </>
      )}
    </div>
  );
}