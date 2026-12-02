// 시세 가드 경계 표(BFF-REQ-058) — 가격 · 등락률이 유한한 수이고 가격 > 0 인 티커만 시세가 된다
import { test } from "node:test";
import assert from "node:assert/strict";
import { isSendablePrice, toCryptoPrice } from "../upbit-ticker";

const base = { code: "KRW-BTC", trade_price: 100_000_000, signed_change_rate: 0.0123, signed_change_price: 1_200_000, timestamp: 1_796_190_000_000 };

test("허용 · 거절 경계", () => {
  const cases: Array<[string, Partial<typeof base> | Record<string, unknown>, boolean]> = [
    ["정상", {}, true],
    ["등락 금액 없음 — 가격은 쓴다", { signed_change_price: null }, true],
    ["등락률 0", { signed_change_rate: 0 }, true],
    ["거래 전 신규 상장 — 가격 null", { trade_price: null }, false],
    ["가격 undefined", { trade_price: undefined }, false],
    ["가격 NaN", { trade_price: Number.NaN }, false],
    ["가격 Infinity", { trade_price: Number.POSITIVE_INFINITY }, false],
    ["가격 문자열", { trade_price: "100" }, false],
    ["가격 0", { trade_price: 0 }, false],
    ["가격 음수", { trade_price: -1 }, false],
    ["등락률 null", { signed_change_rate: null }, false],
    ["시각 없음", { timestamp: null }, false],
  ];
  for (const [name, patch, ok] of cases) {
    const p = toCryptoPrice({ ...base, ...patch } as never);
    assert.equal(p !== null, ok, name);
  }
});

test("값은 옮기기만 한다 — 퍼센트 단위만 바꾼다", () => {
  const p = toCryptoPrice(base)!;
  assert.equal(p.symbol, "BTC");
  assert.equal(p.currentPrice, 100_000_000);
  assert.ok(Math.abs(p.change24h - 1.23) < 1e-9);
  assert.equal(p.change24hAmount, 1_200_000);
  assert.equal(p.assetType, "crypto");
});

test("보내기 전 거름 — 캐시에 남은 null 가격은 서버 묶음에 안 들어간다", () => {
  const cache = [
    { symbol: "BTC", currentPrice: 1, change24h: 0 },
    { symbol: "RITUAL", currentPrice: null, change24h: 0 },
    { symbol: "X", currentPrice: 5, change24h: Number.NaN },
  ];
  assert.deepEqual(cache.filter(isSendablePrice).map((c) => c.symbol), ["BTC"]);
});
