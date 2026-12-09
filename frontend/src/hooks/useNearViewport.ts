import { useEffect, useRef, useState } from "react";

// How far outside the screen an element may be and still count as near. Starting a little
// early gives the code time to download before the element scrolls into view.
const ROOT_MARGIN = "200px";

/**
 * Tells whether an element has come within ROOT_MARGIN of the screen.
 * Once it has, the answer stays true, so content loaded for it is never removed again.
 * Without IntersectionObserver (old browser, some test setups), the element counts as near at once.
 */
export function useNearViewport<T extends Element>() {
  const ref = useRef<T>(null);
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
