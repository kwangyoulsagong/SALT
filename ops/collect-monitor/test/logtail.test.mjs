// 로그 꼬리(OPS-006 FR-7) — 실제 서버 줄 모양 · 시각 없는 줄 · 자정 넘는 수면 · 회전 뒤 처음부터
import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, mkdtempSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { kisSummary, parseLines, readTail, triadSummary } from "../src/logtail.mjs";

const SAMPLE = [
  "2026-12-02 15:10:00 [info]: 📊 KIS 10분(호출/실패/초과): CTCA0903R 2/2/0 · FHKST03010100 56/0/0 · FHKST01010100 103/0/2 · 초과율 1.2% · 상태 ok · 연속 실패 0 · 오늘 토큰 0",
  "\x1b[32m2026-12-02 15:10:00 [info]: 🧩 3종 결함 10분: kr_stock.long_term 0/53 · kr_stock.scalp 0/53 · 합 0\x1b[39m",
  "plain console line without time",
  "2026-12-03 00:22:41 [info]: 💤→☀️ 수면 23:55~00:22(27분) — 따라잡기 시작",
  "2026-12-03 00:24:00 [info]: ☀️ 깸 따라잡기 끝 — 구독 3",
  '2026-12-03 00:25:02 [warn]: 이벤트 루프 막힘 {"maxMs":243,"p99Ms":137,"jobs":["kr-news-backfill"]}',
].join("\n");

test("서버 줄 → 사실", () => {
  const { facts } = parseLines(SAMPLE);
  const kis = facts.find((f) => f.k === "kis");
  assert.deepEqual([kis.calls, kis.fails, kis.over, kis.consec], [161, 2, 2, 0]);
  assert.equal(facts.find((f) => f.k === "triad").sum, 0);
  const sleep = facts.find((f) => f.k === "sleep");
  assert.equal(sleep.to - sleep.from, 27 * 60_000); // 자정을 넘었다
  assert.equal(new Date(sleep.from).toISOString(), "2026-12-02T14:55:00.000Z");
  assert.equal(facts.find((f) => f.k === "loop").maxMs, 243);
  assert.ok(facts.some((f) => f.k === "wakeDone"));
});

test("시각 없는 줄은 앞 줄의 시각을 빌린다", () => {
  const { facts } = parseLines("2026-12-02 15:20:00 [info]: x\n🧩 3종 결함 10분: a · 합 3");
  assert.equal(facts[0].t, Date.parse("2026-12-02T15:20:00+09:00"));
  assert.equal(facts[0].sum, 3);
});

test("KIS 요약 — 1시간 합 · 연속 실패면 중단", () => {
  const now = Date.parse("2026-12-02T15:30:00+09:00");
  const facts = [
    { k: "kis", t: now - 20 * 60_000, calls: 100, over: 2, consec: 0, tokens: 0 },
    { k: "kis", t: now - 10 * 60_000, calls: 100, over: 0, consec: 2, tokens: 1 },
    { k: "kis", t: now - 2 * 3_600_000, calls: 100, over: 50, consec: 0, tokens: 0 },
  ];
  const s = kisSummary(facts, now);
  assert.equal(s.value, 1);
  assert.equal(s.force, "crit");
  assert.equal(kisSummary([], now).value, null);
  assert.equal(triadSummary([{ k: "triad", t: 1, sum: 4, detail: "x" }]).value, 4);
});

test("꼬리 읽기 — 이어 읽기 · 덜 쓴 줄 미룸 · 회전 뒤 처음부터", () => {
  const dir = mkdtempSync(join(tmpdir(), "cm-"));
  const f = join(dir, "salt-server.log");
  writeFileSync(f, "2026-12-02 15:10:00 [info]: 🧩 3종 결함 10분: a · 합 1\n2026-12-02 15:20:00 [info]: 🧩 3종 결함 10분: a · 합");
  let r = readTail(f, {});
  assert.equal(r.facts.length, 1);
  appendFileSync(f, " 2\n");
  r = readTail(f, r.state);
  assert.deepEqual(r.facts.map((x) => x.sum), [2]);
  // 자정 회전 — 같은 이름이 새 파일
  renameSync(f, `${f}.old`);
  writeFileSync(f, "2026-12-03 00:00:10 [info]: 🧩 3종 결함 10분: a · 합 5\n");
  r = readTail(f, r.state);
  assert.deepEqual(r.facts.map((x) => x.sum), [5]);
});

test("꼬리 첫 읽기를 줄 중간부터 하면 잘린 첫 줄은 버린다", () => {
  const dir = mkdtempSync(join(tmpdir(), "cm-"));
  const f = join(dir, "salt-server.log");
  const head = "2026-12-02 15:09:00 [info]: 옛 줄 안에 시각 글자 ";
  const frag = "2026-11-01 00:00:00 [info]: 🧩 3종 결함 10분: q · 합 9\n";
  const tail = "2026-12-02 15:10:00 [info]: 🧩 3종 결함 10분: a · 합 1\n";
  writeFileSync(f, head + frag + tail);
  const r = readTail(f, {}, "server", Buffer.byteLength(frag + tail));
  assert.deepEqual(r.facts.map((x) => x.sum), [1]);
});
