import { style } from "@vanilla-extract/css";

import { vars } from "@repo/ui/tokens";

/** 상태 분포 막대 — 조각 사이 2px 틈 */
export const dist = style({
  display: "flex",
  gap: 2,
  height: 12,
  borderRadius: vars.radius.full,
  overflow: "hidden",
  background: vars.colors.neutral[100],
});

export const distPart = style({ flexBasis: 0, minWidth: 4 });

export const hatch = style({
  background: `repeating-linear-gradient(135deg, ${vars.colors.neutral[500]} 0 2px, ${vars.colors.neutral[200]} 2px 4px)`,
});

export const meter = style({
  position: "relative",
  width: "100%",
  height: 8,
  borderRadius: vars.radius.full,
  background: vars.colors.neutral[100],
  overflow: "hidden",
});
