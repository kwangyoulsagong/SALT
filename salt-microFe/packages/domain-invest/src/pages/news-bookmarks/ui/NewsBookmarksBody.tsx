"use client";

// 클라이언트 잎: 저장한 뉴스 조회 · 더 보기 · 모달(주소 `?news=`)이 브라우저 쪽이다.
import { Button } from "@repo/ui/button";
import { EmptyState } from "@repo/ui/emptyState";
import { StatusGraphic } from "@repo/ui/statusGraphic";

import { coinNewsToView, NewsModal, NewsRow, useNewsBookmarkPages, useNewsModal } from "@/entities/market";
import { NewsBookmarkProvider } from "@/features/toggle-news-bookmark";
import { BlockSkeleton, SignInRequired } from "@repo/web-shared/ui";

import { NEWS_BOOKMARKS_MESSAGES as M, NEWS_BOOKMARKS_PAGE_META as META } from "../model";
import * as s from "./NewsBookmarksBody.css";

/** 모달 아래 "다른 저장한 뉴스" 수 */
const MORE_IN_MODAL = 5;

const List = () => {
  const list = useNewsBookmarkPages();
  const modal = useNewsModal();

  if (list.isError && !list.data) {
    return (
      <EmptyState
        icon={<StatusGraphic kind="error" />}
        tone="error"
        title={M.loadFailed}
        action={
          <Button size="sm" variant="ghost" onClick={() => void list.refetch()}>
            {M.retry}
          </Button>
        }
      />
    );
  }
  // 로그인 판정 전 · 첫 쪽 받는 중 — 빈칸 대신 줄 높이 자리표시
  if (!list.data) return <BlockSkeleton name={M.loading} minHeight={META.blockMinHeight} lines={4} />;

  // 관련 종목 칩은 그리지 않는다 — 저장 목록 응답에 기사를 부른 종목이 없다(`BFF-REQ-148`)
  const views = list.data.pages.flatMap((page) => page.items).map((n) => ({ ...coinNewsToView(n, "", ""), related: [] }));
  if (views.length === 0 && !list.hasNextPage) {
    return <EmptyState icon={<StatusGraphic kind="empty" />} title={M.empty} />;
  }
  const open = views.find((v) => v.id === modal.openId) ?? null;

  return (
    <>
      <div className={s.list}>
        {views.map((v) => (
          <NewsRow key={v.id} article={v} onOpen={(el) => modal.open(v.id, el)} />
        ))}
      </div>
      {list.hasNextPage ? (
        <div className={s.footer}>
          <Button size="sm" variant="ghost" loading={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
            {M.more}
          </Button>
          {list.isFetchNextPageError ? <p role="status">{M.loadFailed}</p> : null}
        </div>
      ) : null}
      <NewsModal
        article={open}
        more={views.filter((v) => v.id !== open?.id).slice(0, MORE_IN_MODAL)}
        moreTitle={M.moreTitle}
        onSelect={modal.select}
        onClose={modal.close}
      />
    </>
  );
};

/**
 * 저장한 뉴스 목록(`FE-REQ-428`) — 뉴스 줄과 같은 모양 · 최근 저장 순 · 다음 쪽이 있으면 아래 "더 보기". 줄 · 모달에 북마크 버튼.
 * 로그인 없이 오면 로그인 가림막 — 저장은 사람 칸. 여기서 해제한 기사는 서버 값으로 다시 받을 때 목록에서 빠진다
 */
export const NewsBookmarksBody = () => (
  <SignInRequired what={META.title} minHeight={META.blockMinHeight}>
    <NewsBookmarkProvider>
      <List />
    </NewsBookmarkProvider>
  </SignInRequired>
);
