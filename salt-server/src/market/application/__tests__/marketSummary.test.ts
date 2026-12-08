import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type {
  ClosePoint,
  ExchangeQuotePort,
  MarketAssetRepository,
  MarketAssetView,
  SymbolNewsPort,
} from "../../domain";
import { GetMarketSummary } from "../GetMarketSummary";

const view = (symbol: string, change24h = 1): MarketAssetView => ({
  symbol,
  market: `KRW-${symbol}`,
  koreanName: symbol,
  englishName: symbol,
  currentPrice: 1000,
  change24h,
  high24h: 0,
  low24h: 0,
  volume24h: 0,
  tradeValue24h: 0,
  logoUrl: "",
  priceUpdatedAt: null,
});

const setup = (
  rows: MarketAssetView[],
  candles: (symbol: string) => Promise<Array<{ close: number }>>,
  breadthFails = false,
  stored: (since: Date) => Promise<ClosePoint[]> = async () => []
) => {
  const calls: string[] = [];
  const assets = {
    findViews: async () => rows,
    breadth: async () => {
      if (breadthFails) throw new Error("db");
      return { up: 2, down: 1, flat: 0, total: 3 };
    },
  } as unknown as MarketAssetRepository;
  const exchange = {
    minuteCandles: async (symbol: string) => {
      calls.push(symbol);
      return candles(symbol);
    },
  } as unknown as ExchangeQuotePort;
  const news = {
    recent: async () => [
      { id: "a", title: "클래리티법 막혔다 - 동아일보", url: "u1", source: "g", summary: null, publishedAt: new Date(3) },
      { id: "b", title: "클래리티법 막혔다 - v.daum.net", url: "u2", source: "g", summary: null, publishedAt: new Date(2) },
      { id: "c", title: "ETF 자금 복귀", url: "u3", source: "c", summary: null, publishedAt: new Date(1) },
    ],
  } as unknown as SymbolNewsPort;
  let now = 0;
  const storedAsks: Array<{ symbols: string[]; since: Date }> = [];
  const prices = {
    timeframeClosesSince: async (symbols: string[], _asset: string, _tf: string, since: Date) => {
      storedAsks.push({ symbols, since });
      return stored(since);
    },
  };
  const useCase = new GetMarketSummary(
    assets,
    exchange,
    prices,
    news,
    { symbols: ["BTC", "ETH", "XRP"], wideMoveRate: 5 },
    () => now
  );
  return { useCase, calls, storedAsks, tick: (ms: number) => (now += ms), at: (ms: number) => (now = ms) };
};

describe("GetMarketSummary (SRV-REQ-036)", () => {
  it("설정 순서대로, 첫 심볼이 대표다 — 저장소 순서와 무관하다", async () => {
    const { useCase } = setup([view("XRP"), view("BTC"), view("ETH")], async () => [
      { close: 2 },
      { close: 1 },
    ]);
    const result = await useCase.execute();
    assert.equal(result.featured?.symbol, "BTC");
    assert.deepEqual(result.items.map((i) => i.symbol), ["ETH", "XRP"]);
    // 거래소는 최신이 앞 — 시간순으로 뒤집는다
    assert.deepEqual(result.featured?.sparkline, [1, 2]);
  });

  it("대표 심볼이 목록에 없으면 featured 는 null 이고 나머지는 items 다", async () => {
    const { useCase } = setup([view("ETH"), view("XRP")], async () => []);
    const result = await useCase.execute();
    assert.equal(result.featured, null);
    assert.deepEqual(result.items.map((i) => i.symbol), ["ETH", "XRP"]);
  });

  it("스파크라인 한 종목 실패는 그 항목만 null + degraded", async () => {
    const { useCase } = setup([view("BTC"), view("ETH")], async (symbol) => {
      if (symbol === "ETH") throw new Error("429");
      return [{ close: 1 }, { close: 2 }];
    });
    const result = await useCase.execute();
    assert.equal(result.degraded, true);
    assert.equal(result.items[0]?.sparkline, null);
    assert.ok(result.featured?.sparkline);
  });

  it("스파크라인은 1분 캐시 — 그 안에 다시 부르지 않는다", async () => {
    const { useCase, calls, tick } = setup([view("BTC")], async () => [{ close: 1 }]);
    await useCase.execute();
    tick(30_000);
    await useCase.execute();
    assert.equal(calls.length, 1);
    tick(31_000);
    await useCase.execute();
    assert.equal(calls.length, 2);
  });

  it("태그 · 금액은 도메인 규칙 그대로", async () => {
    const { useCase } = setup([view("BTC", -6)], async () => []);
    const result = await useCase.execute();
    assert.deepEqual(result.featured?.tags, ["wide_move"]);
    assert.ok(result.featured!.change24hAmount! < 0);
  });

  it("분위기는 DB 집계 그대로, 실패하면 null + degraded — 나머지는 나간다", async () => {
    const ok = await setup([view("BTC")], async () => [{ close: 1 }, { close: 2 }]).useCase.execute();
    assert.deepEqual(ok.breadth, { up: 2, down: 1, flat: 0, total: 3 });
    assert.equal(ok.degraded, false);

    const failed = await setup([view("BTC")], async () => [{ close: 1 }], true).useCase.execute();
    assert.equal(failed.breadth, null);
    assert.equal(failed.degraded, true);
    assert.equal(failed.featured?.symbol, "BTC");
  });

  it("뉴스는 대표 종목 것 · 매체 꼬리를 떼고 같은 제목은 하나", async () => {
    const result = await setup([view("BTC")], async () => []).useCase.execute();
    assert.deepEqual(result.headlines.map((h) => h.title), ["클래리티법 막혔다", "ETF 자금 복귀"]);
  });

  describe("저장 봉 먼저 · 빈칸이면 거래소 (SRV-REQ-256 FR-5)", () => {
    const STEP = 5 * 60 * 1000;
    const NOW = Date.UTC(2026, 11, 8, 10, 7, 30);
    const current = Math.floor(NOW / STEP) * STEP;
    const fresh = (symbol: string): MarketAssetView => ({ ...view(symbol), currentPrice: 1234, priceUpdatedAt: new Date(NOW - 20_000) });
    const window = (symbol: string, skip?: number): ClosePoint[] =>
      Array.from({ length: 30 }, (_, i) => i)
        .filter((i) => i !== skip)
        .map((i) => ({ symbol, close: 100 + i, timestamp: new Date(current - (29 - i) * STEP) }));

    it("창이 빠짐없는 종목은 거래소를 부르지 않는다 — 끝점은 현재가", async () => {
      const { useCase, calls, storedAsks, at } = setup([fresh("BTC"), fresh("ETH")], async () => [{ close: 1 }], false,
        async () => [...window("BTC"), ...window("ETH")]);
      at(NOW);
      const result = await useCase.execute();
      assert.deepEqual(calls, []);
      assert.equal(result.featured?.sparkline?.length, 30);
      assert.equal(result.featured?.sparkline?.[28], 128);
      assert.equal(result.featured?.sparkline?.[29], 1234);
      // 한 번에 묻는다 — 창의 첫 봉 시작부터
      assert.equal(storedAsks.length, 1);
      assert.deepEqual(storedAsks[0]!.symbols, ["BTC", "ETH"]);
      assert.equal(storedAsks[0]!.since.getTime(), current - 29 * STEP);
      assert.equal(result.degraded, false);
    });

    it("빈칸이 있는 종목만 거래소로(맥이 잔 뒤 · 수집 전)", async () => {
      const { useCase, calls, at } = setup([fresh("BTC"), fresh("ETH")], async () => [{ close: 2 }, { close: 1 }], false,
        async () => [...window("BTC"), ...window("ETH", 12)]);
      at(NOW);
      const result = await useCase.execute();
      assert.deepEqual(calls, ["ETH"]);
      assert.equal(result.featured?.sparkline?.[29], 1234);
      assert.deepEqual(result.items[0]?.sparkline, [1, 2]);
    });

    it("현재가가 묵었으면 저장 봉이 있어도 거래소로", async () => {
      const stale = { ...fresh("BTC"), priceUpdatedAt: new Date(NOW - 10 * 60_000) };
      const { useCase, calls, at } = setup([stale], async () => [{ close: 1 }], false, async () => window("BTC"));
      at(NOW);
      await useCase.execute();
      assert.deepEqual(calls, ["BTC"]);
    });

    it("저장 봉 조회가 실패하면 전부 거래소(예전 길) · degraded 아님", async () => {
      const { useCase, calls, at } = setup([fresh("BTC"), fresh("ETH")], async () => [{ close: 1 }], false, async () => {
        throw new Error("db");
      });
      at(NOW);
      const result = await useCase.execute();
      assert.deepEqual(calls, ["BTC", "ETH"]);
      assert.equal(result.degraded, false);
    });
  });
});
