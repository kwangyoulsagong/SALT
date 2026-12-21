import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Candle, StoredKrStockQuote } from "../../domain";
import { latestKrQuotes } from "../lib/latestKrQuotes";

const day = (d: string) => new Date(Date.parse(`${d}T00:00:00+09:00`));
const bar = (d: string, close: number): Candle => ({ open: close - 100, high: close + 500, low: close - 900, close, volume: 1234, timestamp: day(d) });
const quote = (at: string, over: Partial<StoredKrStockQuote> = {}) =>
  ({ code: "010950", price: 103_100, change: 100, changeRate: 0.1, volume: 1n, tradeValue: 5, marketCap: 103_100_000, eps: 9_320, bps: 46_600,
    per: 11, pbr: 2.2, upperLimit: 1, lowerLimit: 1, week52High: 1, week52Low: 1, foreignRate: 7, basePrice: 1, lastTradeAt: new Date(at),
    priceUpdatedAt: new Date(at), feed: "poll_1m", ...over }) as StoredKrStockQuote;
const BARS = [bar("2026-12-17", 95_000), bar("2026-12-18", 93_200)];

describe("latestKrQuotes", () => {
  it("받고 있는 종목은 일봉을 읽지 않는다 — 멈춘 종목만", async () => {
    const asked: string[] = [];
    const store = {
      quotes: async () => [quote("2026-12-21T10:59:00+09:00", { code: "005930" }), quote("2026-11-17T15:30:00+09:00")],
      candles: async (code: string) => (asked.push(code), BARS),
    };
    const out = await latestKrQuotes(store as never, ["005930", "010950"], new Date("2026-12-21T11:00:00+09:00"));
    assert.deepEqual([asked, out.map((q) => q.price)], [["010950"], [103_100, 93_200]]);
  });
});
