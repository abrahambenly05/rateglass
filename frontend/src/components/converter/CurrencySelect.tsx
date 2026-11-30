import type { Currency } from "../../lib/types";
import { Select } from "../ui/Select";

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
      <Select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-14 rounded-xl border border-line bg-surface pl-4 font-semibold outline-none focus:border-primary"
      >
        {currencies.map((currency) => (
          <option key={currency.code} value={currency.code}>
            {currency.code} · {currency.name}
          </option>
        ))}
      </Select>
    </div>
  );
}
