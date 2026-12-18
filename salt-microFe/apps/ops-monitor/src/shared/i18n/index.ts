import type { AgoWords, DurationWords } from "@/shared/lib";

/** 도메인과 무관한 시각 · 길이 문구 */
export const AGO_WORDS: AgoWords = {
  justNow: "방금",
  minutes: (n) => `${n}분 전`,
  hours: (n) => `${n}시간 전`,
  days: (n) => `${n}일 전`,
};

export const PAST_DUE_WORDS: AgoWords = {
  justNow: "방금 지남",
  minutes: (n) => `${n}분 지남`,
  hours: (n) => `${n}시간 지남`,
  days: (n) => `${n}일 지남`,
};

export const DURATION_WORDS: DurationWords = {
  unknown: "추정 불가",
  minutes: (n) => `${n}분`,
  hours: (h, m) => (m ? `${h}시간 ${m}분` : `${h}시간`),
  days: (n) => `${n}일`,
};

export const COMMON_MESSAGES = {
  close: "닫기",
  info: "설명",
  empty: "—",
} as const;
