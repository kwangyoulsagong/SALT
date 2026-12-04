"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import { useHasSession } from "@repo/web-shared/api";

import {
  NEWS_BOOKMARK_ID_MAX_PAGES,
  NEWS_BOOKMARK_ID_PAGE_SIZE,
  NEWS_BOOKMARK_PAGE_SIZE,
} from "../model/newsMessages";
import { marketApi } from "./marketApi";
import { marketQueryKeys } from "./queryKeys";

/** 저장한 기사 id 모음의 쿼리 키 — 저장 · 해제가 낙관적으로 고친다(`features/toggle-news-bookmark`) */
export const newsBookmarkIdsKey = [...marketQueryKeys.newsBookmarks, "ids"] as const;
const newsBookmarkPagesKey = [...marketQueryKeys.newsBookmarks, "pages"] as const;

/**
 * 저장한 뉴스 목록(`FE-REQ-428`) — 최근 저장 순, "더 보기"로 다음 쪽. 로그인했을 때만 부른다(안 했으면 401 이 아니라 상태다)
 */
export const useNewsBookmarkPages = () => {
  const signedIn = useHasSession();
  return useInfiniteQuery({
    queryKey: newsBookmarkPagesKey,
    queryFn: ({ pageParam, signal }) => marketApi.newsBookmarks(pageParam, NEWS_BOOKMARK_PAGE_SIZE, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined),
    enabled: signedIn === true,
  });
};

/**
 * 저장한 기사 id 전부 — 뉴스 줄 · 모달의 북마크 버튼이 채운 아이콘인지 고른다(`FE-REQ-428`).
 * 미리보기 응답에 저장 여부가 없어 목록을 끝까지 받아 모은다. 쪽 수 상한은 `NEWS_BOOKMARK_ID_MAX_PAGES`
 */
export const useBookmarkedNewsIds = () => {
  const signedIn = useHasSession();
  return useQuery({
    queryKey: newsBookmarkIdsKey,
    queryFn: async ({ signal }): Promise<string[]> => {
      const ids: string[] = [];
      for (let page = 1; page <= NEWS_BOOKMARK_ID_MAX_PAGES; page += 1) {
        const res = await marketApi.newsBookmarks(page, NEWS_BOOKMARK_ID_PAGE_SIZE, signal);
        ids.push(...res.items.map((item) => item.id));
        if (page >= res.pagination.totalPages || res.items.length === 0) break;
      }
      return ids;
    },
    enabled: signedIn === true,
    staleTime: 5 * 60_000,
  });
};
