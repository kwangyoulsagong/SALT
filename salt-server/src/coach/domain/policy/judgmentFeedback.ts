/**
 * 종목 판단 피드백(`SRV-REQ-250` · 화면 `FE-REQ-431`) — "도움됐어요 · 아니에요"와 아니라고 한 이유.
 *
 * 이유 목록은 서버가 정한다. 화면은 받은 순서대로 그리기만 하고, 저장 경로는 이 코드만 받는다 —
 * 목록을 바꾸면 화면이 따라 바뀌고 쌓인 기록은 코드로 센다.
 */
export const JUDGMENT_FEEDBACK_VERDICTS = ["helpful", "not_helpful"] as const;
export type JudgmentFeedbackVerdict = (typeof JUDGMENT_FEEDBACK_VERDICTS)[number];

export const JUDGMENT_FEEDBACK_REASONS = [
  { code: "wrong_direction", label: "예상과 반대로 움직였어요" },
  { code: "weak_basis", label: "근거가 부족해요" },
  { code: "hard_to_understand", label: "무슨 말인지 어려워요" },
  { code: "outdated", label: "정보가 늦어요" },
] as const;

export type JudgmentFeedbackReasonCode = (typeof JUDGMENT_FEEDBACK_REASONS)[number]["code"];

export const JUDGMENT_FEEDBACK_REASON_CODES = JUDGMENT_FEEDBACK_REASONS.map((reason) => reason.code) as [
  JudgmentFeedbackReasonCode,
  ...JudgmentFeedbackReasonCode[],
];
