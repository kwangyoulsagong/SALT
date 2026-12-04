"use client";

import { useCallback, type ReactNode } from "react";

import { NewsActionProvider, type NewsArticleView } from "@/entities/market";
import { useHasSession } from "@repo/web-shared/api";

import { canBookmarkNews, NewsBookmarkButton } from "./NewsBookmarkButton";

/**
 * 안에 있는 뉴스 줄 · 모달에 북마크 버튼을 끼운다(`FE-REQ-428`) — 시세 화면 · 검색 모달 · 저장한 뉴스 화면이 감싼다.
 * 로그인 판정을 여기서 한다 — 버튼 안에서만 하면 게스트도 줄이 "버튼 있는 모양"(감싼 줄 + 빈 칸)이 됐다
 */
export const NewsBookmarkProvider = ({ children }: { children: ReactNode }) => {
  const signedIn = useHasSession();
  const render = useCallback(
    (article: NewsArticleView) => (signedIn === true && canBookmarkNews(article) ? <NewsBookmarkButton article={article} /> : null),
    [signedIn],
  );
  return <NewsActionProvider render={render}>{children}</NewsActionProvider>;
};
