import { lazy, Suspense, useEffect, useRef, useState } from "react";

import { Skeleton } from "../ui/Skeleton";
import type { RateAreaChartProps } from "./RateAreaChart";

// The chart library is large, so this chart's code is downloaded only when the chart is
// about to scroll into view. Until then, and while it downloads, a skeleton of the same
// height keeps the page from shifting.
const RateAreaChart = lazy(() =>
  import("./RateAreaChart").then((module) => ({ default: module.RateAreaChart })),
);

// Start loading a little before the chart reaches the screen, so it is usually ready in time.
const ROOT_MARGIN = "200px";

function useNearViewport<T extends Element>() {
  const ref = useRef<T>(null);
  // Without IntersectionObserver, load the chart at once.
  const [isNear, setIsNear] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    const element = ref.current;
    if (isNear || !element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: ROOT_MARGIN },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [isNear]);

  return [ref, isNear] as const;
}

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
