import type { MacroEventView } from "@repo/core/coach";

import { EVENT_MESSAGES as M } from "./eventMessages";

/** 주요 사건 카드를 놓는 상세 화면 — 코인 상세(미국 거시만) · 국내 상세(국내 · 미국 + 실적 공시) */
export type EventsCardMarket = "coin" | "kr";

/**
 * 카드 머리 설명 · 지역 표시 (`FE-REQ-046` 머리 · 일정 줄).
 *
 * - **설명은 놓인 화면으로 고른다** — 일정 구성으로 고르면 국내 상세에서 일정이 비거나 · 실적 공시 줄만 있거나 · 미국 일정만
 *   남은 날 "미국 거시 일정이에요"(코인 설명)가 나왔다(2026-12-07 실화면)
 * - 지역 표시는 두 지역이 섞일 때만 — 한 지역뿐이면 표시가 아무것도 가르지 않는다
 */
export const eventsCardHead = (market: EventsCardMarket, events: readonly Pick<MacroEventView, "region">[]) => ({
  lead: market === "kr" ? M.leadKr : M.lead,
  showRegion: new Set(events.map((e) => e.region)).size > 1,
});
