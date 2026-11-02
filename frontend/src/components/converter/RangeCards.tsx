import { useRateHistory } from "../../hooks/useRates";
import { daysAgo, formatDate, formatNumber } from "../../lib/format";
import { Skeleton } from "../ui/Skeleton";

type RangeCardsProps = {
  base: string;
  provider: string;
};

export function RangeCards({ base, provider }: RangeCardsProps) {
  const { data, isPending, isError } = useRateHistory({
    base,
    provider,
    start: daysAgo(365),
  });

  if (isPending) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
    );
  }

  if (isError || !data) {
    return null;
  }

  const highest = data.points.reduce((best, point) => (point.rate > best.rate ? point : best));
  const lowest = data.points.reduce((best, point) => (point.rate < best.rate ? point : best));

  const cards = [
    {
      label: `Highest ${data.base}/IDR in 12 months`,
      point: highest,
      tone: "text-up",
      badge: "bg-green-100 text-green-700",
      icon: "M12 19V5M5 12l7-7 7 7",
    },
    {
      label: `Lowest ${data.base}/IDR in 12 months`,
      point: lowest,
      tone: "text-down",
      badge: "bg-red-100 text-red-700",
      icon: "M12 5v14M5 12l7 7 7-7",
    },
  ];

  return (
    <section aria-label="12-month range" className="grid gap-4 sm:grid-cols-2">
      {cards.map((card) => (
        <div
          key={card.label}
          className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5"
        >
          <div className="flex flex-col gap-1">
            <span className="text-sm text-muted">{card.label}</span>
            <span className={`text-2xl font-bold ${card.tone}`}>
              {formatNumber(card.point.rate)}
            </span>
            <span className="text-xs text-muted">{formatDate(card.point.rate_date)}</span>
          </div>
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${card.badge}`}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={card.icon} />
            </svg>
          </span>
        </div>
      ))}
    </section>
  );
}