import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { partitionLivePrices } from "../../../shared/presentation/livePriceBatch";
import { holdingPriceRowSchema } from "../dto/portfolio.dto";

/** 보유 평가 갱신 행(SRV-REQ-067) — 관심 목록과 같은 경계, 변동률은 받지 않는다 */
describe("보유 평가 갱신 행", () => {
  it("가격이 양의 유한수가 아닌 행만 건너뛴다", () => {
    const { rows, skipped } = partitionLivePrices(
      [{ symbol: "BTC", currentPrice: 1 }, { symbol: "NEW", currentPrice: null }, { symbol: "X", currentPrice: "1" }, { symbol: "Z", currentPrice: 0 }],
      holdingPriceRowSchema,
      "test-holdings"
    );
    assert.deepEqual(rows, [{ symbol: "BTC", currentPrice: 1 }]);
    assert.deepEqual(skipped, ["NEW", "X", "Z"]);
  });
});
