import { lazy, Suspense } from "react";

import { useNearViewport } from "../../hooks/useNearViewport";
import { Skeleton } from "../ui/Skeleton";
import type { RateAreaChartProps } from "./RateAreaChart";

// The chart library is large. Loading it with a dynamic import keeps it out of the code a page
// needs for its first paint, so text and cards show without waiting for the chart download.
const RateAreaChart = lazy(() =>
  import("./RateAreaChart").then((module) => ({ default: module.RateAreaChart })),
);

/** Shows a same-height placeholder until the chart comes near the screen, then loads the chart. */
export function LazyRateAreaChart({ heightClass = "h-64", ...props }: RateAreaChartProps) {
  const [ref, isNear] = useNearViewport<HTMLDivElement>();
  const placeholder = <Skeleton className={`${heightClass} w-full`} />;

  return (
    <div ref={ref}>
      {isNear ? (
        <Suspense fallback={placeholder}>
          <RateAreaChart heightClass={heightClass} {...props} />
        </Suspense>
      ) : (
        placeholder
      )}
    </div>
  );
}
