import { useRateHistory } from "../../hooks/useRates";
import { daysAgo, formatDate, formatNumber, formatPercent } from "../../lib/format";
import { ErrorState } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";

const MAX_ROWS = 10;

type RecentRatesTableProps = {
  base: string;
  provider: string;
};

function changeTone(change: number | null): string {
  if (change === null || change === 0) return "text-muted";
  return change > 0 ? "text-up" : "text-down";
}

export function RecentRatesTable({ base, provider }: RecentRatesTableProps) {
  const { data, isPending, isError, refetch } = useRateHistory({
    base,
    provider,
    start: daysAgo(30),
  });

  const points = data?.points ?? [];
  const rows = points
    .map((point, index) => {
      const previous = points[index - 1];
      const change = previous ? ((point.rate - previous.rate) / previous.rate) * 100 : null;
      return { ...point, change };
    })
    .reverse()
    .slice(0, MAX_ROWS);
  
  return (
    <section
      aria-labelledby="recent-heading"
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-6"
    >
      <h2 id="recent-heading" className="text-lg font-bold">
        Recent daily rates
      </h2>

      {isPending && <Skeleton className="h-64 w-full" />}
      {isError && <ErrorState onRetry={() => void refetch()} />}
      
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-105 border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th scope="col" className="py-2.5 font-semibold">
                  Date
                </th>
                <th scope="col" className="py-2.5 text-right font-semibold">
                  Rate (IDR)
                </th>
                <th scope="col" className="py-2.5 text-right font-semibold">
                  Daily change
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.rate_date} className="border-t border-line">
                  <td className="py-3">{formatDate(row.rate_date)}</td>
                  <td className="py-3 text-right font-semibold">{formatNumber(row.rate)}</td>
                  <td className={`py-3 text-right font-semibold ${changeTone(row.change)}`}>
                    {row.change === null ? "–" : formatPercent(row.change)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}