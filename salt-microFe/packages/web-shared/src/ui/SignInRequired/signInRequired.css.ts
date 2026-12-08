import { style } from "@vanilla-extract/css";

import { ON_MOBILE } from "@repo/core/mobile";

/** 유리막 단추 — 휴대폰(`/m`)은 누름 칸 44(`mobile-design.md` 점검 — 누름 칸 44 미만 0). 데스크톱은 `@repo/ui` 기본 32 그대로 */
export const signInRequiredStyles = {
  action: style({ selectors: { [ON_MOBILE]: { height: 44 } } }),
};
