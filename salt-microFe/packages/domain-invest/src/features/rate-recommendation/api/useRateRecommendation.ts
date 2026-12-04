"use client";

import type { JudgmentFeedbackRequest } from "@repo/core/coach";
import { useMutation, useQuery } from "@tanstack/react-query";

import { coachQueryKeys } from "@/entities/coach";

import { rateRecommendationApi } from "./rateRecommendationApi";

/** "아니에요" 이유 목록 — 누른 뒤에만 부른다(`enabled`). 서버 상수라 화면에 있는 동안 다시 받지 않는다 */
export const useJudgmentFeedbackReasons = (enabled: boolean) =>
  useQuery({
    queryKey: coachQueryKeys.feedbackReasons(),
    queryFn: ({ signal }) => rateRecommendationApi.reasons(signal),
    enabled,
    staleTime: Infinity,
  });

/** 판단 피드백 저장 — 쌓는 기록이라 캐시를 고칠 것이 없다. 실패하면 다시 누를 수 있게 둔다 */
export const useSendJudgmentFeedback = () =>
  useMutation<void, Error, JudgmentFeedbackRequest>({ mutationFn: rateRecommendationApi.send });
