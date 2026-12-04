/**
 * 종목 판단 피드백(`FE-REQ-431` · `BFF-REQ-152` · `SRV-REQ-250`).
 *
 * 이유 목록은 서버가 정한 순서 · 문구 그대로다 — 화면은 받은 만큼 그린다. 저장은 `verdict` 와 `reason` 코드만 보낸다
 */
export type JudgmentFeedbackVerdict = "helpful" | "not_helpful";

/** `GET /api/app/ai-coach/feedback/reasons` 의 한 항목 */
export interface JudgmentFeedbackReason {
  code: string;
  label: string;
}

export interface JudgmentFeedbackReasons {
  reasons: JudgmentFeedbackReason[];
}

/** `POST /api/app/ai-coach/feedback` 본문 — 판단 피드백 모양. `reason` 은 `not_helpful` 일 때만 */
export interface JudgmentFeedbackRequest {
  symbol: string;
  mode: "scalp" | "long_term";
  verdict: JudgmentFeedbackVerdict;
  reason?: string;
}
