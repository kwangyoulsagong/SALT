import assert from "node:assert/strict";
import { test } from "node:test";

import { dur, jobName, kstFull, kstTimes, opsCheckLine, triadLine } from "../src/words.mjs";

// 판정 문장은 사람 말 — 원천 이름이 화면에 그대로 새지 않는다(OPS-006-05, 2026-12-07)
test("예측 점검 한 줄 — 주제 · 상태를 바꾸고 ISO 시각은 서울로", () => {
  assert.equal(
    opsCheckLine({ subject: "ledger:judgment_ledger", status: "missing", detail: "최근 7일 중 2일 없음(11-30, 12-01)" }),
    "판단 원장 빠짐 — 최근 7일 중 2일 없음(11-30, 12-01)",
  );
  assert.equal(
    opsCheckLine({ subject: "ledger:target_weight_live", status: "due", detail: "2026-12-07 비중 아직 없음 · 마감 2026-12-08T00:00:00+00:00" }),
    "목표 비중 원장 마감 전 — 2026-12-07 비중 아직 없음 · 마감 12-08 09:00",
  );
  // 사전에 없는 이름은 그대로(지우지 않는다)
  assert.equal(opsCheckLine({ subject: "new_thing", status: "weird" }), "new_thing weird");
});

test("ISO 시각 — Z · 오프셋 · 초 없음 · 소수 초, 날짜만은 그대로", () => {
  assert.equal(kstTimes("a 2026-12-07T15:00:00Z b"), "a 12-08 00:00 b");
  assert.equal(kstTimes("2026-12-07T23:30+09:00"), "12-07 23:30");
  assert.equal(kstTimes("2026-12-07T01:02:03.456Z"), "12-07 10:02");
  assert.equal(kstTimes("목표 2025-12-07"), "목표 2025-12-07");
  // 해가 걸리는 자리는 해까지 — 백필 위치(목표가 지난해)
  assert.equal(kstFull("2026-08-05T18:47:36.000Z"), "2026-08-06 03:47");
});

test("3종 결함 꼬리 — 칸 이름 · 끝의 중복 합", () => {
  assert.equal(
    triadLine("crypto.long_term 0/30 · crypto.scalp 1/30 · kr_stock.long_term 0/53 · kr_stock.scalp 2/53 · 합 3"),
    "코인 장기 0/30 · 코인 단타 1/30 · 국내 장기 0/53 · 국내 단타 2/53",
  );
});

test("작업 이름 · 분", () => {
  assert.equal(jobName("kr-full-daily-candles"), "국내 전 종목 일봉");
  assert.equal(jobName("brand-new-job"), "brand-new-job");
  assert.equal(dur(45), "45분");
  assert.equal(dur(240), "4시간");
  assert.equal(dur(150), "2시간 30분");
  assert.equal(dur(179.8), "3시간");
  assert.equal(dur(4320), "3일");
});
