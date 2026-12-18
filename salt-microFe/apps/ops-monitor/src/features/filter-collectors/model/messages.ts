import { ViewMode } from "./filter";

export const FILTER_MESSAGES = {
  searchLabel: "수집기 찾기",
  searchPlaceholder: "수집기 찾기",
  shortcutHint: "/",
  viewLabel: "보기",
  views: [
    { value: ViewMode.All, label: "전체" },
    { value: ViewMode.Problems, label: "문제만" },
  ],
} as const;
