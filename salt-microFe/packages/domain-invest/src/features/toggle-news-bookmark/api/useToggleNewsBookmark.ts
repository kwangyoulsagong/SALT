"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { marketQueryKeys, newsBookmarkIdsKey } from "@/entities/market";

import { toggleNewsBookmarkApi } from "./toggleNewsBookmarkApi";

export interface ToggleNewsBookmarkTarget {
  id: string;
  /** 지금 저장돼 있나 — 참이면 해제, 거짓이면 저장 */
  saved: boolean;
}

/**
 * 북마크 토글(`FE-REQ-428`). 저장 여부는 금액이 아니라 **낙관적으로** 바꾼다(`fsd-features.md`) — 누르자마자 아이콘이 바뀌고,
 * 실패하면 저장한 id 모음을 누르기 전으로 되돌린다. 끝나면 저장한 뉴스 뿌리를 무효화해 목록 쪽도 서버 값으로 맞춘다
 */
export const useToggleNewsBookmark = () => {
  const queryClient = useQueryClient();
  return useMutation<void, Error, ToggleNewsBookmarkTarget, { previous: string[] | undefined }>({
    mutationFn: ({ id, saved }) => (saved ? toggleNewsBookmarkApi.remove(id) : toggleNewsBookmarkApi.add(id)),
    onMutate: async ({ id, saved }) => {
      await queryClient.cancelQueries({ queryKey: newsBookmarkIdsKey });
      const previous = queryClient.getQueryData<string[]>(newsBookmarkIdsKey);
      queryClient.setQueryData<string[]>(newsBookmarkIdsKey, (ids = []) =>
        saved ? ids.filter((x) => x !== id) : [id, ...ids.filter((x) => x !== id)],
      );
      return { previous };
    },
    onError: (_error, _target, context) => {
      queryClient.setQueryData(newsBookmarkIdsKey, context?.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: marketQueryKeys.newsBookmarks }),
  });
};
