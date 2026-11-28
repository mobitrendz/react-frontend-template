import type { CSSProperties } from "react";

/** Recharts tooltip box styled with the theme tokens (works in both themes). */
export const chartTooltipStyle: CSSProperties = {
  backgroundColor: "var(--popover)",
  color: "var(--popover-foreground)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius)",
  boxShadow: "0 4px 12px rgb(0 0 0 / 0.08)",
  fontSize: "12px",
};

/** Axis tick labels in the muted text color. */
export const chartAxisTick = {
  fill: "var(--muted-foreground)",
  fontSize: 12,
};
