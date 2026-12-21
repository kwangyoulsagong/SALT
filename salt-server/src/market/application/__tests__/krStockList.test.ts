import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  KrStockDisabledError,
  KrStockNotAvailableError,
  type KrMarketCalendarStore,
  type KrMarketAction,
  type KrMarketStatusStore,
  type KrStockStore,
  type StoredKrStockQuote,
  type WatchlistItem,
  type WatchlistRepository,
} from "../../domain";
import { AddToWatchlist, ListWatchlist } from "../ManageWatchlist";
import { GetKrStockDetail, ListKrStockQuotes } from "../ReadKrStock";

/**
 * F011 슬라이스 3 — 국내 주식 표가 코인 표와 같은 필터(정렬 · 순서 · 기간)를 받고, 관심 종목에 국내 주식을 담는다.
 */


const quote = (code: string, o: Partial<StoredKrStockQuote> = {}): StoredKrStockQuote => ({
  code,
  name: `종목${code}`,
  market: "KOSPI",
  homepage: null,
  logoSource: null,
  price: 10_000,
  change: 0,
  changeRate: 0,
  volume: 0n,
  tradeValue: 0,
  marketCap: 1,
  basePrice: 10_000,
  upperLimit: 13_000,
  lowerLimit: 7_000,
  statusCode: null,
  warnCode: null,
  isHalted: false,
  viCode: "N",
  cautionFlag: false,
  managedFlag: false,
  liquidationFlag: false,
  shortOverheatFlag: false,
  lastTradeAt: null,
  per: null,
  pbr: null,
  eps: null,
  bps: null,
  week52High: null,
  week52Low: null,
  foreignRate: null,
  openPrice: 9_900,
  highPrice: 10_200,
  lowPrice: 9_800.4,
  feed: "poll_1m",
  priceUpdatedAt: new Date("2026-10-08T01:00:00Z"),
  ...o,
});

const calendar: KrMarketCalendarStore = {
  upsertDays: async () => {},
  daysFromDailyCandles: async () => [],
  days: async () => [],
};

const storeWith = (quotes: StoredKrStockQuote[], closes = new Map<string, number>()) => {
  const calls: number[] = [];
  const store = {
    quotes: async (q: { codes?: string[] }) => (q.codes ? quotes.filter((x) => q.codes!.includes(x.code)) : quotes),
    candles: async () => [],
    quote: async (code: string) => quotes.find((x) => x.code === code) ?? null,
    findListing: async (code: string) =>
      code === "005930" ? { code, name: "삼성전자", market: "KOSPI" as const } : null,
    baselineCloses: async (_codes: string[], n: number) => {
      calls.push(n);
      return closes;
    },
  } as unknown as KrStockStore;
  return { store, calls };
};

const noStatus = { latestViEvents: async () => new Map(), marketActions: async () => [] } as unknown as KrMarketStatusStore;

const list = (store: KrStockStore, status: KrMarketStatusStore = noStatus) =>
  new ListKrStockQuotes({
    store,
    calendar,
    status,
    provider: () => ({ status: "ok", since: null, lastSuccessAt: null, realtime: { state: "idle", subscribed: 0, lastTickAt: null } }),
    now: () => new Date("2026-10-08T01:00:30Z"),
  });

const base = { limit: 50, offset: 0, sort: "all" as const, order: "desc" as const, period: "realtime" as const };

describe("ListKrStockQuotes — 코인 표와 같은 필터", () => {
  const quotes = [
    quote("000001", { marketCap: 300, tradeValue: 10, price: 500, changeRate: 1.5, name: "나" }),
    quote("000002", { marketCap: 100, tradeValue: 30, price: 900, changeRate: -2, name: "가" }),
    quote("000003", { marketCap: 200, tradeValue: 20, price: 100, changeRate: 0.5, name: "다" }),
  ];

  it("기본은 시가총액 내림차순 · 당일 시 · 고 · 저를 원 정수로 · 실시간이면 기간 변동률 = 전일 대비", async () => {
    const { store, calls } = storeWith(quotes);
    const r = await list(store).execute(base);
    assert.deepEqual(r.items.map((i) => i.code), ["000001", "000003", "000002"]);
    assert.equal(r.items[0]!.lowPrice, 9_800);
    assert.equal(r.items[0]!.highPrice, 10_200);
    assert.equal(r.items[0]!.periodChange, 1.5);
    assert.deepEqual(calls, [], "실시간은 일봉을 읽지 않는다");
  });

  it("받는 종목(유니버스)만 보인다 — 상위에서 밀려나 시세가 멈춘 행은 빠진다(SRV-REQ-053 FR-2)", async () => {
    const { store } = storeWith(quotes);
    const r = await new ListKrStockQuotes({
      store,
      calendar,
      status: noStatus,
      provider: () => ({ status: "ok", since: null, lastSuccessAt: null, realtime: { state: "idle", subscribed: 0, lastTickAt: null } }),
      universe: { execute: async () => ["000001", "000002"] },
      now: () => new Date("2026-10-08T01:00:30Z"),
    }).execute(base);
    assert.deepEqual(r.items.map((i) => i.code), ["000001", "000002"]);
  });

  it("거래대금 · 가격 · 이름 · 오름차순", async () => {
    const { store } = storeWith(quotes);
    const codes = async (sort: "trade_value" | "price" | "name", order: "asc" | "desc") =>
      (await list(store).execute({ ...base, sort, order })).items.map((i) => i.code);
    assert.deepEqual(await codes("trade_value", "desc"), ["000002", "000003", "000001"]);
    assert.deepEqual(await codes("price", "asc"), ["000003", "000001", "000002"]);
    assert.deepEqual(await codes("name", "asc"), ["000002", "000001", "000003"]);
  });

  it("기간 변동률 — 7d 는 5 거래일 전 종가, 기준 없는 종목은 null 이고 정렬에서 뒤로", async () => {
    const { store, calls } = storeWith(quotes, new Map([["000001", 400], ["000002", 1_000]]));
    const r = await list(store).execute({ ...base, sort: "change", order: "asc", period: "7d" });
    assert.deepEqual(calls, [5]);
    assert.deepEqual(r.items.map((i) => [i.code, i.periodChange]), [
      ["000002", -10],
      ["000001", 25],
      ["000003", null],
    ]);
  });

  it("codes 를 주면 그 종목만 — 보유 요약 이름 · 로고(슬라이스 3b)", async () => {
    const { store } = storeWith(quotes);
    const r = await list(store).execute({ ...base, codes: ["000002", "999999"] });
    assert.deepEqual(r.items.map((i) => [i.code, i.name]), [["000002", "가"]]);
  });

  it("페이지는 정렬 뒤에 자른다", async () => {
    const { store } = storeWith(quotes);
    const r = await list(store).execute({ ...base, limit: 2, offset: 1, sort: "trade_value" });
    assert.deepEqual(r.items.map((i) => i.code), ["000003", "000001"]);
    assert.equal(r.nextOffset, null);
  });

  it("읽는 사람을 받지 않는다 — 소유자 판정 없이 누구에게나 같은 표(ADR-011)", async () => {
    const { store } = storeWith(quotes);
    assert.equal(ListKrStockQuotes.prototype.execute.length, 1);
    assert.equal((await list(store).execute(base)).items.length, quotes.length);
  });
});

const fakeWatchlist = (rows: WatchlistItem[] = []) => {
  const added: Array<Record<string, unknown>> = [];
  let excluded: unknown;
  const repo: WatchlistRepository = {
    exists: async () => false,
    add: async (input) => {
      added.push(input);
      return { ...input, id: "w1", lastUpdated: null, addedAt: new Date() } as WatchlistItem;
    },
    findPage: async (_u, _a, _p, _l, exclude) => {
      excluded = exclude;
      const items = rows.filter((r) => !(exclude ?? []).includes(r.assetType));
      return { items, total: items.length };
    },
    removeOwned: async () => true,
    distinctSymbols: async () => [],
    applyPrices: async () => 0,
  };
  return { repo, added, excluded: () => excluded };
};

const noExchange = {} as never;

describe("AddToWatchlist — 국내 주식", () => {
  it("로그인한 누구나 · 마스터에 있는 코드면 마스터 이름과 저장 시세로 담는다(ADR-011 — 소유자 판정 없음)", async () => {
    const w = fakeWatchlist();
    const { store } = storeWith([quote("005930", { price: 269_000, changeRate: 0.19 })]);
    await new AddToWatchlist(w.repo, noExchange, { store }).execute({
      userId: "u1",
      assetType: "kr_stock",
      symbol: "005930",
      name: "아무 이름",
    });
    assert.equal(w.added[0]!.name, "삼성전자");
    assert.equal(w.added[0]!.currentPrice, 269_000);
    assert.equal(w.added[0]!.priceChange24h, 0.19);
  });

  it("마스터에 없는 코드는 404 · 국내 키가 꺼져 있으면 503", async () => {
    const { store } = storeWith([]);
    const add = new AddToWatchlist(fakeWatchlist().repo, noExchange, { store });
    const cmd = { userId: "u1", assetType: "kr_stock" as const, name: "" };
    await assert.rejects(add.execute({ ...cmd, symbol: "999999" }), KrStockNotAvailableError);
    const disabled = new AddToWatchlist(fakeWatchlist().repo, noExchange, null);
    await assert.rejects(disabled.execute({ ...cmd, symbol: "005930" }), KrStockDisabledError);
  });
});

describe("ListWatchlist — 국내 주식", () => {
  const row = (o: Partial<WatchlistItem>): WatchlistItem => ({
    id: "w",
    userId: "u1",
    assetType: "kr_stock",
    symbol: "005930",
    name: "삼성전자",
    currentPrice: 1,
    priceChange24h: 0,
    lastUpdated: new Date("2026-10-01T00:00:00Z"),
    addedAt: new Date("2026-10-01T00:00:00Z"),
    ...o,
  });
  const assets = { findQuotes: async () => [] } as never;

  it("국내 주식 시세는 kr_stock_quotes 에서 · 로고는 시세표와 같은 규칙(krStockLogoUrl, 키 없으면 null)", async () => {
    const w = fakeWatchlist([row({})]);
    const { store } = storeWith([quote("005930", { price: 269_000.4, changeRate: 0.19 })]);
    const r = await new ListWatchlist(w.repo, assets, { store }).execute("u1", {});
    assert.equal(r.items[0]!.currentPrice, 269_000);
    assert.equal(r.items[0]!.priceChange24h, 0.19);
    assert.deepEqual(r.items[0]!.priceUpdatedAt, new Date("2026-10-08T01:00:00Z"));
    // logo.dev 키가 없으면 로고 없음(화면 이니셜) — FMP 는 뺐다(엉뚱한 이미지)
    assert.equal(r.items[0]!.logoUrl, null);
  });

  it("국내 키가 켜져 있으면 누구에게나 국내 행을 준다 · 꺼져 있으면 국내 주식 행을 빼고 센다", async () => {
    const rows = [row({}), row({ id: "c", assetType: "crypto", symbol: "BTC" })];
    const on = fakeWatchlist(rows);
    const { store } = storeWith([]);
    const visible = await new ListWatchlist(on.repo, assets, { store }).execute("u1", {});
    assert.deepEqual(on.excluded(), []);
    assert.deepEqual(visible.items.map((i) => i.assetType).sort(), ["crypto", "kr_stock"]);

    const off = fakeWatchlist(rows);
    const hidden = await new ListWatchlist(off.repo, assets, null).execute("u1", {});
    assert.deepEqual(off.excluded(), ["kr_stock"]);
    assert.deepEqual(hidden.items.map((i) => i.assetType), ["crypto"]);
  });
});


describe("ListKrStockQuotes — 상태 칩 · VI · 마지막 체결(F016 단계 A)", () => {
  // 2026-10-08 10:00:30 KST 는 정규장(달력이 비어 있으면 평일 추정)
  const now = new Date("2026-10-08T01:00:30Z");
  const lastTradeAt = new Date("2026-10-08T00:03:32Z");
  const status = (vi: Array<[string, Date, Date | null]>, actions: KrMarketAction[] = []) =>
    ({
      latestViEvents: async () =>
        new Map(vi.map(([code, triggeredAt, releasedAt]) => [code, { code, triggeredAt, releasedAt, kind: "static", triggerPrice: 1, staticGapRate: -10, dynamicGapRate: null, count: 2 }])),
      marketActions: async () => actions,
    }) as unknown as KrMarketStatusStore;

  it("안 풀린 VI 사건 → vi 칩 · 종류 · 마지막 체결 / 풀린 사건 · 평소엔 둘 다 없음", async () => {
    const { store } = storeWith([quote("000001", { lastTradeAt }), quote("000002", { lastTradeAt }), quote("000003", { lastTradeAt })]);
    const r = await list(store, status([
      ["000001", new Date(now.getTime() - 60_000), null],
      ["000002", new Date(now.getTime() - 300_000), new Date(now.getTime() - 180_000)],
    ])).execute(base);
    const by = Object.fromEntries(r.items.map((i) => [i.code, i]));
    assert.deepEqual(by["000001"]!.status, ["vi"]);
    assert.deepEqual(by["000001"]!.vi, { kind: "static", triggeredAt: new Date(now.getTime() - 60_000).toISOString(), count: 2 });
    assert.equal(by["000001"]!.lastTradeAt, lastTradeAt.toISOString());
    for (const code of ["000002", "000003"]) {
      assert.deepEqual(by[code]!.status, []);
      assert.equal(by[code]!.vi, null);
      assert.equal(by[code]!.lastTradeAt, null);
    }
  });

  it("그 시장에 걸린 서킷브레이커 → 칩 없는 종목도 마지막 체결 · 다른 시장은 아님", async () => {
    const { store } = storeWith([quote("000001", { lastTradeAt }), quote("000002", { lastTradeAt, market: "KOSDAQ" })]);
    const cb: KrMarketAction = {
      market: "KOSPI", tradeDate: "2026-10-08", kind: "circuit_breaker", stage: 1, direction: "down",
      startedAt: new Date("2026-10-08T00:04:00Z"), endedAt: null, source: "inferred",
    };
    const r = await list(store, status([], [cb])).execute(base);
    const by = Object.fromEntries(r.items.map((i) => [i.code, i]));
    assert.equal(by["000001"]!.lastTradeAt, lastTradeAt.toISOString());
    assert.equal(by["000002"]!.lastTradeAt, null);
  });

  it("상태 읽기가 실패해도 표는 선다 — 현재가 상태 칸만으로 칩", async () => {
    const { store } = storeWith([quote("000001", { viCode: "Y", lastTradeAt })]);
    const broken = { latestViEvents: async () => { throw new Error("db"); }, marketActions: async () => [] } as unknown as KrMarketStatusStore;
    const r = await list(store, broken).execute(base);
    assert.deepEqual(r.items[0]!.status, ["vi"]);
    assert.deepEqual(r.items[0]!.vi, { kind: null, triggeredAt: null, count: null });
    assert.equal(r.items[0]!.lastTradeAt, lastTradeAt.toISOString());
  });
});

describe("GetKrStockDetail — 그 종목 시장의 오늘 조치만(F016 단계 A)", () => {
  it("코스닥 종목 상세엔 코스피 서킷브레이커가 실리지 않고 · 마지막 체결도 없다", async () => {
    const kospiCb: KrMarketAction = {
      market: "KOSPI", tradeDate: "2026-10-08", kind: "circuit_breaker", stage: 1, direction: "down",
      startedAt: new Date("2026-10-08T00:04:00Z"), endedAt: null, source: "inferred",
    };
    const { store } = storeWith([
      quote("005930", { lastTradeAt: new Date("2026-10-08T00:03:32Z") }),
      quote("035720", { market: "KOSDAQ", lastTradeAt: new Date("2026-10-08T00:59:00Z") }),
    ]);
    const status = { latestViEvents: async () => new Map(), marketActions: async () => [kospiCb] } as unknown as KrMarketStatusStore;
    const detail = new GetKrStockDetail({
      store, calendar, status,
      provider: () => ({ status: "ok", since: null, lastSuccessAt: null, realtime: { state: "idle", subscribed: 0, lastTickAt: null } }),
      now: () => new Date("2026-10-08T01:00:30Z"),
    } as never);
    const kospi = await detail.execute("005930");
    assert.deepEqual(kospi.marketActions.map((a) => [a.market, a.active, a.resumesAt]), [["KOSPI", true, "2026-10-08T00:24:00.000Z"]]);
    assert.equal(kospi.quote.lastTradeAt, "2026-10-08T00:03:32.000Z");
    const kosdaq = await detail.execute("035720");
    assert.deepEqual(kosdaq.marketActions, []);
    assert.equal(kosdaq.quote.lastTradeAt, null);
  });
});
