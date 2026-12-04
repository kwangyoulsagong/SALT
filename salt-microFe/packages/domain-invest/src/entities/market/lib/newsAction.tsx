"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { NewsArticleView } from "./newsArticle";

/** 버튼이 놓이는 곳 — 뉴스 줄 오른쪽 끝 · 뉴스 모달 머리 */
export type NewsActionPlace = "row" | "modal";
type RenderNewsAction = (article: NewsArticleView, place: NewsActionPlace) => ReactNode;

const NewsActionContext = createContext<RenderNewsAction | null>(null);

/**
 * 뉴스 줄 · 모달에 기능 버튼을 끼우는 자리(`FE-REQ-428` 북마크). 엔티티는 기능을 import 할 수 없어(`fsd-entities.md`)
 * 위 레이어(위젯 · 페이지)가 이 공급자로 무엇을 그릴지 넘긴다. 공급자가 없으면 아무것도 그리지 않는다
 */
export const NewsActionProvider = ({ render, children }: { render: RenderNewsAction; children: ReactNode }) => (
  <NewsActionContext.Provider value={render}>{children}</NewsActionContext.Provider>
);

export const useNewsAction = (article: NewsArticleView, place: NewsActionPlace): ReactNode => {
  const render = useContext(NewsActionContext);
  return render ? render(article, place) : null;
};
