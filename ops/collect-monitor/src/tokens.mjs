// 디자인 토큰(OPS-006-04) — 화면 색 · 글꼴 · 모서리를 SALT 디자인 시스템 원본(`salt-microFe/packages/tokens`)에서 읽어 CSS 변수로 내린다.
// 숫자를 손으로 옮기지 않는다(옮기면 토큰이 바뀔 때 모니터만 따로 논다). 원본은 TypeScript 라 레포에 이미 있는 esbuild 로 한 번 묶어 읽는다.
// 못 읽으면(웹 의존성 미설치 등) 빈 문자열 — 화면은 index.html 의 같은 값 기본 변수로 그린다.
import { existsSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

/** 토큰 → 화면 변수. 상태색은 디자인 시스템 상태 팔레트(글자는 Dark 단계 — 솔리드는 작은 글자 대비 미달) */
export const cssVarsOf = (t) => {
  const c = t.colors;
  const v = {
    bg: c.background.primary,
    panel: c.background.white,
    panel2: c.neutral[50],
    line: c.desk.line,
    line2: c.neutral[200],
    ink: c.desk.text1,
    mute: c.desk.text2,
    faint: c.desk.nonText3,
    good: c.status.success,
    goodInk: c.status.successDark,
    goodBg: c.status.successLight,
    warn: c.status.warning,
    warnInk: c.status.warningDark,
    warnBg: c.status.warningLight,
    crit: c.status.error,
    critInk: c.status.errorDark,
    critBg: c.status.errorLight,
    unk: c.neutral[500],
    rest: c.neutral[300],
    done: c.neutral[600],
    accent: c.special.purple,
    accentBg: c.special.purpleLight,
    info: c.status.info,
    grid: c.neutral[100],
    axis: c.neutral[300],
    font: t.fontFamily.base,
    r: t.radius.medium,
    rSm: t.radius.base,
  };
  return `:root{${Object.entries(v).map(([k, x]) => `--${k}:${x}`).join(";")}}`;
};

/** 원본을 묶어 읽는다 — 실패하면 null */
export const loadTokens = async (repoRoot) => {
  try {
    const src = join(repoRoot, "salt-microFe/packages/tokens/src/index.ts");
    const pnpm = join(repoRoot, "salt-microFe/node_modules/.pnpm");
    const esb = existsSync(pnpm) ? readdirSync(pnpm).filter((d) => d.startsWith("esbuild@")).sort().at(-1) : null;
    if (!existsSync(src) || !esb) return null;
    const esbuild = createRequire(import.meta.url)(join(pnpm, esb, "node_modules/esbuild"));
    const out = esbuild.buildSync({ entryPoints: [src], bundle: true, format: "esm", write: false, platform: "neutral", logLevel: "silent" });
    const mod = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`);
    return mod.tokens ?? null;
  } catch {
    return null;
  }
};
