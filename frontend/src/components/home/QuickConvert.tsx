import { useState } from "react";

import { formatDate, formatNumber } from "../../lib/format";
import type { LatestRate } from "../../lib/types";

type QuickConvertProps = {
  rates: LatestRate[];
};

export function QuickConvert({ rates }: QuickConvertProps) {
  const [amount, setAmount] = useState("100");
  const [code, setCode] = useState("USD");
  const [toIdr, setToIdr] = useState(true);

  const selected = rates.find((rate) => rate.base === code) ?? rates[0];
  const parsed = Number(amount);
  const isValid = amount.trim() !== "" && Number.isFinite(parsed) && parsed >= 0;
  const result = isValid ? (toIdr ? parsed * selected.rate : parsed / selected.rate) : null;

  const currencySelect = (
    <select
      aria-label="Foreign currency"
      value={selected.base}
      onChange={(event) => setCode(event.target.value)}
      className="h-12 rounded-xl border border-line bg-surface px-3 font-semibold outline-none focus:border-primary"
    >
      {rates.map((rate) => (
        <option key={rate.base} value={rate.base}>
          {rate.base}
        </option>
      ))}
    </select>
  );

  const idrLabel = (
    <span className="flex h-12 items-center rounded-xl border border-line bg-surface px-4 font-semibold">
      IDR
    </span>
  );

  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-surface p-6">
      <h2 className="text-lg font-semibold">Quick convert</h2>

      <div className="flex flex-col gap-2">
        <label htmlFor="qc-amount" className="text-sm font-medium text-muted">
          Amount
        </label>
        <div className="flex gap-2">
          <input
            id="qc-amount"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-background px-4 text-lg font-semibold outline-none focus:border-primary"
          />
          {toIdr ? currencySelect : idrLabel}
        </div>
        {!isValid && <p className="text-sm text-down">Enter an amount of 0 or more.</p>}
      </div>

      <button
        type="button"
        onClick={() => setToIdr((value) => !value)}
        aria-label="Swap conversion direction"
        className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-line text-primary hover:bg-soft"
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
          <path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3" />
        </svg>
      </button>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-muted">You get</span>
        <div className="flex gap-2">
          <output
            htmlFor="qc-amount"
            className="flex h-12 min-w-0 flex-1 items-center truncate rounded-xl bg-soft px-4 text-lg font-bold text-primary-dark"
          >
            {result === null ? "-" : formatNumber(result)}
          </output>
          {toIdr ? idrLabel : currencySelect}
        </div>
      </div>

      <p className="text-sm text-muted">
        1 {selected.base} = {formatNumber(selected.rate)} IDR · Bank Indonesia reference rate,{" "}
        {formatDate(selected.rate_date)}
      </p>
    </div>
  );
}