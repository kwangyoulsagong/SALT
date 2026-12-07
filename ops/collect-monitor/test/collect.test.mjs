// 한 회차 조립(OPS-006 AC 4 · 5 · 8) — 가짜 DB · launchd · 로그. 쿼리 하나 실패 · DB 끊김 · 프로세스 다운 · 재기동 뒤 로그 사실
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createMonitor } from "../src/collect.mjs";
import { createHistory } from "../src/history.mjs";
import { kisSummary } from "../src/logtail.mjs";

const list = JSON.parse(readFileSync(join(import.meta.dirname, "..", "collectors.json"), "utf8"));
const NOW = Date.parse("2026-12-02T14:40:00+09:00");
const iso = (minAgo) => new Date(NOW - minAgo * 60_000);

const fakeDb = ({ fail = [], down = false } = {}) => ({
  query: async (name) => {
    if (down) throw new Error("connect ECONNREFUSED 127.0.0.1:5432");
    if (fail.includes(name)) throw new Error("canceling statement due to statement timeout");
    if (name === "holidays") return { rows: [{ d: "2026-12-02", is_open: true }] };
    if (name === "ledger") return { rows: [{ job: "market-price-update", finished_at: iso(1), status: "ok" }] };
    if (name === "ledger_hour") return { rows: [{ job: "kr-quote-poll", status: "skipped", n: 45 }, { job: "kr-quote-poll", status: "ok", n: 15 }, { job: "news-dart", status: "failed", n: 1 }] };
    if (name === "opscheck") return { rows: [{ as_of: iso(30), subject: "daily", status: "ok" }] };
    if (name === "dbconn") return { rows: [{ value: 60, total: 100 }] };
    return { rows: [{ last_at: iso(1), value: 0, total: 1, pos: 1, target: 1, last_day: "2026-12-02" }] };
  },
});
const pids = (overrides = {}) => {
  const m = {};
  for (const l of ["server", "platform", "news", "bff-rest", "bff-ws", "bff-worker"]) m[`com.salt.${l}`] = { pid: 100, exit: 0 };
  for (const l of ["forecast-daily", "forecast-live", "forecast-intraday", "forecast-backfill"]) m[`com.salt.${l}`] = { pid: null, exit: 0 };
  return { ...m, ...overrides };
};
const make = (db, launchd = pids(), dir = mkdtempSync(join(tmpdir(), "cm-"))) => {
  const history = createHistory(dir);
  history.load(NOW);
  const io = { readTail: () => ({ facts: [], state: {} }), launchdList: async () => launchd, runTree: async () => ({ head: "abc", behind: 0, dirty: 0 }) };
  return { m: createMonitor({ db, history, list, io, clock: () => NOW }), history, dir };
};
const row = (s, id) => s.rows.find((r) => r.id === id);

test("쿼리 하나가 실패해도 다른 줄은 나온다 — 그 줄만 ?", async () => {
  const { m } = make(fakeDb({ fail: ["c1"] }));
  const s = await m.tick();
  assert.equal(row(s, "C1").state, "unk");
  assert.match(row(s, "C1").note, /timeout/);
  assert.equal(row(s, "C5").state, "ok");
  assert.equal(row(s, "P1").state, "ok");
  assert.equal(s.rows.length, list.collectors.length);
});

test("DB 연결 실패 — DB 줄 전부 ? (원인: DB) · 프로세스 줄은 그대로", async () => {
  const { m } = make(fakeDb({ down: true }));
  const s = await m.tick();
  assert.ok(s.dbError);
  assert.equal(row(s, "C1").state, "unk");
  assert.equal(row(s, "C1").cause, "DB");
  assert.equal(row(s, "P1").state, "ok");
});

test("서버 프로세스 다운 — 서버 수집기 줄은 '원인: 프로세스 server' 로 묶이고 롤업에 한 번만", async () => {
  const stale = { ...fakeDb(), query: async (n) => (["holidays", "ledger", "opscheck", "dbconn"].includes(n) ? fakeDb().query(n) : { rows: [{ last_at: iso(120), value: 0 }] }) };
  const { m } = make(stale, pids({ "com.salt.server": { pid: null, exit: 1 } }));
  const s = await m.tick();
  assert.equal(row(s, "P1").state, "crit");
  assert.equal(row(s, "C1").cause, "프로세스 server");
  assert.equal(row(s, "C1").suppressed, true);
  assert.ok(s.rollup.suppressed > 0);
  assert.ok(s.chips.processDown.includes("server"));
});

test("재기동 뒤에도 KIS · 3종 결함 마지막 값이 남는다(로그 사실은 이력 파일)", () => {
  const dir = mkdtempSync(join(tmpdir(), "cm-"));
  const h1 = createHistory(dir);
  h1.load(NOW);
  h1.appendFacts([{ k: "kis", t: NOW - 5 * 60_000, calls: 100, fails: 0, over: 3, consec: 0, tokens: 0 }, { k: "triad", t: NOW - 5 * 60_000, sum: 2, detail: "x" }]);
  const h2 = createHistory(dir); // 모니터 재기동 — 서버 로그가 비어 있어도
  h2.load(NOW);
  assert.equal(kisSummary(h2.facts, NOW).value, 3);
  assert.equal(h2.facts.find((f) => f.k === "triad").sum, 2);
  // 같은 줄을 다시 읽어도 두 번 쌓지 않는다
  assert.equal(h2.appendFacts([{ k: "triad", t: NOW - 5 * 60_000, sum: 2, detail: "x" }]), 0);
});

test("이력 — 회차 사이 3분 넘는 빈틈은 수면 · 7일 시계열", async () => {
  const { m, history } = make(fakeDb());
  await m.tick();
  history.appendTick({ t: NOW + 30 * 60_000, r: { C1: ["ok", 1, null] } });
  const s = history.sleeps(NOW - 60_000);
  assert.equal(s.length, 1);
  assert.equal(history.series("C1", NOW - 86_400_000).length, 2);
});

test("스케줄 중복 — 1시간 회차 수를 작업당 상한 없이 센다 · 실패 회차는 지연", async () => {
  const { m } = make(fakeDb());
  const s = await m.tick();
  const d5 = row(s, "D5");
  assert.equal(d5.value, 45); // 작업당 30회 원장으로 세면 30 이하가 나온다
  assert.equal(d5.state, "warn");
  assert.match(d5.detail, /국내 현재가 45/); // 작업 이름은 사람 말로(words.mjs JOB)
  assert.match(d5.note, /실패 회차 1/);
});
