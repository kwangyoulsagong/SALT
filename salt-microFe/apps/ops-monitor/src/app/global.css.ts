import { globalStyle } from "@vanilla-extract/css";

import { vars } from "@repo/ui/tokens";

/** 바탕 · 기본 글꼴만(`design-system.md` 앱 스타일) — 웹 글꼴 없음, 시스템 글꼴 한 줄 */
globalStyle("*, *::before, *::after", { boxSizing: "border-box" });
globalStyle("html, body", { margin: 0, background: vars.colors.background.primary });
globalStyle("body", {
  fontFamily: vars.fontFamily.base,
  ...vars.deskType.body,
  fontWeight: vars.fontWeights.medium,
  color: vars.colors.desk.text1,
  WebkitFontSmoothing: "antialiased",
  minWidth: 768,
});
globalStyle("h1, h2, h3, p, dl, dd", { margin: 0 });
globalStyle(":focus-visible", { outline: `2px solid ${vars.colors.brand.primary}`, outlineOffset: 2 });
