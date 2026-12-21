import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Candle } from "../Candle";
import { type StoredKrStockQuote, krFeedState, quoteFromDailyBar } from "../KrStock";

/** SRV-REQ-272 — 유니버스에서 빠져 멈춘 종목은 마지막 일봉 종가로. 값은 2026-12-21 S-Oil 실측(11-17 103,100원 · 12-18 93,200원) */
const day = (d: string) => new Date(Date.parse(`${d}T00:00:00+09:00`));
const bar = (d: string, close: number): Candle => ({ open: close - 100, high: close + 500, low: close - 900, close, volume: 1234, timestamp: day(d) });
const quote = (at: string, over: Partial<StoredKrStockQuote> = {}) =>
  ({ code: "010950", price: 103_100, change: 100, changeRate: 0.1, volume: 1n, tradeValue: 5, marketCap: 103_100_000, eps: 9_320, bps: 46_600,
    per: 11, pbr: 2.2, upperLimit: 1, lowerLimit: 1, week52High: 1, week52Low: 1, foreignRate: 7, basePrice: 1, lastTradeAt: new Date(at),
    priceUpdatedAt: new Date(at), feed: "poll_1m", ...over }) as StoredKrStockQuote;
const BARS = [bar("2026-12-17", 95_000), bar("2026-12-18", 93_200)];

describe("quoteFromDailyBar", () => {
  it("일봉이 더 새것이면 그 종가 · 전일 대비 · 그날 15:30", () => {
    const q = quoteFromDailyBar(quote("2026-11-17T15:30:00+09:00"), BARS);
    assert.deepEqual([q.price, q.change, q.changeRate, q.priceUpdatedAt.toISOString(), q.dailyOnly], [93_200, -1_800, -1.89, "2026-12-18T06:30:00.000Z", true]);
    assert.deepEqual([q.marketCap, q.per, q.pbr, q.highPrice, q.lowPrice, q.volume], [93_200_000, 10, 2, 93_700, 92_300, 1234n]);
    assert.deepEqual([q.upperLimit, q.week52High, q.foreignRate, q.lastTradeAt], [null, null, null, null]);
  });
  for (const [name, at] of [["같은 날 받은 시세", "2026-12-18T15:31:00+09:00"], ["더 새 시세(오늘 장중)", "2026-12-21T10:00:00+09:00"]] as const)
    it(`${name}면 그대로`, () => { const q = quote(at); assert.equal(quoteFromDailyBar(q, BARS), q); });
  it("일봉이 없으면 그대로 · 적자면 PER 은 비운다", () => {
    const q = quote("2026-11-17T15:30:00+09:00");
    assert.equal(quoteFromDailyBar(q, []), q);
    assert.equal(quoteFromDailyBar(quote("2026-11-17T15:30:00+09:00", { eps: -10 }), BARS).per, null);
  });
  it("화면엔 종가라고 말한다 — 장중에도 stale 이 아니라 daily_close", () => {
    const regular = { session: "regular" } as never;
    const now = new Date("2026-12-21T11:00:00+09:00");
    const q = quote("2026-11-17T15:30:00+09:00");
    assert.equal(krFeedState(quoteFromDailyBar(q, BARS), now, regular), "daily_close");
    assert.equal(krFeedState(q, now, regular), "stale");
  });
});
