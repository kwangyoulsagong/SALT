import { style } from "@vanilla-extract/css";

import { vars } from "@repo/ui/tokens";

/** 글자 다섯 단(`screen-desktop.md` §2) — 토큰 `deskType` 만. 숫자는 고정폭 */
export const title = style({ ...vars.deskType.title, color: vars.colors.desk.text1, margin: 0 });
export const section = style({ ...vars.deskType.section, color: vars.colors.desk.text1, margin: 0 });
export const body = style({ ...vars.deskType.body, color: vars.colors.desk.text1 });
export const bodyPlain = style({ ...vars.deskType.body, fontWeight: vars.fontWeights.medium, color: vars.colors.desk.text1 });
export const label = style({ ...vars.deskType.label, color: vars.colors.desk.text2 });
export const price = style({ ...vars.deskType.price, color: vars.colors.desk.text1, fontVariantNumeric: vars.numeric.tabular });
export const num = style({ fontVariantNumeric: vars.numeric.tabular });
export const mono = style({
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
  fontSize: vars.deskType.label.fontSize,
  lineHeight: "18px",
});
