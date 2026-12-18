import { globalStyle, style } from "@vanilla-extract/css";

import { HOVER_TRANSITION } from "@repo/ui/transition";
import { vars } from "@repo/ui/tokens";

const c = vars.colors;

/* ── 표 공통 ─────────────────────────────────────── */
export const scroll = style({ overflowX: "auto" });

export const table = style({});
globalStyle(`${table} th`, { ...vars.deskType.label, color: c.desk.text2, padding: `10px ${vars.space.md}`, background: c.neutral[50], position: "static" });
globalStyle(`${table} thead`, { position: "static" });
globalStyle(`${table} td`, { ...vars.deskType.body, fontWeight: vars.fontWeights.medium, padding: `10px ${vars.space.md}` });
globalStyle(`${table} th:first-child, ${table} td:first-child`, { paddingLeft: vars.space.lg2 });
globalStyle(`${table} th:last-child, ${table} td:last-child`, { paddingRight: vars.space.lg2 });
globalStyle(`${table} th, ${table} td`, { "@media": { "(max-width: 900px)": { paddingLeft: vars.space.sm, paddingRight: vars.space.sm } } });
globalStyle(`${table} tbody tr`, { borderTop: `1px solid ${c.border.light}` });

export const row = style({
  selectors: {
    "&:focus-visible": { outline: `2px solid ${c.brand.primary}`, outlineOffset: -2 },
  },
});

export const name = style({ ...vars.deskType.body, color: c.desk.text1, whiteSpace: "nowrap" });
export const nameId = style({ ...vars.deskType.label, color: c.desk.text2, marginLeft: 6, fontVariantNumeric: vars.numeric.tabular });
export const sub = style({
  display: "block",
  ...vars.deskType.label,
  color: c.desk.text2,
  maxWidth: "clamp(140px, 30vw, 520px)",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});
export const groupTag = style({ ...vars.deskType.label, color: c.desk.text2, display: "block" });

export const why = style({
  ...vars.deskType.body,
  fontWeight: vars.fontWeights.medium,
  color: c.desk.text2,
  maxWidth: 560,
  display: "-webkit-box",
  WebkitLineClamp: 2,
  WebkitBoxOrient: "vertical",
  overflow: "hidden",
});
export const whyLead = style({ color: c.desk.text1, fontWeight: vars.fontWeights.semibold });

export const time = style({ whiteSpace: "nowrap", fontVariantNumeric: vars.numeric.tabular });
export const timeSub = style({ display: "block", ...vars.deskType.label, color: c.desk.text2 });
export const late = style({ color: c.status.warningDark, fontWeight: vars.fontWeights.semibold });
export const lateCrit = style({ color: c.status.errorDark });
export const muted = style({ color: c.desk.text2 });
export const numCell = style({ textAlign: "right", fontVariantNumeric: vars.numeric.tabular, whiteSpace: "nowrap" });
export const proc = style({
  ...vars.deskType.label,
  color: c.desk.text2,
  whiteSpace: "nowrap",
  "@media": { "(max-width: 1023px)": { display: "none" } },
});
export const chevron = style({ color: c.neutral[400], width: 32, textAlign: "right" });

/* ── 지금 볼 것 · 비었을 때 ───────────────────────── */
/** 비었을 때 — 디자인 시스템 `EmptyState` 를 패널 안 크기로(기본 위아래 48px → 24px) */
export const calm = style({ selectors: { "&&": { padding: `${vars.space.xl} ${vars.space.lg2}`, gap: vars.space.sm } } });

/* ── 자동 점검 ───────────────────────────────────── */
export const checkList = style({ listStyle: "none", margin: 0, padding: 0 });
export const checkItem = style({ borderTop: `1px solid ${c.border.light}`, selectors: { "&:first-child": { borderTop: "none" } } });
export const checkButton = style({
  all: "unset",
  boxSizing: "border-box",
  display: "grid",
  gridTemplateColumns: "auto minmax(0, 1fr) auto",
  alignItems: "center",
  columnGap: vars.space.md,
  rowGap: 2,
  width: "100%",
  padding: `10px ${vars.space.lg2}`,
  cursor: "pointer",
  transition: HOVER_TRANSITION,
  ":hover": { background: c.background.primary },
  ":focus-visible": { outline: `2px solid ${c.brand.primary}`, outlineOffset: -2 },
});
export const checkName = style({ ...vars.deskType.body, color: c.desk.text1 });
export const checkValue = style({ ...vars.deskType.section, fontVariantNumeric: vars.numeric.tabular, textAlign: "right", color: c.desk.text1 });
export const checkValueZero = style({ color: c.desk.text2, fontWeight: vars.fontWeights.medium });
export const checkValueWarn = style({ color: c.status.warningDark });
export const checkValueCrit = style({ color: c.status.errorDark });
export const checkNote = style({
  gridColumn: "2 / 4",
  ...vars.deskType.label,
  color: c.desk.text2,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

/* ── 전체 수집기 묶음 ─────────────────────────────── */
export const group = style({ borderTop: `1px solid ${c.border.light}`, selectors: { "&:first-child": { borderTop: "none" } } });
export const groupHead = style({
  all: "unset",
  boxSizing: "border-box",
  display: "flex",
  alignItems: "center",
  gap: vars.space.md,
  width: "100%",
  minHeight: 52,
  padding: `0 ${vars.space.lg2}`,
  cursor: "pointer",
  transition: HOVER_TRANSITION,
  ":hover": { background: c.background.primary },
  ":focus-visible": { outline: `2px solid ${c.brand.primary}`, outlineOffset: -2 },
});
export const groupArrow = style({
  color: c.neutral[500],
  flex: "none",
  transition: `transform ${vars.motion.duration.base} ${vars.motion.easing.standard}`,
  selectors: { '[aria-expanded="true"] > &': { transform: "rotate(90deg)" } },
  "@media": { "(prefers-reduced-motion: reduce)": { transition: "none" } },
});
export const groupName = style({ ...vars.deskType.section, color: c.desk.text1, minWidth: 112 });
export const groupBar = style({ display: "flex", gap: 2, width: 140, height: 6, flex: "none", "@media": { "(max-width: 900px)": { display: "none" } } });
export const groupBarPart = style({ borderRadius: 3, flexBasis: 0 });
export const groupSummary = style({ marginLeft: "auto", ...vars.deskType.label, color: c.desk.text2, fontVariantNumeric: vars.numeric.tabular, whiteSpace: "nowrap" });
export const more = style({
  all: "unset",
  boxSizing: "border-box",
  display: "block",
  width: "100%",
  padding: `10px ${vars.space.lg2}`,
  ...vars.deskType.label,
  fontWeight: vars.fontWeights.semibold,
  color: c.desk.text2,
  cursor: "pointer",
  transition: HOVER_TRANSITION,
  ":hover": { background: c.background.primary, color: c.desk.text1 },
  ":focus-visible": { outline: `2px solid ${c.brand.primary}`, outlineOffset: -2 },
});
export const empty = style({ padding: `${vars.space.xl} ${vars.space.lg2}`, ...vars.deskType.label, color: c.desk.text2 });

/* ── 과거 데이터 채우기 ───────────────────────────── */
export const bfList = style({ listStyle: "none", margin: 0, padding: 0 });
export const bfRow = style({
  all: "unset",
  boxSizing: "border-box",
  display: "grid",
  gridTemplateColumns: "minmax(180px, 1.3fr) minmax(0, 2fr) 52px 96px",
  alignItems: "center",
  gap: vars.space.lg,
  width: "100%",
  padding: `12px ${vars.space.lg2}`,
  borderTop: `1px solid ${c.border.light}`,
  cursor: "pointer",
  transition: HOVER_TRANSITION,
  ":hover": { background: c.background.primary },
  ":focus-visible": { outline: `2px solid ${c.brand.primary}`, outlineOffset: -2 },
  "@media": { "(max-width: 900px)": { gridTemplateColumns: "minmax(140px, 1fr) minmax(0, 1fr) 44px 80px", gap: vars.space.md } },
});
export const bfHead = style({ ...vars.deskType.label, color: c.desk.text2, borderTop: "none", cursor: "default", paddingTop: 10, paddingBottom: 10, background: c.neutral[50], ":hover": { background: c.neutral[50] } });
export const bfName = style({ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 });
export const bfMeta = style({ display: "flex", alignItems: "center", gap: vars.space.sm, minWidth: 0 });
export const bfNote = style({ ...vars.deskType.label, color: c.desk.text2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" });
export const track = style({ position: "relative", height: 8, borderRadius: vars.radius.full, background: c.neutral[100], overflow: "hidden" });
export const fill = style({ position: "absolute", inset: 0, transformOrigin: "left center", borderRadius: vars.radius.full });
export const pct = style({ ...vars.deskType.body, textAlign: "right", fontVariantNumeric: vars.numeric.tabular });
export const eta = style({ ...vars.deskType.label, color: c.desk.text2, textAlign: "right", fontVariantNumeric: vars.numeric.tabular, whiteSpace: "nowrap" });

/* ── 24시간 수집량 ─────────────────────────────────── */
export const volumes = style({ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: vars.space.sm });
export const volume = style({ padding: `${vars.space.md} ${vars.space.lg}`, borderRadius: vars.radius.medium, background: c.neutral[50] });
export const volumeLabel = style({ display: "block", ...vars.deskType.label, color: c.desk.text2 });
export const volumeValue = style({ display: "block", ...vars.deskType.title, color: c.desk.text1, fontVariantNumeric: vars.numeric.tabular, marginTop: 4 });

export const foot = style({ ...vars.deskType.label, color: c.desk.text2, margin: 0, padding: `0 ${vars.space.xs}` });
