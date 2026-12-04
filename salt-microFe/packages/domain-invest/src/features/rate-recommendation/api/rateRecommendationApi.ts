import type { JudgmentFeedbackReasons, JudgmentFeedbackRequest } from "@repo/core/coach";

import { COACH_ENDPOINTS } from "@/entities/coach";
import { apiFetch, readApiError } from "@repo/web-shared/api";
import { INVESTMENTS_BASE_URL } from "@repo/web-shared/config";

interface Envelope<T> {
  success: boolean;
  data: T;
}

/** 판단 피드백(`BFF-REQ-152`) — 이유 목록은 서버 상수, 저장은 다시 시도하지 않는다(같은 의견이 두 번 쌓인다) */
export const rateRecommendationApi = {
  reasons: async (signal?: AbortSignal): Promise<JudgmentFeedbackReasons> => {
    const response = await apiFetch(`${INVESTMENTS_BASE_URL}${COACH_ENDPOINTS.feedbackReasons}`, { signal });
    if (!response.ok) throw await readApiError(response, "judgment feedback reasons");
    return ((await response.json()) as Envelope<JudgmentFeedbackReasons>).data;
  },
  send: async (body: JudgmentFeedbackRequest): Promise<void> => {
    const response = await apiFetch(`${INVESTMENTS_BASE_URL}${COACH_ENDPOINTS.feedback}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw await readApiError(response, "judgment feedback");
  },
};
