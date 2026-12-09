import { lazy, Suspense } from "react";

import { useNearViewport } from "../../hooks/useNearViewport";
import { Skeleton } from "../ui/Skeleton";
import type { CompareLineChartProps } from "./CompareLineChart";

// Loaded with a dynamic import for the same reason as LazyRateAreaChart: the chart library
// stays out of the code the Compare page needs for its first paint.
const CompareLineChart = lazy(() =>
  import("./CompareLineChart").then((module) => ({ default: module.CompareLineChart })),
);

/** Shows a same-height placeholder until the chart comes near the screen, then loads the chart. */
export function LazyCompareLineChart(props: CompareLineChartProps) {
  const [ref, isNear] = useNearViewport<HTMLDivElement>();
  const placeholder = <Skeleton className="h-72 w-full rounded-2xl" />;

  return (
    <div ref={ref}>
      {isNear ? (
        <Suspense fallback={placeholder}>
          <CompareLineChart {...props} />
        </Suspense>
      ) : (
        placeholder
      )}
    </div>
  );
}
