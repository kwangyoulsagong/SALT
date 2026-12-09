import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ExchangeQuotePort, MarketAssetRepository, MarketListing, Quote } from "../../domain";
import { RELIST_COOLDOWN_MS, SyncMarketListings, UpdateAllMarketPrices } from "../SyncMarketData";

/**
 * 시세 갱신 — 거래소가 답하지 않은 종목이 있으면 상장 목록을 다시 맞춘다(`SRV-REQ-258`).
 * 12-09 14:02 CPOOL 상장 폐지 뒤 6시간 동기화까지 활성으로 남아 매분 갱신이 404 였다.
 */
const quote = (symbol: string): Quote => ({
  symbol,
  market: `KRW-${symbol}`,
  currentPrice: 1,
  change24h: 0,
  high24h: 1,
  low24h: 1,
  volume24h: 1,
  tradeValue24h: 1,
  timestamp: new Date("2026-12-09T05:00:00Z"),
});

const setup = (active: string[], answered: (batch: string[]) => string[]) => {
  const applied: string[] = [];
  let relists = 0;
  const assets = {
    activeSymbols: async () => active,
    applyQuotes: async (quotes: Quote[]) => void applied.push(...quotes.map((q) => q.symbol)),
  } as unknown as MarketAssetRepository;
  const exchange = {
    currentPrices: async (batch: string[]) => answered(batch).map(quote),
  } as unknown as ExchangeQuotePort;
  let clock = 0;
  const useCase = new UpdateAllMarketPrices(assets, exchange, { execute: async () => (relists++, { markets: 0 }) }, () => clock);
  return {
    useCase,
    applied,
    relists: () => relists,
    advance: (ms: number) => void (clock += ms),
  };
};

describe("시세 갱신 — 답 없는 종목 (SRV-REQ-258)", () => {
  it("모두 답하면 상장 목록을 다시 맞추지 않는다", async () => {
    const t = setup(["BTC", "ETH"], (b) => b);
    assert.deepEqual(await t.useCase.execute(), { updated: 2, missing: 0 });
    assert.equal(t.relists(), 0);
  });

  it("답 없는 종목이 있으면 나머지는 반영하고 회차 끝에 한 번 다시 맞춘다", async () => {
    const active = Array.from({ length: 250 }, (_, i) => `C${i}`).concat("CPOOL");
    const t = setup(active, (b) => b.filter((s) => s !== "CPOOL"));
    assert.deepEqual(await t.useCase.execute(), { updated: 250, missing: 1 });
    assert.equal(t.applied.length, 250);
    assert.equal(t.relists(), 1);
  });

  it("대소문자가 달라도 답한 것으로 본다", async () => {
    const t = setup(["btc"], () => ["BTC"]);
    assert.deepEqual(await t.useCase.execute(), { updated: 1, missing: 0 });
    assert.equal(t.relists(), 0);
  });

  it("계속 빠지는 종목은 30분에 한 번만 다시 맞춘다", async () => {
    const t = setup(["BTC", "GONE"], () => ["BTC"]);
    await t.useCase.execute();
    t.advance(RELIST_COOLDOWN_MS - 1);
    await t.useCase.execute();
    assert.equal(t.relists(), 1);
    t.advance(1);
    await t.useCase.execute();
    assert.equal(t.relists(), 2);
  });
});

describe("상장 목록 동기화 — 빈 목록 (SRV-REQ-258)", () => {
  it("거래소가 빈 목록을 주면 아무것도 상장 폐지로 찍지 않고 실패한다", async () => {
    let delisted: string[] | null = null;
    const assets = {
      upsertListings: async () => undefined,
      markDelistedExcept: async (s: string[]) => void (delisted = s),
    } as unknown as MarketAssetRepository;
    const exchange = { krwMarkets: async (): Promise<MarketListing[]> => [] } as unknown as ExchangeQuotePort;
    await assert.rejects(new SyncMarketListings(assets, exchange).execute());
    assert.equal(delisted, null);
  });
});
