import { style } from "@vanilla-extract/css";

import { vars } from "@repo/ui/tokens";

/** 뉴스 줄 목록 — 줄이 자기 여백 · 호버 면을 갖는다. 패널 안쪽 여백과 겹치지 않게 좌우로 당긴다(국내 상세 "오늘 소식"과 같은 값) */
export const list = style({ display: "flex", flexDirection: "column", margin: `0 -${vars.space.md}` });
export const footer = style({ display: "flex", flexDirection: "column", alignItems: "center", gap: vars.space.sm, marginTop: vars.space.md });
