import { describe, expect, it } from "vitest";

import { EVENT_MESSAGES as M } from "./eventMessages";
import { eventsCardHead } from "./eventsCardHead";

const kr = { region: "kr" } as const;
const us = { region: "us" } as const;

/** 설명은 놓인 화면으로 · 지역 표시는 섞일 때만(`FE-REQ-046`) — 국내 상세가 코인 설명을 내던 갈래를 경계로 둔다 */
describe("주요 사건 카드 머리", () => {
  it.each([
    ["국내 · 섞임", "kr", [kr, us], M.leadKr, true],
    ["국내 · 일정 없음(실적 줄만이거나 빈 카드)", "kr", [], M.leadKr, false],
    ["국내 · 미국 일정만", "kr", [us, us], M.leadKr, false],
    ["국내 · 국내 일정만", "kr", [kr], M.leadKr, false],
    ["코인 · 미국 일정", "coin", [us, us], M.lead, false],
    ["코인 · 일정 없음", "coin", [], M.lead, false],
  ] as const)("%s", (_, market, events, lead, showRegion) => {
    expect(eventsCardHead(market, events)).toEqual({ lead, showRegion });
  });
});
