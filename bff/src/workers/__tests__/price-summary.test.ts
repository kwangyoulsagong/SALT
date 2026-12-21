import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyTally, isFreshFeed, summaryLine } from "../price-summary";

// 모니터(ops/collect-monitor logtail.mjs)가 이 모양을 읽는다 — 바뀌면 이 시험과 그 파서가 같이 바뀌어야 한다
test("10분 요약 한 줄 — 모니터가 읽는 모양", () => {
  const line = summaryLine(
    { flushes: 120, watchlistFailures: 1, holdingFailures: 0 },
    { subscribed: 104, cached: 101, lastPriceAt: 1_000 },
    4_400,
  );
  assert.equal(line, "📊 BFF 시세 10분: 반영 120 · 관심 실패 1 · 보유 실패 0 · 구독 104 · 캐시 101 · 마지막 시세 3초 전");
});

test("아직 시세를 못 받았으면 마지막 시세는 '-'", () => {
  const line = summaryLine(emptyTally(), { subscribed: 0, cached: 0, lastPriceAt: null }, 0);
  assert.match(line, /반영 0 · 관심 실패 0 · 보유 실패 0 · 구독 0 · 캐시 0 · 마지막 시세 -$/);
});

test("묵은 시세는 반영하지 않는다 — 60초 안에 받은 것만 지금 가격이다(BFF-REQ-155)", () => {
  assert.equal(isFreshFeed(null, 100_000), false);
  assert.equal(isFreshFeed(40_000, 100_000), true);
  assert.equal(isFreshFeed(39_999, 100_000), false);
});
