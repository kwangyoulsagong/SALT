import { style } from "@vanilla-extract/css";

import { vars } from "@repo/ui/tokens";

export const panel = style({
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
  overflow: "hidden",
});

export const head = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space.sm,
  minHeight: 52,
  padding: `${vars.space.md} ${vars.space.lg2}`,
  borderBottom: `1px solid ${vars.colors.border.light}`,
});

export const headPlain = style({ borderBottom: "none", paddingBottom: 0 });

export const headTitle = style({
  ...vars.deskType.section,
  margin: 0,
  color: vars.colors.desk.text1,
  whiteSpace: "nowrap",
});

export const meta = style({
  ...vars.deskType.label,
  color: vars.colors.desk.text2,
  fontVariantNumeric: vars.numeric.tabular,
  whiteSpace: "nowrap",
});

export const actions = style({ marginLeft: "auto", display: "flex", alignItems: "center", gap: vars.space.sm });

export const bodyPad = style({ padding: `${vars.space.lg} ${vars.space.lg2} ${vars.space.lg2}`, flex: 1, minWidth: 0 });
export const bodyFlush = style({ flex: 1, minWidth: 0 });

export const infoButton = style({
  display: "inline-grid",
  placeItems: "center",
  width: 20,
  height: 20,
  padding: 0,
  border: "none",
  borderRadius: vars.radius.full,
  background: "transparent",
  color: vars.colors.neutral[500],
  cursor: "help",
  ":hover": { background: vars.colors.neutral[100], color: vars.colors.neutral[700] },
  ":focus-visible": { outline: `2px solid ${vars.colors.brand.primary}`, outlineOffset: 1 },
});
