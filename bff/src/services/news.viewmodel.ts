/**
 * 뉴스 프리뷰 뷰모델 매핑 — **순수 함수**.
 *
 * 네트워크 import 가 없다(순수 매퍼만 — 측정 태그 `news-tag.viewmodel`). 판정(무엇을 내보내고 무엇을 버리나)을 네트워크 없이
 * 검증하기 위한 조건이다 (`watchlist.viewmodel.ts` 와 같은 이유).
 */
import { toNewsTagVM, type NewsTagVM } from "./news-tag.viewmodel";

/**
 * 프리뷰 카드 한 장 (`BFF-REQ-007` FR-31~34).
 *
 * **`content`(전문)를 담지 않는다.** 카드가 쓰지 않는데 목록에 실으면 응답이
 * 기사 수만큼 커진다 (`performance-bff.md` §5).
 */
export interface NewsPreviewVM {
  id: string;
  title: string;
  summary: string | null;
  /** 없으면 `null`. **플레이스홀더 URL 을 만들지 않는다** — 화면이 판단한다 (FR-33) */
  imageUrl: string | null;
  source: string;
  url: string;
  publishedAt: string;
  /** 서버가 주면 전달하고 없으면 생략한다. **BFF 가 만들지 않는다** (FR-34) */
  viewCount?: number;
  /** 측정 태그(F017 단계 6 · `BFF-REQ-052` FR-5) — 종류를 못 맞히거나 모르는 라벨이면 null */
  tag: NewsTagVM | null;
}

export interface ServerNewsArticle {
  id: string;
  title: string;
  summary?: string | null;
  imageUrl?: string | null;
  source: string;
  url: string;
  publishedAt: string | Date;
  viewCount?: number;
  /** 서버 목록이 전문을 실어 보내면 **여기서 끊는다.** 카드로 넘어가지 않는다 */
  content?: string | null;
  /** 측정 태그 — 서버 모양 그대로 받고 `toNewsTagVM` 이 거른다 */
  tag?: unknown;
}

const toIso = (value: string | Date): string =>
  value instanceof Date ? value.toISOString() : value;

/**
 * 서버 기사 → 카드.
 *
 * 0건이면 빈 배열이다. **더미를 만들지 않는다** (FR-32) — 원문 화면은 제목에
 * 테스트 문자열(`faskdljf…`)이 박힌 상수 카드를 그리고 있었다.
 */
export const toNewsPreviewViewModels = (
  articles: readonly ServerNewsArticle[],
): NewsPreviewVM[] =>
  articles.map((article) => ({
    id: article.id,
    title: article.title,
    summary: article.summary ?? null,
    imageUrl: article.imageUrl ?? null,
    source: article.source,
    url: article.url,
    publishedAt: toIso(article.publishedAt),
    ...(typeof article.viewCount === "number"
      ? { viewCount: article.viewCount }
      : {}),
    tag: toNewsTagVM(article.tag),
  }));

/** 북마크 목록 쪽 크기 — 기본 20(`BFF-REQ-148`) · 상한 50(서버가 상한을 두지 않아 BFF 가 막는다) */
export const BOOKMARK_DEFAULT_LIMIT = 20;
export const BOOKMARK_MAX_LIMIT = 50;

/** 쪽 번호 · 크기 — 1 이상 정수만. 틀리거나 없으면 기본값(목록 화면이 오류 대신 첫 쪽을 그린다) */
export const toBookmarkPaging = (rawPage: unknown, rawLimit: unknown): { page: number; limit: number } => {
  const page = Number(rawPage);
  const limit = Number(rawLimit);
  return {
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    limit: Number.isInteger(limit) && limit >= 1 ? Math.min(limit, BOOKMARK_MAX_LIMIT) : BOOKMARK_DEFAULT_LIMIT,
  };
};

export interface NewsBookmarksVM {
  items: NewsPreviewVM[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

const count = (value: unknown): number | null =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;

/**
 * 서버 북마크 목록 → 화면. 항목은 뉴스 미리보기와 같은 모양(전문 없음 · 측정 태그는 서버가 주지 않아 null).
 * 쪽 정보는 BFF 가 보낸 쪽 번호 · 크기를 그대로 쓰고, 총수를 모르면 이번 쪽에 받은 수로 센다 — 0 을 지어내지 않는다
 */
export const toNewsBookmarksVM = (
  body: unknown,
  paging: { page: number; limit: number },
): NewsBookmarksVM => {
  const data = (body ?? {}) as { bookmarks?: unknown; pagination?: { total?: unknown } };
  const articles = Array.isArray(data.bookmarks)
    ? (data.bookmarks.filter((a) => a && typeof a === "object" && typeof (a as ServerNewsArticle).id === "string") as ServerNewsArticle[])
    : [];
  const items = toNewsPreviewViewModels(articles);
  const total = count(data.pagination?.total) ?? (paging.page - 1) * paging.limit + items.length;
  return {
    items,
    pagination: { page: paging.page, limit: paging.limit, total, totalPages: Math.ceil(total / paging.limit) },
  };
};
