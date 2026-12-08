import Parser from "rss-parser";

import { logger } from "../../shared/config/logger";
import { createHttpClient } from "../../shared/infrastructure";
import type { ArticleDraft } from "../domain";

/**
 * 영문 뉴스 수집 — `external/news-api.service.ts` 에서 옮겨왔다.
 *
 * `news` 컨텍스트의 `infrastructure` 다. 이 클래스는 **도메인 타입(`ArticleDraft`)으로
 * 번역해서 돌려주는 것**이 일이고, RSS 필드 이름은 여기서 끝난다.
 *
 * CryptoPanic 은 2026-12-08 뺐다 — 가짜 토큰(`auth_token=free`)으로 불러 늘 403 이었고 기사 0건(SRV-REQ-255).
 * 다시 넣으려면 발급 키를 env 로 받고 수집 모니터 원천 줄을 같이 더한다.
 *
 * 소스 하나가 실패해도 **빈 배열**을 준다(원문 그대로). 한 곳의 장애가 회차 전체를
 * 날리지 않게 하는 것이 이 계약의 목적이다.
 *
 * 종목 태그는 달지 않는다 — 저장 직전 유스케이스가 코인 마스터 사전으로 단다(`TagCoinArticles` · `SRV-REQ-072`).
 * 옛 사전은 10개 이름에 영문명을 앞 세 글자로 잘라("Bitcoin" → `BIT`) 30일 311건이 없는 심볼로 태그됐다.
 */
class EnglishNewsFeed {
  private rssParser = new Parser();
  /** 크롤링은 배경 작업이지만 타임아웃이 없으면 회차가 끝나지 않는다. */
  private http = createHttpClient({ timeoutMs: 10_000 });

  /**
   * CoinDesk RSS 크롤링
   */
  async fetchCoinDeskRSS(): Promise<ArticleDraft[]> {
    try {
      const feed = await this.rssParser.parseURL(
        "https://www.coindesk.com/arc/outboundfeeds/rss/"
      );

      return feed.items.map((item) => ({
        title: item.title || "No title",
        content: item.contentSnippet || item.content || "",
        summary: item.contentSnippet || "",
        url: item.link || "",
        imageUrl: item.enclosure?.url || undefined,
        source: "coindesk",
        author: item.creator || "CoinDesk",
        symbols: [],
        publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
      }));
    } catch (error: any) {
      logger.error("CoinDesk RSS error:", error.message);
      return [];
    }
  }

  /**
   * Cointelegraph RSS 크롤링
   */
  async fetchCointelegraphRSS(): Promise<ArticleDraft[]> {
    try {
      const feed = await this.rssParser.parseURL(
        "https://cointelegraph.com/rss"
      );

      return feed.items.slice(0, 20).map((item) => ({
        title: item.title || "No title",
        content: item.contentSnippet || item.content || "",
        summary: item.contentSnippet || "",
        url: item.link || "",
        imageUrl: item.enclosure?.url || undefined,
        source: "cointelegraph",
        author: item.creator || "Cointelegraph",
        symbols: [],
        publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
      }));
    } catch (error: any) {
      logger.error("Cointelegraph RSS error:", error.message);
      return [];
    }
  }

  /**
   * CryptoSlate RSS 크롤링
   */
  async fetchCryptoSlateRSS(): Promise<ArticleDraft[]> {
    try {
      const feed = await this.rssParser.parseURL(
        "https://cryptoslate.com/feed/"
      );

      return feed.items.slice(0, 20).map((item) => ({
        title: item.title || "No title",
        content: item.contentSnippet || item.content || "",
        summary: item.contentSnippet || "",
        url: item.link || "",
        imageUrl: undefined,
        source: "cryptoslate",
        author: item.creator || "CryptoSlate",
        symbols: [],
        publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
      }));
    } catch (error: any) {
      logger.error("CryptoSlate RSS error:", error.message);
      return [];
    }
  }

  /**
   * 모든 뉴스 소스 통합 수집
   */
  async fetchAllNews(): Promise<ArticleDraft[]> {
    logger.info("📰 Fetching news from all sources...");

    const [coinDesk, cointelegraph, cryptoSlate] =
      await Promise.all([
        this.fetchCoinDeskRSS(),
        this.fetchCointelegraphRSS(),
        this.fetchCryptoSlateRSS(),
      ]);

    const allNews: ArticleDraft[] = [
      ...coinDesk,
      ...cointelegraph,
      ...cryptoSlate,
    ];

    logger.info(`✅ Fetched ${allNews.length} news articles`);
    return allNews;
  }
}

export const englishNewsFeed = new EnglishNewsFeed();
