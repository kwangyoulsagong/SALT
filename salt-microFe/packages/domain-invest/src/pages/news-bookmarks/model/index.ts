import { privatePageMetadata } from "@repo/web-shared/config";

/**
 * 저장한 뉴스(`/investments/bookmarks`, `FE-REQ-428`) — 북마크한 코인 기사, 최근 저장 순.
 * 스켈레톤은 요약 있는 뉴스 줄 높이(100) 몇 줄
 */
export const NEWS_BOOKMARKS_PAGE_META = {
  title: "저장한 뉴스",
  blockName: "저장한 뉴스",
  blockMinHeight: 400,
} as const;

/** 목록 문구(`FE-REQ-428`). 해요체 */
export const NEWS_BOOKMARKS_MESSAGES = {
  empty: "저장한 뉴스가 없어요",
  loadFailed: "저장한 뉴스를 불러오지 못했어요",
  retry: "다시 시도",
  more: "더 보기",
  loading: "저장한 뉴스를 불러오고 있어요",
  /** 모달 아래 목록 제목 — 같은 화면의 다른 저장한 뉴스 */
  moreTitle: "다른 저장한 뉴스",
} as const;

/** 내 저장 목록 — 검색에 싣지 않는다 */
export const metadata = privatePageMetadata(NEWS_BOOKMARKS_PAGE_META.title);
