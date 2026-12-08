import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  change24hAmountOf,
  headlineTitleOf,
  MarketSummaryTag,
  storedSparkline,
  summaryTagsOf,
} from "../index";

describe("summaryTagsOf — 방향을 말하지 않는 태그 (SRV-REQ-036)", () => {
  const policy = { wideMoveRate: 5 };

  it("임계 이상이면 오름 · 내림 모두 wide_move 하나다", () => {
    assert.deepEqual(summaryTagsOf(5, policy), [MarketSummaryTag.WideMove]);
    assert.deepEqual(summaryTagsOf(-7.2, policy), [MarketSummaryTag.WideMove]);
  });

  it("임계 미만이면 태그가 없다", () => {
    assert.deepEqual(summaryTagsOf(4.99, policy), []);
    assert.deepEqual(summaryTagsOf(0, policy), []);
  });
});

describe("change24hAmountOf — 변동률로 기준가를 되짚는다", () => {
  it("현재가 110, +10% 면 기준가 100 → +10", () => {
    assert.ok(Math.abs(change24hAmountOf(110, 10)! - 10) < 1e-9);
  });

  it("현재가 90, -10% 면 기준가 100 → -10", () => {
    assert.ok(Math.abs(change24hAmountOf(90, -10)! + 10) < 1e-9);
  });

  it("변동 0 이면 0", () => {
    assert.equal(change24hAmountOf(1000, 0), 0);
  });

  it("가격이 없거나 -100% 이하면 null — 0 으로 떨어뜨리지 않는다", () => {
    assert.equal(change24hAmountOf(0, 3), null);
    assert.equal(change24hAmountOf(100, -100), null);
    assert.equal(change24hAmountOf(100, Number.NaN), null);
  });
});

describe("headlineTitleOf — 매체 꼬리 떼기", () => {
  it("끝의 ' - 매체' 만 뗀다", () => {
    assert.equal(headlineTitleOf("비트코인 8만 5천 달러 돌파 - Investing.com 한국어"), "비트코인 8만 5천 달러 돌파");
  });
  it("꼬리가 없으면 그대로", () => {
    assert.equal(headlineTitleOf("Whitehats move 52 bitcoin"), "Whitehats move 52 bitcoin");
  });
});

describe("storedSparkline — 저장 봉으로 그려도 되나 (SRV-REQ-256 FR-5)", () => {
  const STEP = 5 * 60 * 1000;
  const spec = { unit: 5, count: 4 };
  // 지금 = 10:07:30 UTC → 지금 봉 10:05, 창 = 09:50 · 09:55 · 10:00 (+ 지금 봉 10:05)
  const now = Date.UTC(2026, 11, 8, 10, 7, 30);
  const current = Math.floor(now / STEP) * STEP;
  const bar = (stepsBack: number, close: number) => ({ timestamp: new Date(current - stepsBack * STEP), close });
  const full = [bar(3, 10), bar(2, 11), bar(1, 12), bar(0, 12.5)];
  const freshTip = { price: 13, updatedAt: new Date(now - 30_000) };

  const cases: Array<[string, Array<{ timestamp: Date; close: number }>, typeof freshTip | null, number[] | null]> = [
    ["창이 빠짐없고 지금 봉까지 있으면 — 마감 종가 + 끝점 현재가", full, freshTip, [10, 11, 12, 13]],
    ["창 밖 앞 봉 · 순서는 상관없다", [bar(5, 1), ...full].reverse(), freshTip, [10, 11, 12, 13]],
    ["가운데 봉 하나 빔(맥이 잔 구간) → 거래소", [bar(3, 10), bar(1, 12), bar(0, 12.5)], freshTip, null],
    ["맨 앞 봉 빔(새 상장 · 보관 경계) → 거래소", [bar(2, 11), bar(1, 12), bar(0, 12.5)], freshTip, null],
    ["지금 봉 없음(이번 회차 수집 전 — 직전 봉 종가가 시작 무렵 값일 수 있다) → 거래소", full.slice(0, 3), freshTip, null],
    ["현재가가 2분 넘게 묵음 → 거래소", full, { price: 13, updatedAt: new Date(now - 121_000) }, null],
    ["현재가 시각 없음 → 거래소", full, { price: 13, updatedAt: null } as never, null],
    ["현재가 0 → 거래소", full, { price: 0, updatedAt: new Date(now) }, null],
    ["종가 0 인 봉 → 거래소", [bar(3, 10), bar(2, 0), bar(1, 12), bar(0, 12.5)], freshTip, null],
    ["저장 봉 없음 → 거래소", [], freshTip, null],
  ];
  for (const [name, bars, tip, expected] of cases) {
    it(name, () => assert.deepEqual(storedSparkline(bars, now, tip, spec), expected));
  }

  it("5분 경계 바로 뒤 — 지금 봉이 새 봉으로 바뀌면 그 봉이 있어야 한다", () => {
    const justAfter = current + STEP + 1_000; // 10:10:01 — 지금 봉 10:10
    assert.equal(storedSparkline(full, justAfter, { price: 13, updatedAt: new Date(justAfter) }, spec), null);
    const collected = [...full.slice(1), { timestamp: new Date(current + STEP), close: 13 }];
    assert.deepEqual(storedSparkline(collected, justAfter, { price: 13.2, updatedAt: new Date(justAfter) }, spec), [11, 12, 12.5, 13.2]);
  });
});
