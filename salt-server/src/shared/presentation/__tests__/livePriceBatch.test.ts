import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { z } from "zod";

import { livePriceRowBase, partitionLivePrices } from "../livePriceBatch";

/**
 * 불변식(SRV-REQ-067): 한 행이 배치를 깨지 않는다 — 가격은 양의 유한수 · 변동률은 유한수인 행만 반영, 나머지 행은 건너뛴다.
 * 2026-12-02 15:06 KST 신규 상장 코인 하나(`currentPrice: null`)가 관심 목록 시세 반영 배치 전체를 5초마다 500 으로 만들었다.
 * 경로별 행 스키마(관심 목록 · 보유)는 각 컨텍스트 `presentation/__tests__/livePriceRows.test.ts`
 */
const row = livePriceRowBase.extend({ priceChange24h: z.number().finite() });

describe("시세 일괄 반영 입력 경계", () => {
  const ok = { symbol: "BTC", currentPrice: 80_266_000, priceChange24h: -1.2 };

  it("허용 · 거절 경계 표", () => {
    const cases: Array<[string, unknown, boolean]> = [
      ["정상", ok, true],
      ["변동률 0 · 음수 허용", { ...ok, priceChange24h: 0 }, true],
      ["소수 가격", { ...ok, currentPrice: 0.0012 }, true],
      ["가격 null(체결 전 신규 상장)", { ...ok, currentPrice: null }, false],
      ["변동률 null", { ...ok, priceChange24h: null }, false],
      ["가격 없음(undefined)", { symbol: "BTC", priceChange24h: 1 }, false],
      ["변동률 없음", { symbol: "BTC", currentPrice: 1 }, false],
      ["가격 NaN", { ...ok, currentPrice: Number.NaN }, false],
      ["가격 Infinity", { ...ok, currentPrice: Number.POSITIVE_INFINITY }, false],
      ["변동률 -Infinity", { ...ok, priceChange24h: Number.NEGATIVE_INFINITY }, false],
      ["가격 문자열", { ...ok, currentPrice: "1000" }, false],
      ["가격 0", { ...ok, currentPrice: 0 }, false],
      ["가격 음수", { ...ok, currentPrice: -1 }, false],
      ["심볼 빈 문자열", { ...ok, symbol: " " }, false],
      ["심볼 숫자", { ...ok, symbol: 1 }, false],
      ["행이 null", null, false],
      ["행이 문자열", "BTC", false],
    ];
    for (const [name, item, accepted] of cases) {
      const { rows, skipped } = partitionLivePrices([item], row, "test-table");
      assert.equal(rows.length, accepted ? 1 : 0, name);
      assert.equal(skipped.length, accepted ? 0 : 1, name);
    }
  });

  it("틀린 행 하나가 나머지를 막지 않는다 — 실제 사고 모양(RITUAL null)", () => {
    const { rows, skipped } = partitionLivePrices(
      [ok, { symbol: "ritual", currentPrice: null, priceChange24h: null }, { symbol: "ETH", currentPrice: 2_235_000, priceChange24h: 0.4 }],
      row,
      "test-incident"
    );
    assert.deepEqual(rows.map((r) => r.symbol), ["BTC", "ETH"]);
    assert.deepEqual(skipped, ["RITUAL"]);
  });

  it("배열이 아니면 요청이 틀린 것 — ZodError(400) · 빈 배열은 0행", () => {
    for (const bad of [undefined, null, {}, "x", 1]) {
      assert.throws(() => partitionLivePrices(bad, row, "test-bad"), z.ZodError, JSON.stringify(bad));
    }
    assert.deepEqual(partitionLivePrices([], row, "test-empty"), { rows: [], skipped: [] });
  });
});
