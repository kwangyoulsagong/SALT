import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { JUDGMENT_FEEDBACK_REASONS } from "../../domain";
import { coachFeedbackSchema } from "../dto/coach.dto";

const base = { symbol: "BTC", mode: "scalp" } as const;
const ok = (body: Record<string, unknown>) => coachFeedbackSchema.safeParse({ ...base, ...body }).success;

/** `SRV-REQ-250` — 따랐는지(action) 또는 도움됐는지(verdict) 하나는 있어야 하고, 이유는 "아니에요"에 서버 코드만 */
describe("coachFeedbackSchema", () => {
  it("허용 · 거절 경계", () => {
    const cases: [Record<string, unknown>, boolean][] = [
      [{ action: "followed" }, true],
      [{ verdict: "helpful" }, true],
      [{ verdict: "not_helpful" }, true],
      [{ verdict: "not_helpful", reason: "wrong_direction" }, true],
      [{}, false],
      [{ verdict: "maybe" }, false],
      [{ verdict: "helpful", reason: "wrong_direction" }, false],
      [{ action: "saved", reason: "weak_basis" }, false],
      [{ verdict: "not_helpful", reason: "made_up" }, false],
    ];
    for (const [body, expected] of cases) assert.equal(ok(body), expected, JSON.stringify(body));
  });

  it("이유 목록의 코드는 전부 저장 경로가 받는다", () => {
    for (const { code } of JUDGMENT_FEEDBACK_REASONS) assert.equal(ok({ verdict: "not_helpful", reason: code }), true, code);
  });

  it("이유 코드는 겹치지 않는다", () => {
    const codes = JUDGMENT_FEEDBACK_REASONS.map((r) => r.code);
    assert.equal(new Set(codes).size, codes.length);
  });
});
