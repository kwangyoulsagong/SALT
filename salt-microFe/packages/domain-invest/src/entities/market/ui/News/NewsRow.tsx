"use client";

import { Badge } from "@repo/ui/badge";
import { Image } from "@repo/ui/image";
import { formatRelativeTime } from "@repo/web-shared/lib";

import { useNewsAction } from "../../lib/newsAction";
import type { NewsArticleView } from "../../lib/newsArticle";
import { NEWS_MESSAGES as M } from "../../model/newsMessages";

import * as s from "./News.css";
import { NewsTagChips } from "./NewsTagChips";

/**
 * 뉴스 행 한 줄(`FE-REQ-065`) — 코인 프리뷰 · 국내 프리뷰 · 국내 상세 "오늘 소식" · 모달 아래 목록이 같이 쓴다(세 벌 → 한 벌).
 * 제목 한 줄 · 요약 두 줄(있을 때) · `출처 ・ N분 전` · 공시/시황 칩(국내) · 측정 태그 칩(F017 단계 6 — 종류를 맞힌 소식만) · 썸네일(있을 때). **행 전체가 단추** — 누르면 모달(원문 링크는 모달 안에만)
 *
 * 끼운 버튼(`NewsActionProvider` — 북마크 `FE-REQ-428`)이 있으면 줄 오른쪽 끝에 둔다. 단추 안에 단추를 둘 수 없어 그때만 줄을 한 겹 감싼다
 */
export const NewsRow = ({ article, onOpen }: { article: NewsArticleView; onOpen: (el: HTMLElement) => void }) => {
  const action = useNewsAction(article, "row");
  if (!action) return <RowButton article={article} onOpen={onOpen} className={s.row} />;
  return (
    <div className={s.rowWrap}>
      <RowButton article={article} onOpen={onOpen} className={s.rowInWrap} />
      <span className={s.rowAction}>{action}</span>
    </div>
  );
};

const RowButton = ({
  article,
  onOpen,
  className,
}: {
  article: NewsArticleView;
  onOpen: (el: HTMLElement) => void;
  className: string;
}) => (
  <button type="button" className={className} aria-label={M.openLabel(article.title)} onClick={(e) => onOpen(e.currentTarget)}>
    <span className={s.rowText}>
      <span className={s.rowTitle} title={article.title}>
        {article.title}
      </span>
      {article.summary && <span className={s.rowSummary}>{article.summary}</span>}
      <span className={s.meta}>
        <span>{M.meta(article.source, formatRelativeTime(article.publishedAt))}</span>
        {article.badge && article.badge.label !== article.source && (
          <Badge size="sm" tone={article.badge.tone}>
            {article.badge.label}
          </Badge>
        )}
      </span>
      {article.tag && <NewsTagChips tag={article.tag} />}
    </span>
    {article.imageUrl && <Image className={s.thumb} src={article.imageUrl} alt="" loading="lazy" width={72} height={60} radius={6} />}
  </button>
);
