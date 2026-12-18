import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type {
  ArticleDraft,
  ArticleRepository,
  BookmarkRepository,
  NewsFeedPort,
} from "../../domain";
import { ArticleNotFoundError, isKoreanSource } from "../../domain";
import { createNewsApplication } from "../api";

/**
 * Port 가 생겨서 **DB 없이 유스케이스를 잰다.**
 *
 * 이관 전에는 이 판정들이 전부 `prisma` 호출 뒤에 있어서 확인하려면 DB 가 필요했고,
 * DB 가 비어 있어 스냅샷이 성립하지 않았다(`SRV-REQ-006` 체크리스트 §5). 여기서
 * 검증하는 것은 **유스케이스가 정한 규칙**이지 Prisma 쿼리가 아니다.
 */

const draft = (url: string): ArticleDraft => ({
  title: `t-${url}`,
  content: "c",
  url,
  source: "coindesk",
  symbols: [],
  publishedAt: new Date("2026-09-11T00:00:00Z"),
});

const fakeArticles = (overrides: Partial<ArticleRepository> = {}) => {
  const saved = new Set<string>();
  const base: ArticleRepository = {
    findMany: async () => ({
      articles: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    }),
    findByIdAndCountView: async () => null,
    exists: async () => false,
    findHead: async () => null,
    findBySymbol: async () => [],
    findTrending: async () => [],
    countBySource: async () => [],
    saveIfNew: async (d) => {
      if (saved.has(d.url)) return false;
      saved.add(d.url);
      return true;
    },
  };
  return { ...base, ...overrides };
};

const fakeFeed = (english: ArticleDraft[], korean: ArticleDraft[]): NewsFeedPort => ({
  fetchEnglish: async () => english,
  fetchKorean: async () => korean,
});

const fakeBookmarks = (
  overrides: Partial<BookmarkRepository> = {}
): BookmarkRepository => ({
  add: async () => true,
  remove: async () => true,
  listArticles: async () => ({ articles: [], total: 0 }),
  ...overrides,
});

const COIN_NAMES = [
  { symbol: "BTC", koreanName: "비트코인", englishName: "Bitcoin" },
  { symbol: "HYPE", koreanName: "하이퍼리퀴드", englishName: "Hyperliquid" },
];

const build = (deps: {
  articles?: ArticleRepository;
  bookmarks?: BookmarkRepository;
  feed?: NewsFeedPort;
}) =>
  createNewsApplication({
    articles: deps.articles ?? fakeArticles(),
    bookmarks: deps.bookmarks ?? fakeBookmarks(),
    feed: deps.feed ?? fakeFeed([], []),
    coinNames: { coinNames: async () => COIN_NAMES },
    gap: { feed: { fetchKoreanDay: async () => ({ items: [], failed: 0 }) }, ledger: { lastKoreanFetchedAt: async () => null } },
    body: {
      search: { enabled: false, search: async () => [] },
      pages: { paragraphs: async () => [] },
      bodies: { find: async () => null, save: async () => {} },
    },
    // AI 경로 본문(SRV-REQ-058)은 이 파일이 보지 않는다 — collectAiBodies.test.ts
    aiBody: {
      outlets: [],
      titles: { recentTitles: async () => [] },
      feeds: { fetchFeed: async () => ({ status: "not_modified" }), fetchRobots: async () => ({ status: 404, body: "" }) },
      pages: { paragraphs: async () => [] },
      sources: {} as never,
      bodies: {} as never,
    },
    dart: { port: null, universe: { codes: async () => [] } },
  });

describe("CrawlNews", () => {
  it("이미 있는 URL 은 skipped 로 센다", async () => {
    const { useCases } = build({
      feed: fakeFeed([draft("a"), draft("a")], [draft("b")]),
    });

    const result = await useCases.crawlNews.execute();

    assert.deepEqual(result, {
      savedCount: 2,
      skippedCount: 1,
      total: 3,
      english: 2,
      korean: 1,
    });
  });

  /**
   * 한 건의 저장 실패는 **저장도 스킵도 아니다.** 두 수의 합이 `total` 보다 작으면
   * 그 차이가 실패 건수라는 것이 원문의 계약이고, 이관하면서 유지했다.
   */
  it("한 건이 던져도 회차가 멈추지 않고, 그 건은 어느 쪽으로도 세지 않는다", async () => {
    const articles = fakeArticles({
      saveIfNew: async (d) => {
        if (d.url === "boom") throw new Error("db down");
        return true;
      },
    });

    const { useCases } = build({
      articles,
      feed: fakeFeed([draft("a"), draft("boom"), draft("c")], []),
    });

    const result = await useCases.crawlNews.execute();

    assert.equal(result.savedCount, 2);
    assert.equal(result.skippedCount, 0);
    assert.equal(result.total, 3);
  });
});

describe("CrawlNews — 종목 태그는 저장 직전 코인 마스터 사전으로(SRV-REQ-072)", () => {
  it("수집기가 준 태그는 버리고 제목 · 요약으로 다시 단다 — 마스터에 없는 대문자 낱말(ETF)은 태그가 아니다", async () => {
    const saved: ArticleDraft[] = [];
    const articles = fakeArticles({
      saveIfNew: async (d) => {
        saved.push(d);
        return true;
      },
    });
    const { useCases } = build({
      articles,
      feed: fakeFeed(
        [{ ...draft("en"), title: "Hyperliquid volume jumps", summary: "ETF talk", symbols: ["BIT"] }],
        [{ ...draft("ko"), title: "비트코인 ETF 승인 기대", source: "GoogleNews(비트코인)", symbols: ["ETF"] }]
      ),
    });

    await useCases.crawlNews.execute();

    assert.deepEqual(saved.map((d) => [d.url, d.symbols]), [["en", ["HYPE"]], ["ko", ["BTC"]]]);
  });
});

describe("GetArticle", () => {
  it("없으면 ArticleNotFoundError 를 던지고 메시지는 원문 그대로다", async () => {
    const { useCases } = build({});

    await assert.rejects(() => useCases.getArticle.execute("nope"), (error: unknown) => {
      assert.ok(error instanceof ArticleNotFoundError);
      assert.equal(error.message, "News article not found");
      assert.equal(error.kind, "NOT_FOUND");
      return true;
    });
  });
});

describe("BookmarkArticle", () => {
  it("이미 담은 기사는 실패가 아니라 아무 일도 일어나지 않는다", async () => {
    const { useCases } = build({
      articles: fakeArticles({ exists: async () => true }),
      bookmarks: fakeBookmarks({ add: async () => false }),
    });

    assert.deepEqual(await useCases.bookmarkArticle.execute("u1", "n1"), {
      message: "Already bookmarked",
    });
  });

  /** 동시 저장(더블 클릭) — 둘 다 넣기를 부르고 하나만 들어간다. 어느 쪽도 던지지 않는다(2026-12-03 `BFF-REQ-148`) */
  it("같은 기사를 동시에 담아도 하나만 새로 담기고 둘 다 성공이다", async () => {
    const rows = new Set<string>();
    const { useCases } = build({
      articles: fakeArticles({ exists: async () => true }),
      bookmarks: fakeBookmarks({
        add: async (userId, newsId) => {
          await new Promise((r) => setImmediate(r));
          const key = `${userId}:${newsId}`;
          if (rows.has(key)) return false;
          rows.add(key);
          return true;
        },
      }),
    });

    const results = await Promise.all([
      useCases.bookmarkArticle.execute("u1", "n1"),
      useCases.bookmarkArticle.execute("u1", "n1"),
    ]);
    assert.deepEqual(results.map((r) => r.message).sort(), ["Already bookmarked", "Bookmark added successfully"]);
    assert.equal(rows.size, 1);
  });

  it("새로 담으면 추가 문구", async () => {
    const { useCases } = build({ articles: fakeArticles({ exists: async () => true }) });
    assert.deepEqual(await useCases.bookmarkArticle.execute("u1", "n1"), { message: "Bookmark added successfully" });
  });

  it("기사가 없으면 북마크를 만들지 않는다", async () => {
    const { useCases } = build({
      articles: fakeArticles({ exists: async () => false }),
    });

    await assert.rejects(
      () => useCases.bookmarkArticle.execute("u1", "n1"),
      ArticleNotFoundError
    );
  });
});

describe("RemoveBookmark", () => {
  it("지워진 행이 없으면 BookmarkNotFoundError 다", async () => {
    const { useCases } = build({
      bookmarks: fakeBookmarks({ remove: async () => false }),
    });

    await assert.rejects(() => useCases.removeBookmark.execute("u1", "n1"), {
      message: "Bookmark not found",
    });
  });
});

describe("ListNewsSources", () => {
  /**
   * **이 테스트가 한 번 값을 바꿨다 (2026-09-18).**
   *
   * 3단계에서는 "`GoogleNews(비트코인)` 이 한글로 분류되지 **않는다**"를 고정했다 —
   * 그게 당시의 실제 동작이었고, 고치는 것은 이관이 아니라 기능 변경이었다.
   *
   * 미충족 항목(`SRV-REQ-006` 체크리스트 §9-10)을 닫으면서 분류가 접두사를 알게 했고,
   * **이 테스트가 그 변경을 한 번 걸러 주었다.** 특성화 테스트가 하는 일이 이것이다.
   */
  it("수집기가 저장하는 `GoogleNews(키워드)` 를 한글로 분류한다", async () => {
    const { useCases } = build({
      articles: fakeArticles({
        countBySource: async () => [
          { source: "GoogleNews(비트코인)", _count: { source: 12 } },
          { source: "coindesk", _count: { source: 5 } },
          { source: "토큰포스트", _count: { source: 1 } },
        ],
      }),
    });

    const result = await useCases.listNewsSources.execute();

    assert.deepEqual(
      result.korean.map((s) => s.source),
      ["GoogleNews(비트코인)", "토큰포스트"]
    );
    assert.deepEqual(
      result.english.map((s) => s.source),
      ["coindesk"]
    );
    assert.equal(isKoreanSource("GoogleNews(비트코인)"), true);
  });
});

describe("공개 API", () => {
  it("심볼을 대문자로 정규화해서 넘긴다", async () => {
    let received = "";
    const { api } = build({
      articles: fakeArticles({
        findBySymbol: async (symbol) => {
          received = symbol;
          return [];
        },
      }),
    });

    await api.findArticlesBySymbol("btc");

    assert.equal(received, "BTC");
  });
});

describe("symbolsWithAllowedSource(SRV-REQ-261) — 켜진 매체 제목 ∪ DART 공시 목록", () => {
  const make = (titled: string[], filed: string[], seen: { titled?: readonly string[]; filed?: readonly string[] }) =>
    createNewsApplication({
      articles: fakeArticles(),
      bookmarks: fakeBookmarks(),
      feed: fakeFeed([], []),
      coinNames: { coinNames: async () => COIN_NAMES },
      gap: { feed: { fetchKoreanDay: async () => ({ items: [], failed: 0 }) }, ledger: { lastKoreanFetchedAt: async () => null } },
      body: { search: { enabled: false, search: async () => [] }, pages: { paragraphs: async () => [] }, bodies: { find: async () => null, save: async () => {} } },
      aiBody: {
        outlets: [],
        titles: { recentTitles: async () => [] },
        feeds: { fetchFeed: async () => ({ status: "not_modified" }), fetchRobots: async () => ({ status: 404, body: "" }) },
        pages: { paragraphs: async () => [] },
        sources: {} as never,
        bodies: { symbolsWithAllowedTitle: async (s: readonly string[]) => ((seen.titled = s), titled) } as never,
      },
      dart: { port: null, universe: { codes: async () => [] }, filings: { codesWithFilings: async (c: readonly string[]) => ((seen.filed = c), filed) } } as never,
    } as never).api;

  it("둘을 합치고 겹침은 한 번 · 공시는 6자리 코드만 묻는다", async () => {
    const seen: { titled?: readonly string[]; filed?: readonly string[] } = {};
    const got = await make(["BTC", "005930"], ["005930", "000660"], seen).symbolsWithAllowedSource(["BTC", "LPT", "005930", "000660"], new Date());
    assert.deepEqual([...got].sort(), ["000660", "005930", "BTC"]);
    assert.deepEqual(seen.filed, ["005930", "000660"]);
  });
  it("코인만이면 공시 쿼리 0 · 빈 입력이면 쿼리 0", async () => {
    const seen: { titled?: readonly string[]; filed?: readonly string[] } = {};
    const api = make([], [], seen);
    assert.deepEqual(await api.symbolsWithAllowedSource(["LPT"], new Date()), []);
    assert.equal(seen.filed, undefined);
    const seen2: { titled?: readonly string[]; filed?: readonly string[] } = {};
    assert.deepEqual(await make([], [], seen2).symbolsWithAllowedSource([], new Date()), []);
    assert.equal(seen2.titled, undefined);
  });
});
