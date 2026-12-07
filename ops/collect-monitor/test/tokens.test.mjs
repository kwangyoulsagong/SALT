import assert from "node:assert/strict";
import { test } from "node:test";

import { cssVarsOf, loadTokens } from "../src/tokens.mjs";

// 색 · 글꼴은 디자인 토큰 원본에서(OPS-006-14) — 못 읽으면 null(화면은 같은 값 기본 변수로 그린다)
test("토큰 — 원본을 못 찾으면 null", async () => {
  assert.equal(await loadTokens("/nonexistent-repo-root"), null);
});

test("토큰 → CSS 변수 — 화면이 쓰는 이름 전부 · 상태 글자는 Dark 단계", () => {
  const t = {
    colors: {
      background: { primary: "#F4F5F8", white: "#FFFFFF" },
      neutral: { 50: "#F9FAFB", 100: "#F2F4F6", 200: "#E5E8EB", 300: "#D1D6DB", 500: "#8B95A1", 600: "#6B7684" },
      desk: { line: "L", text1: "T1", text2: "T2", nonText3: "T3" },
      status: { success: "S", successDark: "SD", successLight: "SL", warning: "W", warningDark: "WD", warningLight: "WL", error: "E", errorDark: "ED", errorLight: "EL", info: "I" },
      special: { purple: "P", purpleLight: "PL" },
    },
    fontFamily: { base: "F" },
    radius: { medium: "12px", base: "8px" },
  };
  const css = cssVarsOf(t);
  for (const v of ["bg", "panel", "panel2", "line", "line2", "ink", "mute", "faint", "good", "goodInk", "warn", "warnInk", "crit", "critInk", "critBg", "unk", "rest", "done", "accent", "grid", "axis", "font", "r", "rSm"]) assert.match(css, new RegExp(`--${v}:`), v);
  assert.match(css, /--warnInk:WD/);
  assert.match(css, /--ink:T1/);
});
