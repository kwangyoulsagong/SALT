import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { MarketApi } from "../../../market/application/api";
import type { PortfolioApi } from "../../../portfolio/application/api";
import { TrackedAssetAdapter } from "../TrackedAssetAdapter";

/**
 * 추적 자산(SRV-REQ-068) — 관심 · 보유가 비어도 코인 판단 유니버스가 남는다. 2026-11-20 뒤 관심 6(전부 국내) · 코인 보유 0 이라
 * 원장 코인 행이 0 이던 상태를 그대로 넣는다
 */
describe("TrackedAssetAdapter", () => {
  const market = (over: Partial<MarketApi> = {}) =>
    ({
      watchedSymbols: async () => [],
      krJudgmentUniverse: async () => ["005930", "000660"],
      cryptoJudgmentUniverse: async () => ["BTC", "ETH", "XRP"],
      ...over,
    }) as unknown as MarketApi;
  const portfolio = (held: string[] = []) => ({ heldSymbols: async () => held }) as unknown as PortfolioApi;

  it("관심 · 보유 0 이어도 코인 유니버스 + 국내 유니버스", async () => {
    const symbols = await new TrackedAssetAdapter(market(), portfolio()).listTrackedSymbols();
    assert.deepEqual(symbols, ["000660", "005930", "BTC", "ETH", "XRP"]);
  });

  it("관심 · 보유를 합치고 대문자 · 중복을 접는다", async () => {
    const symbols = await new TrackedAssetAdapter(market({ watchedSymbols: async () => ["doge", "btc"] }), portfolio(["KAVA"])).listTrackedSymbols();
    assert.deepEqual(symbols, ["000660", "005930", "BTC", "DOGE", "ETH", "KAVA", "XRP"]);
  });

  it("유니버스 조회가 실패해도 관심 · 보유 · 국내로 이어 간다", async () => {
    const broken = market({
      watchedSymbols: async () => ["DOGE"],
      cryptoJudgmentUniverse: async () => {
        throw new Error("db down");
      },
    });
    assert.deepEqual(await new TrackedAssetAdapter(broken, portfolio()).listTrackedSymbols(), ["000660", "005930", "DOGE"]);
  });
});
