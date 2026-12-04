import { style, styleVariants } from "@vanilla-extract/css";

import { vars } from "@repo/ui/tokens";

/** 실패 알림이 버튼 위에 뜨도록 기준을 잡는다(`StatusToast` 는 부모 윗변 가운데) */
export const anchor = style({ position: "relative", display: "inline-flex" });

/** 저장 안 함 = 빈 아이콘 3단 글자색 · 저장함 = 채운 아이콘 1단 글자색(`FE-REQ-428`) */
export const icon = styleVariants({
  off: { color: vars.colors.text.tertiary },
  on: { color: vars.colors.text.primary },
});
