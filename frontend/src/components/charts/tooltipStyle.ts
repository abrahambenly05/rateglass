import type { CSSProperties } from "react";

// Recharts draws its tooltip with a white box by default; these follow the theme tokens instead.
export const TOOLTIP_STYLE = {
  contentStyle: {
    backgroundColor: "var(--color-surface)",
    borderColor: "var(--color-line)",
    borderRadius: 12,
    color: "var(--color-ink)",
  } satisfies CSSProperties,
  labelStyle: { color: "var(--color-ink)", fontWeight: 600 } satisfies CSSProperties,
  cursor: { stroke: "var(--color-line)" },
};
