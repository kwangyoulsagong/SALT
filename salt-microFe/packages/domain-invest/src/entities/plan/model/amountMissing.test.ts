import { describe, expect, it } from "vitest";

import { nullableWon } from "../lib/format";
import { PLAN_MESSAGES } from "./messages";

/** 서버가 금액을 주지 않으면 `0원`도 `-원`도 아니다(BFF-REQ-151) — 글자 자리에 단위를 붙이지 않는다 */
describe("모르는 금액 문구", () => {
  it("적립 — 연속 누적 · 이번 달 실행 · 계획", () => {
    expect(PLAN_MESSAGES.streak.line(1, nullableWon(null))).toBe("1주 연속 적립 · 누적 -");
    expect(PLAN_MESSAGES.streak.line(1, nullableWon(300_000))).toBe("1주 연속 적립 · 누적 300,000원");
    expect(PLAN_MESSAGES.monthly.executed(nullableWon(null))).toBe("-");
    expect(PLAN_MESSAGES.monthly.executed(nullableWon(0))).toBe("0원");
    expect(PLAN_MESSAGES.monthly.executedAria(null)).not.toMatch(/원$/);
    expect(PLAN_MESSAGES.monthly.progress(null, "50.0", 3)).toBe("계획 - 중 50.0% · 3일 남음");
  });
});
