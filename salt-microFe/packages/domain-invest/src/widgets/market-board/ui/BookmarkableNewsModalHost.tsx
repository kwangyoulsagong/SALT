"use client";

import { NewsModalHost } from "@/entities/market";
import { NewsBookmarkProvider } from "@/features/toggle-news-bookmark";

/** 시세 화면 뉴스 모달 + 머리 북마크 버튼(`FE-REQ-428`) — 주소에 `?news=` 가 있을 때만 받는 청크 */
export const BookmarkableNewsModalHost = () => (
  <NewsBookmarkProvider>
    <NewsModalHost />
  </NewsBookmarkProvider>
);
