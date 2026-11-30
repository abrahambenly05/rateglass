import { useState } from "react";

import { convert, type RateMap } from "../../lib/convert";
import { formatNumber } from "../../lib/format";
import type { Currency } from "../../lib/types";
import { Select } from "../ui/Select";

const DEFAULT_TARGETS = ["USD", "EUR", "SGD", "JPY", "CNY"];

type MultiConvertProps = {
  amount: number | null;
  from: string;
  rateMap: RateMap;
  currencies: Currency[];
};

export function MultiConvert({ amount, from, rateMap, currencies }: MultiConvertProps) {
  const [targets, setTargets] = useState(DEFAULT_TARGETS);

  const names = new Map(currencies.map((currency) => [currency.code, currency.name]));
  const rows = targets.filter((code) => code !== from);
  const addable = currencies.filter(
    (currency) => currency.code !== from && !targets.includes(currency.code),
  );

  return (
    <section
      aria-labelledby="multi-heading"
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="multi-heading" className="text-xl font-bold">
            Convert to several currencies
          </h2>
          <p className="text-sm text-muted">
            {amount === null
              ? "Enter an amount above to see the results."
              : `${formatNumber(amount)} ${from} in the currencies you pick`}
          </p>
        </div>

        <label htmlFor="add-currency" className="sr-only">
          Add currency
        </label>
        <Select
          id="add-currency"
          value=""
          onChange={(event) => {
            const code = event.target.value;
            if (code) {
              setTargets((previous) => [...previous, code]);
            }
          }}
          className="h-11 rounded-xl border border-accent bg-surface pl-3 text-sm font-semibold text-primary-dark outline-none focus:border-primary"
        >
          <option value="">+ Add currency</option>
          {addable.map((currency) => (
            <option key={currency.code} value={currency.code}>
              {currency.code} · {currency.name}
            </option>
          ))}
        </Select>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-muted">Add a currency to compare.</p>
      ) : (
        <ul className="flex flex-col">
          {rows.map((code) => {
            const value = amount === null ? null : convert(amount, from, code, rateMap);
            const isMissing = amount !== null && value === null;

            return (
              <li
                key={code}
                className="flex items-center justify-between gap-3 border-t border-line py-3.5 first:border-t-0"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft text-xs font-bold text-primary-dark">
                    {code.slice(0, 2)}
                  </span>
                  <span className="min-w-0 truncate">
                    <strong>{code}</strong> <span className="text-muted">{names.get(code)}</span>
                  </span>
                </span>

                <span className="flex shrink-0 items-center gap-2">
                  <span className={isMissing ? "text-sm text-muted" : "text-lg font-bold"}>
                    {value !== null ? formatNumber(value) : isMissing ? "Not published" : "–"}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${code}`}
                    onClick={() =>
                      setTargets((previous) => previous.filter((target) => target !== code))
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-soft hover:text-ink"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
