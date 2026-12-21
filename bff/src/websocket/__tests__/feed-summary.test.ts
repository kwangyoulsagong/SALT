import assert from "node:assert/strict";
import { test } from "node:test";

import { screenSummaryLine } from "../feed-summary";

// 모니터 파서(ops/collect-monitor/test/bffScreen.test.mjs)가 같은 문장을 읽는다
test("화면 시세 요약 줄 모양", () => {
  assert.equal(screenSummaryLine({ clients: 2, subscribed: 307, lastPriceAt: 1_000 }, 4_000), "📊 BFF 화면 시세 10분: 접속 2 · 구독 307 · 마지막 시세 3초 전");
  assert.equal(screenSummaryLine({ clients: 0, subscribed: 0, lastPriceAt: null }, 4_000), "📊 BFF 화면 시세 10분: 접속 0 · 구독 0 · 마지막 시세 -");
});
