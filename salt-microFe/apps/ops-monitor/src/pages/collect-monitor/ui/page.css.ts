import { style } from "@vanilla-extract/css";

import { vars } from "@repo/ui/tokens";

export const main = style({
  display: "grid",
  gridTemplateColumns: "repeat(12, minmax(0, 1fr))",
  gap: vars.space.md,
  // 패널은 내용 높이 — 옆 패널에 맞춰 늘어나 빈 자리를 만들지 않는다
  alignItems: "start",
  padding: `${vars.space.lg2} ${vars.space.xl} ${vars.space["3xl"]}`,
  "@media": { "(max-width: 900px)": { padding: `${vars.space.lg} ${vars.space.lg} ${vars.space["2xl"]}` } },
});

export const full = style({ gridColumn: "1 / -1", minWidth: 0 });
export const wide = style({
  gridColumn: "span 8",
  minWidth: 0,
  "@media": { "(max-width: 1099px)": { gridColumn: "1 / -1" } },
});
export const side = style({
  gridColumn: "span 4",
  minWidth: 0,
  "@media": { "(max-width: 1099px)": { gridColumn: "1 / -1" } },
});

/** 첫 판정 전 자리 — 실제 블록 높이와 같게(바뀔 때 화면이 밀리지 않게) */
export const skeletonSummary = style({ gridColumn: "1 / -1", height: 200 });
export const skeletonKpi = style({ gridColumn: "span 3", height: 156, "@media": { "(max-width: 1099px)": { gridColumn: "span 6" } } });
export const skeletonWide = style({ gridColumn: "span 8", height: 320, "@media": { "(max-width: 1099px)": { gridColumn: "1 / -1" } } });
export const skeletonSide = style({ gridColumn: "span 4", height: 320, "@media": { "(max-width: 1099px)": { gridColumn: "1 / -1" } } });
