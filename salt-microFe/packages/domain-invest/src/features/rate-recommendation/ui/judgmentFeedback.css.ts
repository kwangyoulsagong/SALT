import { style } from "@vanilla-extract/css";

import { vars } from "@repo/ui/tokens";

/** 피드백 묶음 — 판단 줄 맨 아래, 위 문장과 한 칸 띄운다 */
export const root = style({ display: "flex", flexDirection: "column", gap: vars.space.sm, marginTop: vars.space.sm });

/** 버튼 두 개 + 결과 한 마디 — 가로, 좁으면 줄바꿈 */
export const line = style({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: vars.space.sm });

/** 이유 칩 — 가로, 좁으면 줄바꿈 */
export const reasons = style({ display: "flex", flexWrap: "wrap", gap: vars.space.sm });
