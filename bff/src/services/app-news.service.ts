import { backendApi } from "./backend-api.service";
import {
  toNewsBookmarksVM,
  toNewsPreviewViewModels,
  type NewsBookmarksVM,
  type NewsPreviewVM,
  type ServerNewsArticle,
} from "./news.viewmodel";

/** 프리뷰가 한 번에 받는 기사 수의 기본값·상한 (`BFF-REQ-008`). */
const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 20;

class AppNewsService {
  /**
   * 종목 뉴스.
   *
   * 서버 ~~`/news`~~ `/market-intelligence/:symbol/news`(2026-11-12 측정 태그) 는 **공개 경로**다. 그래서 이 경로도 인증을 요구하지 않는다 —
   * 같은 패널의 차트·심리도 공개이고, 뉴스만 막으면 로그인 전 화면에서 그 블록만
   * 비어 보인다. (`BFF-REQ-008` 표는 Auth Y 로 적었다. 그 차이는 체크리스트에 남긴다.)
   */
  async listBySymbol(
    symbol: string,
    limit: number = DEFAULT_LIMIT,
  ): Promise<{ items: NewsPreviewVM[] }> {
    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), MAX_LIMIT);

    // 측정 태그(F017 단계 6)가 붙는 market 종목 뉴스로 — 같은 기사(심볼 태그 · 최신순)에 `tag` 가 더해진다. 둘 다 공개 경로
    const response = await backendApi.proxyRequest(
      "GET",
      `/market-intelligence/${encodeURIComponent(symbol.toUpperCase())}/news?limit=${safeLimit}`,
    );

    const articles: ServerNewsArticle[] =
      response.data?.data?.articles ?? [];

    return { items: toNewsPreviewViewModels(articles) };
  }

  /**
   * 북마크(`BFF-REQ-148`) — 서버 `/news/bookmark*` 그대로, 로그인 토큰으로. 저장 · 해제는 실패해도 다시 시도하지 않는다
   * (사용자가 다시 누른다). 서버 4xx(401 · 404)는 error middleware 가 status · code 를 그대로 옮긴다.
   * 이미 저장한 기사를 다시 저장하면 서버가 성공으로 답한다 — 화면은 같은 204 를 받는다
   */
  async addBookmark(token: string, newsId: string): Promise<void> {
    await backendApi.proxyAuthRequest("POST", "/news/bookmark", token, { newsId });
  }

  async removeBookmark(token: string, newsId: string): Promise<void> {
    await backendApi.proxyAuthRequest("DELETE", `/news/bookmark/${encodeURIComponent(newsId)}`, token);
  }

  async listBookmarks(token: string, paging: { page: number; limit: number }): Promise<NewsBookmarksVM> {
    const response = await backendApi.proxyAuthRequest(
      "GET",
      `/news/bookmarks?page=${paging.page}&limit=${paging.limit}`,
      token,
    );
    return toNewsBookmarksVM(response.data?.data, paging);
  }
}

export const appNewsService = new AppNewsService();
