import { keyframes, style } from "@vanilla-extract/css";

import { vars } from "@repo/ui/tokens";

const c = vars.colors;

const fadeIn = keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });
const slideIn = keyframes({ from: { transform: "translateX(24px)", opacity: 0 }, to: { transform: "none", opacity: 1 } });

export const scrim = style({
  position: "fixed",
  inset: 0,
  zIndex: vars.zIndices.modalBackdrop,
  background: c.overlay.light,
  animation: `${fadeIn} ${vars.motion.duration.base} ${vars.motion.easing.enter}`,
  "@media": { "(prefers-reduced-motion: reduce)": { animation: "none" } },
});

export const drawer = style({
  position: "fixed",
  top: 0,
  right: 0,
  bottom: 0,
  zIndex: vars.zIndices.modal,
  width: "min(640px, 100vw)",
  display: "flex",
  flexDirection: "column",
  background: c.background.white,
  boxShadow: vars.elevation.lg,
  outline: "none",
  animation: `${slideIn} ${vars.motion.duration.base} ${vars.motion.easing.enter}`,
  "@media": { "(prefers-reduced-motion: reduce)": { animation: "none" } },
});

export const head = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space.md,
  minHeight: 64,
  padding: `${vars.space.md} ${vars.space.lg} ${vars.space.md} ${vars.space.xl}`,
  borderBottom: `1px solid ${c.border.light}`,
});
export const title = style({ ...vars.deskType.title, margin: 0, color: c.desk.text1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" });
export const id = style({ ...vars.deskType.label, color: c.desk.text2, fontVariantNumeric: vars.numeric.tabular });
export const close = style({ marginLeft: "auto" });

export const body = style({ flex: 1, overflow: "auto", padding: `${vars.space.lg2} ${vars.space.xl} ${vars.space["2xl"]}` });

export const facts = style({ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: vars.space.sm });
export const fact = style({ padding: `${vars.space.md} ${vars.space.md}`, borderRadius: vars.radius.medium, background: c.neutral[50], minWidth: 0 });
export const factLabel = style({ display: "block", ...vars.deskType.label, color: c.desk.text2 });
export const factValue = style({
  display: "block",
  ...vars.deskType.section,
  color: c.desk.text1,
  fontVariantNumeric: vars.numeric.tabular,
  marginTop: 2,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

export const section = style({ marginTop: vars.space.xl });
export const sectionTitle = style({ ...vars.deskType.section, margin: `0 0 ${vars.space.sm}`, color: c.desk.text1, display: "flex", alignItems: "baseline", gap: vars.space.sm });
export const sectionSub = style({ ...vars.deskType.label, color: c.desk.text2 });
export const text = style({ ...vars.deskType.body, fontWeight: vars.fontWeights.medium, color: c.desk.text1, margin: 0, maxWidth: 720 });

export const pre = style({
  margin: 0,
  padding: `${vars.space.md} ${vars.space.md}`,
  borderRadius: vars.radius.base,
  background: c.neutral[50],
  boxShadow: `inset 0 0 0 1px ${c.border.light}`,
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
  fontSize: vars.deskType.label.fontSize,
  lineHeight: "18px",
  color: c.desk.text1,
  overflow: "auto",
  maxHeight: 240,
  whiteSpace: "pre",
});
export const preError = style({ background: c.status.errorLight, color: c.status.errorDark, boxShadow: "none", whiteSpace: "pre-wrap" });

export const details = style({ marginTop: vars.space.xl });
export const summary = style({
  cursor: "pointer",
  ...vars.deskType.label,
  fontWeight: vars.fontWeights.semibold,
  color: c.desk.text2,
  ":focus-visible": { outline: `2px solid ${c.brand.primary}`, outlineOffset: 2, borderRadius: 4 },
});

export const note = style({ ...vars.deskType.label, color: c.desk.text2, padding: `${vars.space.xl} 0` });

/* 7일 그래프 */
export const chart = style({ position: "relative", height: 200 });
export const svg = style({ display: "block", width: "100%", height: "100%", overflow: "visible" });
export const axis = style({ fontSize: vars.deskType.label.fontSize, fill: c.desk.text2, fontVariantNumeric: vars.numeric.tabular });
export const peak = style({ fontSize: vars.deskType.label.fontSize, fontWeight: vars.fontWeights.semibold, fill: c.desk.text1 });
export const chartNote = style({ position: "absolute", inset: 0, display: "grid", placeItems: "center", ...vars.deskType.label, color: c.desk.text2 });
export const keys = style({ display: "flex", flexWrap: "wrap", gap: `4px ${vars.space.lg}`, marginTop: vars.space.sm });
export const key = style({ display: "inline-flex", alignItems: "center", gap: 6, ...vars.deskType.label, color: c.desk.text2 });
export const keyLine = style({ width: 14, height: 0, borderTop: `2px solid ${c.brand.primary}` });
export const keyDash = style({ width: 14, height: 0, borderTop: `2px dashed ${c.status.warning}` });
export const keyZone = style({ width: 10, height: 10, borderRadius: 2, background: c.status.errorLight });
export const keyMark = style({ width: 2, height: 10, background: c.neutral[500] });
export const readout = style({
  position: "absolute",
  top: 0,
  padding: `6px ${vars.space.sm}`,
  borderRadius: vars.radius.base,
  background: c.neutral[800],
  color: c.text.white,
  ...vars.deskType.label,
  fontVariantNumeric: vars.numeric.tabular,
  whiteSpace: "nowrap",
  pointerEvents: "none",
  boxShadow: vars.elevation.md,
});
