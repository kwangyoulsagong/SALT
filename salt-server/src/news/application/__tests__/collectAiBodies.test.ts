import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type {
  AiBodyDue,
  AiBodyLink,
  AiBodyStatus,
  AiBodyStore,
  AiSourceStore,
  AiTitle,
  OfficialItem,
  OfficialSourceDef,
  OutletDef,
  OutletFeedPort,
  OutletRow,
  RobotsSnapshot,
  RssItem,
} from "../../domain";
import { CollectAiBodies } from "../CollectAiBodies";

/** SRV-REQ-058 FR-1~5 — 한 회차가 매체 판정 · RSS · 잇기 · 받기 · 지우기를 순서대로, 실패는 그 단위만 건너뛴다 */

const NOW = new Date("2026-11-13T01:00:00Z");
const ok = (id: string, over: Partial<OutletDef> = {}): OutletDef => ({
  id, name: id, market: "kr", aliases: [id], feeds: [`https://${id}.example/rss`], via: "rss_direct",
  terms: { verdict: "ok", note: "테스트 매체 메모", checkedOn: "2026-11-14" }, ...over,
});

const harness = (opts: {
  outlets: OutletDef[];
  titles: AiTitle[];
  robots?: Record<string, RobotsSnapshot>;
  feed?: (url: string) => Array<{ title: string; url: string; publishedAt: Date }> | "fail";
  page?: (url: string) => string[] | "fail";
  /** 저장된 robots — 회차가 덮으면 바뀐다 */
  saved?: Map<string, { snapshot: RobotsSnapshot; fetchedAt: Date }>;
  clock?: () => Date;
}) => {
  const rows = new Map<string, { status: AiBodyStatus; link: AiBodyLink; attempts: number; paragraphs?: string[] }>();
  const items: RssItem[] = [];
  let synced: OutletRow[] = [];
  const pageCalls: string[] = [];
  const robotsCalls: string[] = [];
  const sources: AiSourceStore = {
    syncOutlets: async (r) => void (synced = r),
    enabledOutletIds: async () => new Set(synced.filter((r) => r.enabled).map((r) => r.id)),
    robots: async (o) => opts.saved?.get(o) ?? null,
    saveRobots: async (o, snapshot, at) => void opts.saved?.set(o, { snapshot, fetchedAt: at }),
    feedState: async () => null,
    saveFeedState: async () => {},
    saveItems: async (xs) => (items.push(...xs), xs.length),
    recentItems: async (ids) => items.filter((i) => ids.includes(i.outletId)),
    pruneItems: async () => 0,
  };
  const bodies: AiBodyStore = {
    statuses: async (keys) => new Map(keys.filter((k) => rows.has(k)).map((k) => [k, rows.get(k)!.status])),
    saveLinks: async (links) => {
      for (const l of links) {
        const cur = rows.get(l.key);
        if (!cur || cur.status === "unmatched" || cur.status === "blocked") rows.set(l.key, { status: l.status, link: l, attempts: 0 });
      }
    },
    dueForFetch: async (limit) =>
      [...rows.values()]
        .filter((r) => r.status === "pending" && r.link.itemUrl && r.link.outletId)
        .slice(0, limit)
        .map((r): AiBodyDue => ({ key: r.link.key, outletId: r.link.outletId!, itemUrl: r.link.itemUrl!, title: r.link.title, attempts: r.attempts })),
    saveFetched: async (key, result) => {
      const r = rows.get(key)!;
      r.status = result.status;
      if (result.status === "ok") r.paragraphs = result.paragraphs;
      if (result.status === "failed") r.attempts = result.attempts;
    },
    pendingExtraction: async () => [],
    saveDisclosures: async () => 0,
    markExtraction: async () => {},
    purgeParagraphs: async () => 0,
  };
  const feeds: OutletFeedPort = {
    fetchFeed: async (url) => {
      const r = opts.feed?.(url) ?? [];
      if (r === "fail") throw new Error("down");
      return { status: "ok", items: r, etag: null, lastModified: null };
    },
    fetchRobots: async (origin) => (robotsCalls.push(origin), opts.robots?.[origin] ?? { status: 404, body: "" }),
  };
  const pages = {
    paragraphs: async (url: string) => {
      pageCalls.push(url);
      const r = opts.page?.(url) ?? ["본문 첫 문단은 충분히 긴 문장으로 끝납니다. 회사는 3분기 영업이익이 182% 늘었다고 밝혔다."];
      if (r === "fail") throw new Error("timeout");
      return r;
    },
  };
  const uc = new CollectAiBodies({ outlets: opts.outlets, titles: { recentTitles: async () => opts.titles }, feeds, pages, sources, bodies }, opts.clock ?? (() => NOW), async () => {});
  return { uc, rows, pageCalls, robotsCalls, synced: () => synced };
};

const t = (key: string, title: string, outletName: string, over: Partial<AiTitle> = {}): AiTitle => ({
  key, market: "kr", title, publishedAt: new Date(NOW.getTime() - 10 * 60_000), outletName, directUrl: null, symbols: ["000001"], ...over,
});

describe("CollectAiBodies", () => {
  it("약관 ok + robots 허락 매체만 켜고, 그 RSS 로 이은 기사를 받는다", async () => {
    const h = harness({
      outlets: [ok("a"), ok("b", { terms: { verdict: "blocks", note: "약관 금지", checkedOn: "2026-11-14" } })],
      titles: [t("kr:1", "가나다 회사 3분기 영업이익 증가", "a"), t("kr:2", "라마바 회사 대표 사임", "b")],
      feed: () => [{ title: "가나다 회사 3분기 영업이익 증가", url: "https://a.example/n/1", publishedAt: NOW }],
    });
    const tick = await h.uc.execute();
    assert.deepEqual(h.synced().map((r) => [r.id, r.enabled]), [["a", true], ["b", false]]);
    assert.equal(h.rows.get("kr:1")?.status, "ok");
    assert.equal(h.rows.get("kr:2")?.status, "blocked");
    assert.deepEqual(h.pageCalls, ["https://a.example/n/1"]);
    assert.equal(tick.fetched.ok, 1);
  });

  it("약관이 막은 매체는 원장 주소가 곧 원문(코인 영문)이어도 꺼진다", async () => {
    const h = harness({
      outlets: [ok("ct", { feeds: [], directSources: ["ct"], via: "coin_rss", terms: { verdict: "blocks", note: "약관 금지", checkedOn: "2026-11-14" } })],
      titles: [t("coin:1", "Bitcoin ETF outflows", "ct", { market: "coin", directUrl: "https://ct.example/a" })],
    });
    await h.uc.execute();
    assert.equal(h.synced()[0]?.enabled, false);
    assert.equal(h.rows.get("coin:1")?.status, "blocked");
    assert.deepEqual(h.pageCalls, []);
  });

  it("robots 가 AI 봇을 막은 매체는 꺼지고 페이지를 받지 않는다", async () => {
    const h = harness({
      outlets: [ok("a")],
      titles: [t("kr:1", "가나다 회사 3분기 영업이익 증가", "a")],
      robots: { "https://a.example": { status: 200, body: "User-agent: ClaudeBot\nDisallow: /" } },
      feed: () => [{ title: "가나다 회사 3분기 영업이익 증가", url: "https://a.example/n/1", publishedAt: NOW }],
    });
    await h.uc.execute();
    assert.equal(h.synced()[0]?.robotsVerdict, "blocked_ai");
    assert.equal(h.rows.get("kr:1")?.status, "blocked");
    assert.deepEqual(h.pageCalls, []);
  });

  it("RSS 는 허락이어도 기사 주소의 origin robots 가 막으면 받지 않는다", async () => {
    const h = harness({
      outlets: [ok("a")],
      titles: [t("kr:1", "가나다 회사 3분기 영업이익 증가", "a")],
      robots: { "https://news.a.example": { status: 200, body: "User-agent: *\nDisallow: /" } },
      feed: () => [{ title: "가나다 회사 3분기 영업이익 증가", url: "https://news.a.example/n/1", publishedAt: NOW }],
    });
    const tick = await h.uc.execute();
    assert.equal(h.rows.get("kr:1")?.status, "robots_blocked");
    assert.equal(tick.fetched.robotsBlocked, 1);
    assert.deepEqual(h.pageCalls, []);
  });

  it("RSS 하나가 죽어도 다른 매체는 이어 간다 · 받기 실패는 재시도 표시", async () => {
    const h = harness({
      outlets: [ok("a"), ok("b")],
      titles: [t("kr:1", "가나다 회사 3분기 영업이익 증가", "a"), t("kr:2", "라마바 회사 대표 사임 발표", "b")],
      feed: (url) => (url.includes("a.example") ? "fail" : [{ title: "라마바 회사 대표 사임 발표", url: "https://b.example/n/2", publishedAt: NOW }]),
      page: () => "fail",
    });
    const tick = await h.uc.execute();
    assert.equal(tick.feeds.failed, 1);
    assert.equal(h.rows.get("kr:1")?.status, "unmatched");
    assert.deepEqual([h.rows.get("kr:2")?.status, h.rows.get("kr:2")?.attempts], ["failed", 1]);
  });

  it("본문이 없으면 empty · 이미 받은 행은 다음 회차에 다시 받지 않는다", async () => {
    const h = harness({
      outlets: [ok("a")],
      titles: [t("kr:1", "가나다 회사 3분기 영업이익 증가", "a")],
      feed: () => [{ title: "가나다 회사 3분기 영업이익 증가", url: "https://a.example/n/1", publishedAt: NOW }],
      page: () => ["짧음"],
    });
    await h.uc.execute();
    assert.equal(h.rows.get("kr:1")?.status, "empty");
    await h.uc.execute();
    assert.equal(h.pageCalls.length, 1);
  });

  describe("robots 를 못 받으면(SRV-REQ-273) — 한 번 실패로 매체를 하루 끄지 않는다", () => {
    const H = 3_600_000;
    const down = { "https://a.example": { status: 0, body: "" } };
    const good = { status: 200, body: "User-agent: *\nAllow: /" };
    const run = async (saved: { snapshot: RobotsSnapshot; ageH: number } | null, robots: Record<string, RobotsSnapshot> = down) => {
      const map = new Map(saved ? [["https://a.example", { snapshot: saved.snapshot, fetchedAt: new Date(NOW.getTime() - saved.ageH * H) }]] : []);
      const h = harness({ outlets: [ok("a")], titles: [], robots, saved: map });
      await h.uc.execute();
      return { on: h.synced()[0]!.enabled, asked: h.robotsCalls.length, stored: map.get("https://a.example")?.snapshot.status, h };
    };
    const cases: Array<[string, Parameters<typeof run>, [boolean, number, number | undefined]]> = [
      ["하루 안 저장본 — 묻지 않는다", [{ snapshot: good, ageH: 23 }], [true, 0, 200]],
      ["하루 지남 · 못 받음 — 마지막 규칙으로 켜 두고 덮지 않는다", [{ snapshot: good, ageH: 25 }], [true, 1, 200]],
      ["이레 지남 · 못 받음 — 막는다", [{ snapshot: good, ageH: 169 }], [false, 1, 0]],
      ["저장본 없음 · 못 받음 — 막는다", [null], [false, 1, 0]],
      ["못 받은 저장본 20분 — 아직 묻지 않는다", [{ snapshot: { status: 503, body: "" }, ageH: 1 / 3 }], [false, 0, 503]],
      ["못 받은 저장본 40분 — 다시 묻고 살아난다", [{ snapshot: { status: 503, body: "" }, ageH: 2 / 3 }, { "https://a.example": good }], [true, 1, 200]],
      ["받은 규칙이 막으면 저장본이 허락이어도 꺼진다", [{ snapshot: good, ageH: 25 }, { "https://a.example": { status: 200, body: "User-agent: GPTBot\nDisallow: /" } }], [false, 1, 200]],
    ];
    for (const [name, args, want] of cases)
      it(name, async () => {
        const r = await run(...args);
        assert.deepEqual([r.on, r.asked, r.stored], want);
      });

    it("저장본으로 버티는 동안 30분에 한 번만 다시 묻는다", async () => {
      let now = NOW.getTime();
      const saved = new Map([["https://a.example", { snapshot: good, fetchedAt: new Date(now - 25 * H) }]]);
      const h = harness({ outlets: [ok("a")], titles: [], robots: down, saved, clock: () => new Date(now) });
      await h.uc.execute();
      now += 5 * 60_000;
      await h.uc.execute();
      assert.equal(h.robotsCalls.length, 1);
      now += 26 * 60_000;
      await h.uc.execute();
      assert.equal(h.robotsCalls.length, 2);
    });

    it("기사 주소의 robots 를 못 받으면 막힘이 아니라 실패 — 다음에 다시 받는다", async () => {
      const h = harness({
        outlets: [ok("a")], titles: [t("kr:1", "가나다 회사 3분기 영업이익 증가", "a")],
        feed: () => [{ title: "가나다 회사 3분기 영업이익 증가", url: "https://news.a.example/1", publishedAt: NOW }],
        robots: { "https://news.a.example": { status: 0, body: "" } },
      });
      await h.uc.execute();
      assert.deepEqual([h.rows.get("kr:1")?.status, h.rows.get("kr:1")?.attempts, h.pageCalls.length], ["failed", 1, 0]);
    });
  });

  it("robots 는 회차 안에서 origin 마다 한 번", async () => {
    const h = harness({
      outlets: [ok("a", { feeds: ["https://a.example/rss1", "https://a.example/rss2"] })],
      titles: [t("kr:1", "가나다 회사 3분기 영업이익 증가", "a"), t("kr:2", "가나다 회사 신규 공급계약 체결", "a")],
      feed: () => [
        { title: "가나다 회사 3분기 영업이익 증가", url: "https://a.example/n/1", publishedAt: NOW },
        { title: "가나다 회사 신규 공급계약 체결", url: "https://a.example/n/2", publishedAt: NOW },
      ],
    });
    await h.uc.execute();
    assert.deepEqual(h.robotsCalls, ["https://a.example"]);
  });

  it("KIS '인포스탁' 제목은 모음 원천 — RSS 에 있는 기사만 인포스탁데일리 행, 자동 속보는 매체 없이 (SRV-REQ-070)", async () => {
    let tick = 0;
    const article = { title: "LS머트리얼즈, 美 AIDC용 UC 첫 출하…연내 추가 계약 추진", url: "https://infostock.example/n/1", publishedAt: NOW };
    const late = { title: "키움증권, 벤처펀드 출자 결정…스타트업 투자 확대", url: "https://infostock.example/n/2", publishedAt: NOW };
    const h = harness({
      outlets: [ok("infostock", { aliases: ["인포스탁데일리"], feeds: ["https://infostock.example/rss"] })],
      titles: [
        t("kr:1", article.title, "인포스탁"),
        t("kr:2", "코스피 상승률 상위 20종목(직전 30분 기준)", "인포스탁"),
        t("kr:3", late.title, "인포스탁"),
      ],
      feed: () => (tick === 0 ? [article] : [article, late]),
    });
    const first = await h.uc.execute();
    assert.deepEqual([h.rows.get("kr:1")?.status, h.rows.get("kr:1")?.link.outletId], ["ok", "infostock"]);
    assert.deepEqual([h.rows.get("kr:2")?.status, h.rows.get("kr:2")?.link.outletId], ["unmatched", null]);
    assert.deepEqual([h.rows.get("kr:3")?.status, h.rows.get("kr:3")?.link.outletId], ["unmatched", null]);
    assert.equal(first.linked.unmatched, 2);
    tick = 1; // RSS 가 늦게 실은 기사는 다음 회차에 이어진다
    await h.uc.execute();
    assert.deepEqual([h.rows.get("kr:3")?.status, h.rows.get("kr:3")?.link.outletId], ["ok", "infostock"]);
    assert.deepEqual([h.rows.get("kr:2")?.status, h.rows.get("kr:2")?.link.outletId], ["unmatched", null]);
  });
});

describe("CollectAiBodies — 프로젝트 공식 원천(SRV-REQ-264)", () => {
  const gh = (id: string, symbol: string, over: Partial<OfficialSourceDef> = {}): OfficialSourceDef => ({
    id: `official_gh_${id}`, name: `${id} GitHub 릴리스`, project: id, symbol, kind: "github_releases",
    url: `https://api.github.com/repos/${id}/${id}/releases`, terms: { verdict: "ok", note: "테스트 원천 메모", checkedOn: "2026-12-18" }, ...over,
  });
  const release = (repo: string, n: number): OfficialItem => ({
    url: `https://github.com/${repo}/releases/tag/v${n}`, title: `v${n}`, publishedAt: new Date(NOW.getTime() - n * 86_400_000),
    body: "Mainnet upgrade to protocol 7 activates at block 1200 on December 20; all validators must upgrade.", prerelease: false,
  });

  const officialHarness = (opts: {
    sources: OfficialSourceDef[];
    fetch: (def: OfficialSourceDef) => OfficialItem[] | "fail" | "not_modified";
    state?: Record<string, { status: string; polledAt: Date }>;
    robots?: Record<string, RobotsSnapshot>;
  }) => {
    const saved: Array<Parameters<AiBodyStore["saveOfficial"]>[0][number]> = [];
    const states = new Map<string, string>();
    const fetched: string[] = [];
    const pageCalls: string[] = [];
    let synced: OutletRow[] = [];
    const sources = {
      syncOutlets: async (r: OutletRow[]) => void (synced = r),
      enabledOutletIds: async () => new Set<string>(),
      robots: async () => null,
      saveRobots: async () => {},
      feedState: async () => null,
      saveFeedState: async (url: string, _id: string, s: { status: string }) => void states.set(url, s.status),
      saveItems: async () => 0,
      recentItems: async () => [],
      pruneItems: async () => 0,
      pollState: async (url: string) => (opts.state?.[url] ? { etag: null, lastModified: null, ...opts.state[url]! } : null),
    } as unknown as AiSourceStore;
    const bodies = {
      statuses: async () => new Map(),
      saveLinks: async () => {},
      dueForFetch: async () =>
        saved.filter((r) => r.body === null).map((r): AiBodyDue => ({ key: r.key, outletId: r.outletId, itemUrl: r.url, title: r.title, attempts: 0 })),
      saveFetched: async () => {},
      purgeParagraphs: async () => 0,
      saveOfficial: async (rows: typeof saved) => (saved.push(...rows), rows.length),
    } as unknown as AiBodyStore;
    const uc = new CollectAiBodies(
      {
        outlets: [], titles: { recentTitles: async () => [] }, sources, bodies,
        feeds: { fetchFeed: async () => ({ status: "ok", items: [], etag: null, lastModified: null }), fetchRobots: async (o) => opts.robots?.[o] ?? { status: 404, body: "" } },
        pages: { paragraphs: async (url: string) => (pageCalls.push(url), ["공식 블로그 본문 첫 문단은 충분히 긴 문장으로 끝납니다. 메인넷은 12월 20일 업그레이드한다."]) },
        official: {
          sources: opts.sources,
          port: {
            fetch: async (def) => {
              fetched.push(def.id);
              const r = opts.fetch(def);
              if (r === "fail") throw new Error("503");
              if (r === "not_modified") return { status: "not_modified" };
              return { status: "ok", items: r, etag: "\"e1\"", lastModified: null };
            },
          },
        },
      },
      () => NOW,
      async () => {},
    );
    return { uc, saved, states, fetched, pageCalls, synced: () => synced };
  };

  it("켜진 원천을 표에 올리고 · 받은 릴리스를 원천의 종목으로 받은 채 저장한다", async () => {
    const h = officialHarness({ sources: [gh("bor", "POL")], fetch: () => [release("bor/bor", 1), release("bor/bor", 2)] });
    const tick = await h.uc.execute();
    assert.deepEqual(h.synced().map((r) => [r.id, r.market, r.enabled]), [["official_gh_bor", "coin", true]]);
    assert.equal(h.saved.length, 2);
    assert.ok(h.saved.every((r) => r.key.startsWith("coin:official:") && r.symbols.join() === "POL" && r.body !== null));
    assert.equal(new Set(h.saved.map((r) => r.key)).size, 2);
    assert.deepEqual(tick.official, { polled: 1, notModified: 0, failed: 0, skipped: 0, newRows: 2 });
    assert.equal(h.states.get("https://api.github.com/repos/bor/bor/releases"), "ok");
  });

  it("약관이 막거나 robots 가 AI 봇을 막은 원천은 꺼지고 부르지 않는다", async () => {
    const h = officialHarness({
      sources: [
        gh("a", "AAA", { terms: { verdict: "blocks", note: "약관 금지 메모", checkedOn: "2026-12-18" } }),
        gh("b", "BBB", { kind: "rss", url: "https://b.example/feed.xml" }),
      ],
      robots: { "https://b.example": { status: 200, body: "User-agent: ClaudeBot\nDisallow: /" } },
      fetch: () => [release("x/x", 1)],
    });
    await h.uc.execute();
    assert.deepEqual(h.synced().map((r) => [r.id, r.enabled, r.robotsVerdict]), [["official_gh_a", false, "no_feed"], ["official_gh_b", false, "blocked_ai"]]);
    assert.deepEqual(h.fetched, []);
  });

  it("간격 안이면 부르지 않는다 · 하나가 실패해도 다음 원천은 간다 · 실패는 상태로 남긴다", async () => {
    const h = officialHarness({
      sources: [gh("a", "AAA"), gh("b", "BBB"), gh("c", "CCC")],
      state: { "https://api.github.com/repos/a/a/releases": { status: "ok", polledAt: new Date(NOW.getTime() - 60_000) } },
      fetch: (def) => (def.id === "official_gh_b" ? "fail" : [release("c/c", 1)]),
    });
    const tick = await h.uc.execute();
    assert.deepEqual(h.fetched, ["official_gh_b", "official_gh_c"]);
    assert.equal(h.states.get("https://api.github.com/repos/b/b/releases"), "failed");
    assert.deepEqual(h.saved.map((r) => r.symbols[0]), ["CCC"]);
    assert.deepEqual(tick.official, { polled: 2, notModified: 0, failed: 1, skipped: 1, newRows: 1 });
  });

  it("피드 항목은 원문을 받는다(pending → 같은 회차 받기 단계)", async () => {
    const h = officialHarness({
      sources: [gh("blog", "BLG", { kind: "rss", url: "https://blog.example/feed.xml" })],
      fetch: () => [{ url: "https://blog.example/post-1", title: "Mainnet upgrade", publishedAt: NOW, body: null, prerelease: false }],
    });
    await h.uc.execute();
    assert.equal(h.saved[0]?.body, null);
    assert.equal(h.saved[0]?.title, "blog Mainnet upgrade");
    assert.deepEqual(h.pageCalls, ["https://blog.example/post-1"]);
  });
});
