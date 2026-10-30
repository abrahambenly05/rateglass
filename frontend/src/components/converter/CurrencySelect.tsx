import type { Currency } from "../../lib/types";

type CurrencySelectProps = {
  id: string;
  label: string;
  value: string;
  currencies: Currency[];
  onChange: (code: string) => void;
};

export function CurrencySelect({ id, label, value, currencies, onChange }: CurrencySelectProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-muted">
          {label}
        </label>
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-14 rounded-xl border border-line bg-surface px-4 font-semibold outline-none focus:border-primary"
        >
          {currencies.map((currency) => (
            <option key={currency.code} value={currency.code}>
              {currency.code} · {currency.name}
            </option>
          ))}
        </select>
    </div>
  )
}