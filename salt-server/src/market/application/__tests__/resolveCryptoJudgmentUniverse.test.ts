import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { CollectWhaleTrades } from "../AnalyzeMarketIntelligence";
import { ResolveCryptoJudgmentUniverse } from "../ResolveCryptoJudgmentUniverse";

/** 코인 판단 유니버스(SRV-REQ-068) — 하루(UTC) 한 번 고르고 그날 내내 같은 목록 */
describe("ResolveCryptoJudgmentUniverse", () => {
  const setup = (opts: { top?: string[][]; fail?: boolean[] } = {}) => {
    let call = 0;
    let now = new Date("2026-12-02T03:00:00Z");
    const asked: number[] = [];
    const assets = {
      topByTradeValue: async (_type: string, n: number) => {
        asked.push(n);
        const i = call++;
        if (opts.fail?.[i]) throw new Error("db down");
        return opts.top?.[i] ?? opts.top?.at(-1) ?? ["EUL", "SANC", "BTC", "ETH"];
      },
    };
    const prices = {
      candleCounts: async (symbols: string[]) => new Map(symbols.map((s) => [s, s === "SANC" ? 20 : 300])),
    };
    const resolve = new ResolveCryptoJudgmentUniverse(assets as never, prices as never, { topN: 2, minDailyBars: 60 }, () => now);
    return { resolve, asked, setNow: (d: string) => (now = new Date(d)), calls: () => call };
  };

  it("후보를 N × 3 읽고 일봉 문턱을 거른 앞 N", async () => {
    const { resolve, asked } = setup();
    assert.deepEqual(await resolve.execute(), ["EUL", "BTC"]);
    assert.deepEqual(asked, [6]);
  });

  it("같은 UTC 날에는 다시 고르지 않는다 — 장중 순위가 바뀌어도 그날 표본은 첫 선택", async () => {
    const { resolve, setNow, calls } = setup({ top: [["EUL", "BTC"], ["XRP", "SOL"]] });
    assert.deepEqual(await resolve.execute(), ["EUL", "BTC"]);
    setNow("2026-12-02T23:59:00Z");
    assert.deepEqual(await resolve.execute(), ["EUL", "BTC"]);
    assert.equal(calls(), 1);
    setNow("2026-12-03T00:00:00Z");
    assert.deepEqual(await resolve.execute(), ["XRP", "SOL"]);
  });

  it("빈 선택(기동 직후)은 굳히지 않는다", async () => {
    const { resolve } = setup({ top: [[], ["BTC", "ETH"]] });
    assert.deepEqual(await resolve.execute(), []);
    assert.deepEqual(await resolve.execute(), ["BTC", "ETH"]);
  });

  it("고르기가 실패하면 전날 목록 · 전날도 없으면 던진다", async () => {
    const first = setup({ fail: [true] });
    await assert.rejects(() => first.resolve.execute(), /db down/);

    const later = setup({ top: [["BTC", "ETH"]], fail: [false, true] });
    assert.deepEqual(await later.resolve.execute(), ["BTC", "ETH"]);
    later.setNow("2026-12-03T01:00:00Z");
    assert.deepEqual(await later.resolve.execute(), ["BTC", "ETH"]);
  });

  it("N = 0 이면 조회 없이 빈 목록(끔)", async () => {
    let asked = 0;
    const resolve = new ResolveCryptoJudgmentUniverse(
      { topByTradeValue: async () => (asked++, ["BTC"]) } as never,
      { candleCounts: async () => new Map() } as never,
      { topN: 0, minDailyBars: 60 }
    );
    assert.deepEqual(await resolve.execute(), []);
    assert.equal(asked, 0);
  });
});

/** 대형 체결 수집이 판단 유니버스를 더한다 — 일봉 문턱으로 상위 50 밖까지 내려간 종목도 재료(대형 체결)가 비지 않게 */
describe("CollectWhaleTrades + 판단 유니버스", () => {
  const build = (universe: () => Promise<string[]>) => {
    const asked: string[] = [];
    const collect = new CollectWhaleTrades(
      { tradesSince: async (symbol: string) => (asked.push(symbol), { trades: [], truncated: false }) } as never,
      { topByTradeValue: async () => ["BTC", "ETH"] } as never,
      { distinctSymbols: async () => ["XRP"] } as never,
      { latestTradedAt: async () => new Map(), saveMany: async () => 0 } as never,
      () => new Date("2026-12-02T03:00:00Z"),
      universe
    );
    return { collect, asked };
  };

  it("상위 · 관심 ∪ 유니버스(겹침 한 번)", async () => {
    const { collect, asked } = build(async () => ["ETH", "ONDO"]);
    await collect.execute();
    assert.deepEqual(asked, ["BTC", "ETH", "XRP", "ONDO"]);
  });

  it("유니버스 조회가 실패해도 상위 · 관심은 받는다", async () => {
    const { collect, asked } = build(async () => {
      throw new Error("db down");
    });
    await collect.execute();
    assert.deepEqual(asked, ["BTC", "ETH", "XRP"]);
  });
});
