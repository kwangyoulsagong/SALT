/**
 * 판단 피드백 이유 목록(`BFF-REQ-152` · 서버 `SRV-REQ-250`) — 서버가 정한 순서 · 문구 그대로 넘긴다.
 * 코드나 문구가 문자열이 아닌 항목은 버린다(화면에 빈 칩을 그리지 않게). 지어 넣는 항목은 없다
 */
export interface CoachFeedbackReason {
  code: string;
  label: string;
}

const isReason = (value: unknown): value is CoachFeedbackReason => {
  if (typeof value !== "object" || value === null) return false;
  const { code, label } = value as Record<string, unknown>;
  return typeof code === "string" && code.length > 0 && typeof label === "string" && label.length > 0;
};

export const toFeedbackReasons = (data: unknown): { reasons: CoachFeedbackReason[] } => {
  const raw = (data as { reasons?: unknown } | null)?.reasons;
  const reasons = Array.isArray(raw) ? raw.filter(isReason).map(({ code, label }) => ({ code, label })) : [];
  return { reasons };
};
