import { style, styleVariants } from "@vanilla-extract/css";

import { vars } from "@repo/ui/tokens";

const c = vars.colors;

/* ── 머리 ─────────────────────────────────────────── */
export const header = style({
  position: "sticky",
  top: 0,
  zIndex: vars.zIndices.sticky,
  background: c.background.white,
  borderBottom: `1px solid ${c.border.light}`,
});

export const headerIn = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space.lg,
  height: 60,
  padding: `0 ${vars.space.xl}`,
  "@media": { "(max-width: 900px)": { gap: vars.space.md, padding: `0 ${vars.space.lg}` } },
});

export const brand = style({ display: "flex", alignItems: "center", gap: vars.space.md, minWidth: 0 });
export const brandText = style({ display: "flex", flexDirection: "column", minWidth: 0 });
export const appName = style({ ...vars.deskType.title, margin: 0, color: c.desk.text1, whiteSpace: "nowrap" });
export const tagline = style({
  ...vars.deskType.label,
  color: c.desk.text2,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  "@media": { "(max-width: 1279px)": { display: "none" } },
});

export const verdict = style({
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  height: 28,
  padding: "0 12px 0 10px",
  borderRadius: vars.radius.full,
  ...vars.deskType.body,
  whiteSpace: "nowrap",
  flex: "none",
});
export const verdictTone = styleVariants({
  ok: { background: c.status.successLight, color: c.status.successDark },
  warn: { background: c.status.warningLight, color: c.status.warningDark },
  crit: { background: c.status.errorLight, color: c.status.errorDark },
  muted: { background: c.neutral[100], color: c.neutral[700] },
});

export const spacer = style({ flex: 1 });

export const updated = style({
  display: "inline-flex",
  alignItems: "center",
  gap: vars.space.sm,
  ...vars.deskType.label,
  color: c.desk.text2,
  fontVariantNumeric: vars.numeric.tabular,
  whiteSpace: "nowrap",
  "@media": { "(max-width: 900px)": { display: "none" } },
});

export const staleChip = style({
  display: "inline-flex",
  alignItems: "center",
  gap: 4,
  height: 22,
  padding: "0 8px",
  borderRadius: vars.radius.full,
  background: c.status.warningLight,
  color: c.status.warningDark,
  ...vars.deskType.label,
  fontWeight: vars.fontWeights.semibold,
  border: "none",
  cursor: "help",
});

/* ── 요약 띠 ───────────────────────────────────────── */
export const summary = style({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) 360px",
  "@media": { "(max-width: 1099px)": { gridTemplateColumns: "minmax(0, 1fr)" } },
});

export const verdictBlock = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.space.lg,
  padding: `${vars.space.xl} ${vars.space.xl} ${vars.space.lg2}`,
  minWidth: 0,
});

export const headlineRow = style({ display: "flex", alignItems: "center", gap: vars.space.md });

export const headlineIcon = style({
  display: "grid",
  placeItems: "center",
  width: 44,
  height: 44,
  borderRadius: vars.radius.medium,
  flex: "none",
});

export const headline = style({ ...vars.deskType.title, margin: 0, color: c.desk.text1 });
export const headlineSub = style({ ...vars.deskType.label, color: c.desk.text2, marginTop: 2 });

export const legend = style({ display: "flex", flexWrap: "wrap", gap: `${vars.space.sm} ${vars.space.lg2}` });
export const legendItem = style({
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  ...vars.deskType.label,
  color: c.desk.text2,
  whiteSpace: "nowrap",
});
export const legendCount = style({
  ...vars.deskType.body,
  color: c.desk.text1,
  fontVariantNumeric: vars.numeric.tabular,
});

export const system = style({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  alignContent: "center",
  gap: `${vars.space.lg} ${vars.space.lg2}`,
  padding: `${vars.space.xl}`,
  borderLeft: `1px solid ${c.border.light}`,
  background: c.neutral[50],
  borderTopRightRadius: vars.radius.xl,
  borderBottomRightRadius: vars.radius.xl,
  "@media": {
    "(max-width: 1099px)": {
      gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
      borderLeft: "none",
      borderTop: `1px solid ${c.border.light}`,
      borderRadius: `0 0 ${vars.radius.xl} ${vars.radius.xl}`,
    },
    "(max-width: 900px)": { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" },
  },
});

export const fact = style({ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 });
export const factLabel = style({ ...vars.deskType.label, color: c.desk.text2, display: "flex", alignItems: "center", gap: 6 });
export const factValue = style({
  ...vars.deskType.section,
  color: c.desk.text1,
  fontVariantNumeric: vars.numeric.tabular,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
});
export const factBad = style({ color: c.status.errorDark });

/* ── 지표 칸 ───────────────────────────────────────── */
export const kpis = style({
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  gap: vars.space.md,
  "@media": { "(max-width: 1099px)": { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" } },
});

/** `Card padding="none"` 위에 칸 안쪽 여백 — 같은 특이도면 순서에 따라 지므로 두 번 건다 */
export const kpi = style({
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
  selectors: { "&&": { padding: `${vars.space.lg} ${vars.space.lg2} ${vars.space.md}` } },
});
export const kpiHead = style({ display: "flex", alignItems: "center", gap: 4, ...vars.deskType.label, color: c.desk.text2 });
export const kpiValue = style({
  ...vars.deskType.price,
  marginTop: vars.space.sm,
  color: c.desk.text1,
  fontVariantNumeric: vars.numeric.tabular,
  display: "flex",
  alignItems: "baseline",
  gap: 4,
});
export const kpiValueTone = styleVariants({
  plain: {},
  ok: { color: c.status.successDark },
  warn: { color: c.status.warningDark },
  crit: { color: c.status.errorDark },
});
export const kpiUnit = style({ ...vars.deskType.body, color: c.desk.text2 });
export const kpiSub = style({ ...vars.deskType.label, color: c.desk.text2, minHeight: 16, marginTop: 2 });
export const kpiSpark = style({ marginTop: vars.space.md, height: 40, minWidth: 0, display: "flex", alignItems: "flex-end" });

/* ── 그래프 ─────────────────────────────────────────── */
export const chart = style({ position: "relative", height: 216 });
export const chartSmall = style({ position: "relative", height: 216 });
export const chartSvg = style({ display: "block", width: "100%", height: "100%", overflow: "visible" });
export const axisText = style({ fontSize: vars.deskType.label.fontSize, fill: c.desk.text2, fontVariantNumeric: vars.numeric.tabular });
export const chartNote = style({
  position: "absolute",
  inset: 0,
  display: "grid",
  placeItems: "center",
  ...vars.deskType.label,
  color: c.desk.text2,
  textAlign: "center",
  padding: vars.space.lg,
});

export const keys = style({ display: "flex", flexWrap: "wrap", gap: `4px ${vars.space.lg}`, marginTop: vars.space.md });
export const key = style({ display: "inline-flex", alignItems: "center", gap: 6, ...vars.deskType.label, color: c.desk.text2 });
export const swatch = style({ width: 10, height: 10, borderRadius: 2, flex: "none" });
export const swatchHatch = style({
  background: `repeating-linear-gradient(135deg, ${c.neutral[300]} 0 2px, transparent 2px 4px)`,
  boxShadow: `inset 0 0 0 1px ${c.neutral[200]}`,
});
export const swatchUnknown = style({
  background: `repeating-linear-gradient(135deg, ${c.neutral[500]} 0 2px, transparent 2px 4px)`,
});

export const readout = style({
  position: "absolute",
  top: 0,
  zIndex: vars.zIndices.tooltip,
  minWidth: 132,
  padding: `${vars.space.sm} ${vars.space.md}`,
  borderRadius: vars.radius.base,
  background: c.neutral[800],
  color: c.text.white,
  ...vars.deskType.label,
  fontVariantNumeric: vars.numeric.tabular,
  boxShadow: vars.elevation.md,
  pointerEvents: "none",
});
export const readoutHead = style({ fontWeight: vars.fontWeights.semibold, marginBottom: 4, display: "block" });
export const readoutRow = style({ display: "flex", justifyContent: "space-between", gap: vars.space.lg });
