// 잠 구간은 솎기 전 회차로 잰다(OPS-009) — 솎은 뒤 재면 이틀 지난 깨어 있던 시간의 9할이 잠이 됐다
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHistory } from "../src/history.mjs";
import { activeMinutes } from "../src/calendar.mjs";

const M = 60_000, D = 1440 * M;
const NOW = Date.parse("2026-12-21T12:00:00+09:00");
const awake = (h, from) => activeMinutes(from, NOW, { calendar: "crypto24" }, { sleeps: h.sleeps(NOW - 8 * D) });

test("닷새 내내 깨어 있었으면 나이도 닷새 — 메모리에서 솎아도, 재기동해 다시 읽어도", () => {
  const dir = mkdtempSync(join(tmpdir(), "hist-"));
  const h = createHistory(dir);
  h.load(NOW - 5 * D);
  for (let t = NOW - 5 * D; t <= NOW; t += M) h.appendTick({ t, r: {} });
  assert.equal(h.sleeps(0).length, 0);
  assert.equal(Math.round(awake(h, NOW - 5 * D)), 5 * 1440);
  const again = createHistory(dir);
  again.load(NOW);
  assert.equal(Math.round(awake(again, NOW - 4 * D)), 4 * 1440);
});

test("진짜 잠은 그대로 잠이다 — 나흘 전 8시간", () => {
  const dir = mkdtempSync(join(tmpdir(), "hist-"));
  const h = createHistory(dir);
  h.load(NOW - 5 * D);
  const lo = NOW - 4 * D, hi = lo + 480 * M;
  for (let t = NOW - 5 * D; t <= NOW; t += M) if (t <= lo || t >= hi) h.appendTick({ t, r: {} });
  assert.deepEqual(h.sleeps(0), [[lo + M, hi]]);
});
