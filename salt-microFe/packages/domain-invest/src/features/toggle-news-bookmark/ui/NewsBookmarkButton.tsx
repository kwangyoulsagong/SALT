"use client";

import { IconButton } from "@repo/ui/iconButton";
import { StatusToast } from "@repo/ui/statusToast";
import { Bookmark } from "lucide-react";
import { useState } from "react";

import { useBookmarkedNewsIds, type NewsArticleView } from "@/entities/market";
import { useHasSession } from "@repo/web-shared/api";

import { useToggleNewsBookmark } from "../api/useToggleNewsBookmark";
import { NEWS_BOOKMARK_MESSAGES as M } from "../model/messages";
import * as s from "./newsBookmarkButton.css";

/** 저장할 수 있는 기사 — BFF 가 코인 기사 id(uuid)만 받는다(`BFF-REQ-148`). 국내 제목 · 공시는 버튼을 그리지 않는다 */
export const canBookmarkNews = (article: NewsArticleView): boolean => article.bodyRef?.kind === "coin";

/**
 * 뉴스 북마크 버튼(`FE-REQ-428`) — 빈 아이콘(저장 안 함) · 채운 아이콘(저장함). 로그인하지 않았으면(모를 때도) 그리지 않는다.
 * 실패하면 아이콘이 누르기 전으로 돌아가고 버튼 위에 알림이 한 번 뜬다
 */
export const NewsBookmarkButton = ({ article }: { article: NewsArticleView }) => {
  const signedIn = useHasSession();
  const ids = useBookmarkedNewsIds();
  const toggle = useToggleNewsBookmark();
  const [failure, setFailure] = useState<{ at: number; message: string } | null>(null);

  if (signedIn !== true) return null;
  const saved = ids.data?.includes(article.id) ?? false;

  return (
    <span className={s.anchor}>
      <IconButton
        icon={<Bookmark aria-hidden size={20} fill={saved ? "currentColor" : "none"} className={s.icon[saved ? "on" : "off"]} />}
        label={saved ? M.remove(article.title) : M.add(article.title)}
        aria-pressed={saved}
        // 저장 여부를 받기 전에는 누르지 않는다 — 모르는 채 누르면 저장한 기사를 다시 저장하려 든다
        disabled={ids.isPending || toggle.isPending}
        onClick={() =>
          toggle.mutate(
            { id: article.id, saved },
            { onError: () => setFailure({ at: Date.now(), message: saved ? M.removeFailed : M.addFailed }) },
          )
        }
      />
      <StatusToast trigger={failure?.at ?? null} kind="error">
        {failure?.message}
      </StatusToast>
    </span>
  );
};
