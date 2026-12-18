import { style, styleVariants } from "@vanilla-extract/css";

import { vars } from "@repo/ui/tokens";

import { CellState } from "../model/types";

/**
 * 상태 색 — 진한 색은 문제(중단 · 지연 · 멈춤)에만. 쉼 · 대기 · 끝은 회색으로 조용히(경보처럼 보이지 않게).
 * 색만으로 전하지 않는다 — 표지는 늘 아이콘 모양 + 글자, 칸 띠는 칸마다 이름(`title`) + 띠 요약(`aria-label`).
 */
const c = vars.colors;
interface Tone {
  ink: string;
  bg: string;
  fill: string;
}
const TONE: Record<CellState, Tone> = {
  [CellState.Ok]: { ink: c.status.successDark, bg: c.status.successLight, fill: c.status.success },
  [CellState.Warn]: { ink: c.status.warningDark, bg: c.status.warningLight, fill: c.status.warning },
  [CellState.Crit]: { ink: c.status.errorDark, bg: c.status.errorLight, fill: c.status.error },
  [CellState.Stall]: { ink: c.status.errorDark, bg: c.status.errorLight, fill: c.status.error },
  [CellState.Unknown]: { ink: c.neutral[700], bg: c.neutral[100], fill: c.neutral[500] },
  [CellState.Rest]: { ink: c.neutral[700], bg: c.neutral[100], fill: c.neutral[300] },
  [CellState.Wait]: { ink: c.neutral[700], bg: c.neutral[100], fill: c.neutral[300] },
  [CellState.Done]: { ink: c.neutral[700], bg: c.neutral[100], fill: c.neutral[600] },
  [CellState.Run]: { ink: c.brand.active, bg: c.brand.lighter, fill: c.brand.primary },
  [CellState.Missing]: { ink: c.neutral[700], bg: c.neutral[50], fill: "transparent" },
};

/** 그래프가 칠할 상태 면색(CSS 변수 글자) */
export const STATE_FILL = Object.fromEntries(Object.entries(TONE).map(([key, t]) => [key, t.fill])) as Record<CellState, string>;

export const badge = style({
  display: "inline-flex",
  alignItems: "center",
  gap: 4,
  height: 22,
  padding: "0 8px 0 6px",
  borderRadius: vars.radius.full,
  ...vars.deskType.label,
  fontWeight: vars.fontWeights.semibold,
  whiteSpace: "nowrap",
});

export const badgeTone = styleVariants(TONE, (t) => ({ color: t.ink, background: t.bg }));

/** 글자만(표지 없이) — 아이콘 색만 상태색 */
export const plain = style({
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  ...vars.deskType.label,
  fontWeight: vars.fontWeights.semibold,
  color: vars.colors.desk.text1,
  whiteSpace: "nowrap",
});

export const iconTone = styleVariants(TONE, (t) => ({ color: t.ink, flex: "none" }));

export const dot = style({ width: 8, height: 8, borderRadius: vars.radius.full, flex: "none" });
export const dotTone = styleVariants(TONE, (t, key) =>
  key === CellState.Unknown
    ? { boxShadow: `inset 0 0 0 2px ${t.fill}` }
    : key === CellState.Missing
      ? { boxShadow: `inset 0 0 0 1px ${vars.colors.neutral[300]}` }
      : { background: t.fill },
);

/** 24칸 띠 — 칸 하나 = 한 시간(또는 한 회차), 왼쪽이 오래된 쪽 */
export const strip = style({
  display: "grid",
  gridTemplateColumns: "repeat(24, 6px)",
  gap: 2,
  height: 18,
  flex: "none",
});

export const cell = style({ borderRadius: 2 });
export const cellTone = styleVariants(TONE, (t, key) =>
  key === CellState.Unknown
    ? { background: `repeating-linear-gradient(135deg, ${t.fill} 0 2px, transparent 2px 4px)` }
    : key === CellState.Missing
      ? { boxShadow: `inset 0 0 0 1px ${vars.colors.neutral[200]}` }
      : { background: t.fill },
);

export const spark = style({ display: "block", color: vars.colors.brand.primary, flex: "none" });
