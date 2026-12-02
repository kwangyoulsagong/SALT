import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { partitionLivePrices } from "../../../shared/presentation/livePriceBatch";
import { watchlistPriceRowSchema } from "../dto/watchlist.dto";

/** 관심 목록 시세 반영 행(SRV-REQ-067) — 가격 · 변동률 둘 다 숫자여야 한다. 경계 전체 표는 `shared/presentation/__tests__/livePriceBatch.test.ts` */
describe("관심 목록 시세 반영 행", () => {
  it("가격 · 변동률 중 하나라도 null · NaN · 문자열이면 그 행만 건너뛴다", () => {
    const { rows, skipped } = partitionLivePrices(
      [
        { symbol: "BTC", currentPrice: 1, priceChange24h: 0.5 },
        { symbol: "RITUAL", currentPrice: null, priceChange24h: null },
        { symbol: "A", currentPrice: 1, priceChange24h: null },
        { symbol: "B", currentPrice: 1, priceChange24h: "1" },
      ],
      watchlistPriceRowSchema,
      "test-watchlist"
    );
    assert.deepEqual(rows, [{ symbol: "BTC", currentPrice: 1, priceChange24h: 0.5 }]);
    assert.deepEqual(skipped, ["RITUAL", "A", "B"]);
  });
});
