import { style } from "@vanilla-extract/css";

import { vars } from "@repo/ui/tokens";

export const search = style({
  position: "relative",
  width: 240,
  "@media": { "(max-width: 900px)": { width: 180 } },
});

/** 머리 칸 높이 36 — 디자인 시스템 검색칸(44)을 머리 줄에 맞춘다 */
export const field = style({
  selectors: { "&&": { height: 36, borderRadius: vars.radius.base } },
});

export const kbd = style({
  position: "absolute",
  right: 12,
  top: "50%",
  transform: "translateY(-50%)",
  display: "inline-grid",
  placeItems: "center",
  minWidth: 18,
  height: 18,
  padding: "0 4px",
  borderRadius: vars.radius.small,
  boxShadow: `inset 0 0 0 1px ${vars.colors.border.default}`,
  ...vars.deskType.label,
  color: vars.colors.desk.text2,
  pointerEvents: "none",
  "@media": { "(max-width: 900px)": { display: "none" } },
});
