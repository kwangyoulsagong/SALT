import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { sentimentFreshSince, sentimentInputsUsable, sentimentRecordOf, type SentimentQuote, type SentimentRecord } from "../../domain";
import { createMarketApplication } from "../api";
import { RefreshCryptoSentiments } from "../RefreshCryptoSentiments";

/**
 * 코인 시장 심리 정기 계산 · 신선도(SRV-REQ-069).
 * 불변식 ① 판단 대상마다 매시 한 행 — 쓰는 곳이 요청 시 계산 하나뿐이라 2026-11-16 XRP 한 행에서 멈춰 있었다
 * 불변식 ② 최대 나이보다 오래된 심리는 판단 재료가 아니다 — 보름 지난 값이 국면 · 해설 재료로 쓰이고 있었다
 */
const NOW = new Date("2026-12-02T07:07:00Z");
const MAX_AGE = 120 * 60_000;

const quote = (symbol: string, over: Partial<SentimentQuote> = {}): SentimentQuote => ({
  symbol,
  currentPrice: 100,
  change24h: 2,
  high24h: 105,
  low24h: 95,
  tradeValue24h: 7_000,
  priceUpdatedAt: new Date(NOW.getTime() - 60_000),
  ...over,
});

const setup = (opts: {
  universe?: () => Promise<string[]>;
  quotes?: SentimentQuote[];
  dailyFail?: string[];
  fearGreed?: number | null;
} = {}) => {
  const saved: SentimentRecord[][] = [];
  const dailyAsked: string[] = [];
  let fearCalls = 0;
  const refresh = new RefreshCryptoSentiments({
    universe: opts.universe ?? (async () => ["ETH", "XRP"]),
    heldCrypto: async () => ["KAVA"],
    watchlist: { distinctSymbols: async () => ["doge"] },
    assets: {
      findSentimentQuotes: async (symbols) =>
        opts.quotes ?? symbols.map((s) => quote(s)),
    },
    exchange: {
      dailyTradeValues: async (symbol, count) => {
        assert.equal(count, 7);
        dailyAsked.push(symbol);
        if (opts.dailyFail?.includes(symbol)) throw new Error("429");
        return [1_000, 1_000, 1_000, 1_000, 1_000, 1_000, 1_000];
      },
    },
    fearGreed: {
      current: async () => {
        fearCalls++;
        return opts.fearGreed === null ? null : { value: opts.fearGreed ?? 30, classification: "fear" };
      },
    },
    sentiments: {
      saveMany: async (records) => {
        saved.push(records);
        return records.length;
      },
    },
    pinned: ["BTC"],
    maxAgeMs: MAX_AGE,
    now: () => NOW,
  });
  return { refresh, saved, dailyAsked, fearCalls: () => fearCalls };
};

describe("RefreshCryptoSentiments", () => {
  it("대상 = 국면 기준 ∪ 유니버스 ∪ 관심 ∪ 보유 — 한 문장 저장 · 공포탐욕 한 번 · 일봉 조회는 차례로 한 번씩", async () => {
    const { refresh, saved, dailyAsked, fearCalls } = setup();
    const result = await refresh.execute();
    assert.deepEqual(dailyAsked, ["BTC", "ETH", "XRP", "DOGE", "KAVA"]);
    assert.equal(result.saved, 5);
    assert.equal(saved.length, 1);
    assert.equal(fearCalls(), 1);
    assert.equal(result.fearGreed, 30);
    // 점수는 요청 시 계산과 같은 함수
    const expected = sentimentRecordOf("BTC", {
      currentPrice: 100, change24h: 2, high24h: 105, low24h: 95, tradeValue24h: 7_000,
      dailyTradeValues: Array(7).fill(1_000), fearGreed: 30,
    }).record;
    assert.deepEqual(saved[0]![0], expected);
  });

  it("허용 · 거절 경계 — 오래된 시세(최대 나이 경계) · 가격 null · 0 · 칸 null 은 건너뛴다", async () => {
    const edge = new Date(NOW.getTime() - MAX_AGE);
    const { refresh, saved, dailyAsked } = setup({
      universe: async () => [],
      quotes: [
        quote("BTC", { priceUpdatedAt: edge }), // 정확히 최대 나이 — 허용
        quote("DOGE", { priceUpdatedAt: new Date(edge.getTime() - 1) }), // 1ms 넘음 — 거절
        quote("KAVA", { currentPrice: null }),
      ],
    });
    const result = await refresh.execute();
    assert.deepEqual(saved[0]!.map((r) => r.symbol), ["BTC"]);
    assert.deepEqual(result.skipped.sort(), ["DOGE", "KAVA"]);
    assert.deepEqual(dailyAsked, ["BTC"]); // 건너뛴 종목은 거래소를 부르지 않는다
  });

  it("한 종목 일봉 실패는 그 종목만 · 유니버스 실패는 관심 · 보유 · 국면 기준으로", async () => {
    const { refresh, saved } = setup({
      universe: async () => {
        throw new Error("db down");
      },
      dailyFail: ["DOGE"],
    });
    const result = await refresh.execute();
    assert.deepEqual(saved[0]!.map((r) => r.symbol), ["BTC", "KAVA"]);
    assert.deepEqual(result.failed, ["DOGE"]);
  });

  it("공포탐욕이 실패해도 나머지 셋으로 낸다", async () => {
    const { refresh, saved } = setup({ fearGreed: null });
    await refresh.execute();
    assert.equal(saved[0]![0]!.fearGreedIndex, undefined);
  });
});

describe("심리 입력 · 신선도 경계(domain)", () => {
  const ok = { currentPrice: 100, change24h: 1, high24h: 101, low24h: 99, tradeValue24h: 10, dailyTradeValues: [10] };
  it("점수를 낼 수 있는 입력만", () => {
    const cases: Array<[string, typeof ok, boolean]> = [
      ["정상", ok, true],
      ["가격 0", { ...ok, currentPrice: 0 }, false],
      ["가격 NaN", { ...ok, currentPrice: Number.NaN }, false],
      ["변동률 NaN", { ...ok, change24h: Number.NaN }, false],
      ["고가 Infinity", { ...ok, high24h: Number.POSITIVE_INFINITY }, false],
      ["일봉 없음", { ...ok, dailyTradeValues: [] }, false],
      ["일봉 거래대금 0", { ...ok, dailyTradeValues: [0, 0] }, false],
    ];
    for (const [name, input, usable] of cases) assert.equal(sentimentInputsUsable(input), usable, name);
  });

  it("신선 경계 = 지금 − 최대 나이", () => {
    assert.equal(sentimentFreshSince(NOW, MAX_AGE).toISOString(), "2026-12-02T05:07:00.000Z");
  });
});

describe("market 공개 API — 심리는 신선한 것만", () => {
  it("latestSentiments · latestSentiment 가 최대 나이로 자른 시각을 저장소에 넘긴다", async () => {
    const asked: Date[] = [];
    const app = createMarketApplication({
      sentiments: {
        findLatestMany: async (_symbols: string[], since: Date) => {
          asked.push(since);
          return [];
        },
      },
      assets: {},
      watchlist: {},
      prices: {},
      collection: { heldCryptoSymbols: async () => [] },
      judgment: { cryptoUniverse: { topN: 0, minDailyBars: 60 }, sentimentMaxAgeMs: MAX_AGE, whaleMaxAgeMs: 24 * 3_600_000, sentimentPinned: ["BTC"] },
    } as unknown as Parameters<typeof createMarketApplication>[0]);
    const before = Date.now();
    await app.api.latestSentiments(["BTC"]);
    assert.equal(await app.api.latestSentiment("BTC"), null);
    const after = Date.now();
    assert.equal(asked.length, 2);
    for (const since of asked) {
      assert.ok(since.getTime() >= before - MAX_AGE && since.getTime() <= after - MAX_AGE);
    }
  });
});
