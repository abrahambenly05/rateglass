import { formatPercent } from "../../lib/format";

type ChangeBadgeProps = {
    value: number | null;
};

export function ChangeBadge({ value }: ChangeBadgeProps) {
  if (value === null || value === 0) {
    return (
      <span className="rounded-full bg-soft px-2 py-0.5 text-xs font-semibold text-muted">
        {value === 0 ? "0,00%" : "-"}
      </span>
    );
  }

  const isUp = value > 0;
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
        isUp ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
      }`}
    >
      {formatPercent(value)}
    </span>
  );
}