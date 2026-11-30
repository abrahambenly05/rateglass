import { Link } from "react-router-dom";

import { formatNumber } from "../../lib/format";
import type { LatestRate } from "../../lib/types";
import { ChangeBadge } from "../ui/ChangeBadge";

type RateCardProps = {
  rate: LatestRate;
};

export function RateCard({ rate }: RateCardProps) {
  return (
    <Link
      to={`/rates/${rate.base.toLowerCase()}`}
      className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-5 transition hover:border-primary"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">
          {rate.base} / {rate.quote}
        </span>
        <ChangeBadge value={rate.change_percent} />
      </div>
      <span className="text-2xl font-bold">{formatNumber(rate.rate)}</span>
      <span className="text-xs text-muted">
        Previous: {rate.previous_rate === null ? "-" : formatNumber(rate.previous_rate)}
      </span>
    </Link>
  );
}
