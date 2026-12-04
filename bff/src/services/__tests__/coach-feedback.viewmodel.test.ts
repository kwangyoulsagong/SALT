import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { toFeedbackReasons } from "../coach-feedback.viewmodel";

describe("toFeedbackReasons", () => {
  it("서버 순서 · 문구를 그대로, 다른 필드는 버린다", () => {
    const view = toFeedbackReasons({
      reasons: [
        { code: "wrong_direction", label: "예상과 반대로 움직였어요", extra: 1 },
        { code: "weak_basis", label: "근거가 부족해요" },
      ],
    });
    assert.deepEqual(view, {
      reasons: [
        { code: "wrong_direction", label: "예상과 반대로 움직였어요" },
        { code: "weak_basis", label: "근거가 부족해요" },
      ],
    });
  });

  it("깨진 항목 · 깨진 응답은 빈 목록이지 지어내지 않는다", () => {
    assert.deepEqual(toFeedbackReasons({ reasons: [{ code: "x" }, { code: "", label: "l" }, null, "s"] }), { reasons: [] });
    assert.deepEqual(toFeedbackReasons(null), { reasons: [] });
    assert.deepEqual(toFeedbackReasons({ reasons: "x" }), { reasons: [] });
  });
});
