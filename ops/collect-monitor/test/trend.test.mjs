import assert from "node:assert/strict";
import { test } from "node:test";

import { ageTrend, kisTrend, sleepBands, stateTrend } from "../src/trend.mjs";

const M = 60_000;
const now = Date.parse("2026-12-07T03:05:00Z");
const tick = (minAgo, r) => ({ t: now - minAgo * M, r });

// 칸마다 마지막 회차를 센다 · 빈 칸은 gap(0 으로 채우지 않는다) · 백필은 세지 않는다(OPS-006-14)
test("상태 추이 — 마지막 회차 · 빈 칸 · 백필 제외 · 멈춤은 중단", () => {
  const ticks = [
    tick(3, { A: ["ok", 1], B: ["warn", 50], C: ["crit", 300], B1: ["run", null, 5] }),
    tick(1, { A: ["ok", 1], B: ["ok", 2], C: ["crit", 302], B1: ["stall", null, 5] }),
    tick(60, { A: ["unk"], B: ["rest"], C: ["ok", 1] }),
  ];
  const tr = stateTrend(ticks, now, "24h", new Set(["B1"]));
  assert.equal(tr.length, 144);
  const lastBucket = tr.at(-1);
  assert.deepEqual({ ok: lastBucket.ok, warn: lastBucket.warn, crit: lastBucket.crit, problems: lastBucket.problems }, { ok: 2, warn: 0, crit: 1, problems: 1 });
  const hourAgo = tr.find((b) => !b.gap && b.t <= now - 60 * M && b.t + 10 * M > now - 60 * M);
  assert.deepEqual({ unk: hourAgo.unk, rest: hourAgo.rest, ok: hourAgo.ok, problems: hourAgo.problems }, { unk: 1, rest: 1, ok: 1, problems: 1 });
  assert.equal(tr.filter((b) => b.gap).length, 142);
  // 백필을 빼지 않으면 멈춤이 중단으로 들어간다
  assert.equal(stateTrend(ticks, now).at(-1).crit, 2);
  assert.equal(stateTrend(ticks, now, "7d").length, 168);
});

test("KIS 추이 — 30분 칸에 더함 · 줄 없는 칸은 gap", () => {
  const facts = [
    // 03:01 · 03:04 — 같은 30분 칸(03:00~03:30)
    { k: "kis", t: now - 4 * M, calls: 300, over: 6 },
    { k: "kis", t: now - 1 * M, calls: 280, over: 0 },
    { k: "sleep", t: now - 2 * M },
    { k: "kis", t: now - 25 * 60 * M, calls: 999, over: 9 },
  ];
  const k = kisTrend(facts, now);
  assert.equal(k.length, 48);
  const filled = k.filter((b) => !b.gap);
  assert.equal(filled.length, 1);
  assert.deepEqual({ calls: filled[0].calls, over: filled[0].over }, { calls: 580, over: 6 });
});

test("나이 추이 — 10분 칸 마지막 값 · 없는 칸 null", () => {
  const ticks = [tick(2, { A: ["ok", 7] }), tick(4, { A: ["ok", 5] }), tick(90, { A: ["warn", 70] })];
  const a = ageTrend(ticks, now, ["A", "Z"]);
  assert.equal(a.ages.A.length, 144);
  assert.equal(a.ages.A.at(-1), 7);
  assert.equal(a.ages.A.filter((v) => v != null).length, 2);
  assert.ok(a.ages.Z.every((v) => v == null));
});

test("수면 띠 — 범위 앞에서 자름 · 범위 밖은 뺌", () => {
  const s = [[now - 30 * 3600_000, now - 29 * 3600_000], [now - 25 * 3600_000, now - 23 * 3600_000], [now - 60 * M, now - 50 * M]];
  const b = sleepBands(s, now);
  assert.equal(b.length, 2);
  assert.ok(b[0][0] > now - 25 * 3600_000);
});
