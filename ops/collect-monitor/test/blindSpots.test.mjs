// 모니터가 못 보던 자리(OPS-010) — 정상으로 보이던 고장이 보이나
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { judgeRow, judgeSources } from "../src/judge.mjs";
import { parseLines } from "../src/logtail.mjs";
import { bffScreenSignal } from "../src/collect.mjs";

const NOW = Date.parse("2026-12-21T11:00:00+09:00");
const MIN = 60_000;
const list = JSON.parse(readFileSync(new URL("../collectors.json", import.meta.url), "utf8")).collectors;
const cfg = (id) => list.find((c) => c.id === id);
const woke = { lastWake: NOW - 5 * MIN };

// 잠과 무관한 결함은 깬 직후에도 그대로
for (const [id, sig, want] of [
  ["D1", { lastAt: NOW, value: 5 }, "crit"],
  ["D2", { lastAt: NOW, value: 40 }, "warn"],
  ["D3", { value: 1 }, "warn"],
  ["K14", { value: 9 }, "warn"],
  ["N6", { lastAt: NOW, value: 0.2 }, "warn"],
  ["K15", { lastAt: NOW, value: 182 }, "warn"],
  // 깨면 줄어드는 밀림은 낮춘다
  ["C3", { lastAt: NOW, value: 40 }, "warn"],
  ["N2", { lastAt: NOW, value: 3 }, "rest"],
])
  test(`깬 지 5분 — ${id} 는 ${want}`, () => assert.equal(judgeRow(cfg(id), sig, NOW, woke).state, want));

test("열 시간 멈춘 수집기는 5분마다 깨도 중단이다", () => assert.equal(judgeRow(cfg("C5"), { lastAt: NOW - 600 * MIN }, NOW, woke).state, "crit"));

// 하나만 새것 — 나머지가 멈추면 보인다
for (const [id, value, want] of [["C1", 9, "ok"], ["C1", 10, "warn"], ["C1", 306, "crit"], ["C2", 4, "ok"], ["C2", 49, "crit"], ["C4", 3, "warn"], ["K1", 5, "warn"], ["K1", 4, "ok"]])
  test(`${id} 뒤처진 수 ${value} → ${want}`, () => assert.equal(judgeRow(cfg(id), { lastAt: NOW, value }, NOW).state, want));

test("일부만 실패한 원천 — 정상이지만 이름을 적는다", () => {
  const r = judgeSources({ warnMin: 150 }, [
    { source: "news_rss", success: NOW - 10 * MIN, failure: null, error: "rss:google:코인" },
    { source: "upbit", success: NOW - 10 * MIN, failure: null, error: null },
  ], NOW);
  assert.equal(r.state, "ok");
  assert.match(r.detail, /2\/2 정상 · 일부 실패: news_rss\(rss:google:코인\)/);
});

// W2 — 줄 모양의 주인은 bff/src/websocket/feed-summary.ts
const line = (subscribed, ago, hhmm = "10:55") => `2026-12-21 ${hhmm}:00 [\x1b[32minfo\x1b[39m]: 📊 BFF 화면 시세 10분: 접속 2 · 구독 ${subscribed} · 마지막 시세 ${ago}`;
const screen = (...l) => judgeRow(cfg("W2"), bffScreenSignal(parseLines(l.join("\n"), "bff-ws").facts, NOW), NOW).state;
for (const [name, lines, want] of [
  ["받는 중", [line(307, "2초 전")], "ok"],
  ["보는 화면 없음 — 시세가 없어도 정상", [line(0, "-")], "ok"],
  ["막 구독해 아직 없음", [line(307, "-")], "ok"],
  ["3분째 없음", [line(307, "180초 전")], "warn"],
  ["43시간 얼어붙음", [line(307, "154781초 전")], "crit"],
  ["요약이 20분 넘게 없음", [line(307, "2초 전", "10:39")], "unk"],
])
  test(`W2 ${name} → ${want}`, () => assert.equal(screen(...lines), want));
