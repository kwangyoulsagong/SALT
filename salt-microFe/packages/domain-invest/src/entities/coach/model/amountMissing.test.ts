import { describe, expect, it } from "vitest";

import { MIRROR_MESSAGES } from "./mirrorMessages";

/** 서버가 순손익을 주지 않으면 `—원` 이 아니라 `—` 만(BFF-REQ-151) */
describe("모르는 금액 문구", () => {
  it("행동 거울 시간대 줄 — 순손익이 없으면 `—` 만", () => {
    expect(MIRROR_MESSAGES.timing.row("월요일", 2, "50%", "+1.0%", null)).toBe("월요일 2건 · 이익 50% · 평균 +1.0% · —");
    expect(MIRROR_MESSAGES.timing.row("화요일", 1, "0%", "−2.0%", "−12,000")).toBe("화요일 1건 · 이익 0% · 평균 −2.0% · −12,000원");
  });
});
