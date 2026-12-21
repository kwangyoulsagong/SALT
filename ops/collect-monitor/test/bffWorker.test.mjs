// W1 BFF 시세 워커(OPS-008) — 10분 요약 줄이 정상 신호다. 실패 줄만 세던 때는 늘 '?' 였다
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseLines } from "../src/logtail.mjs";
import { bffWorkerSignal } from "../src/collect.mjs";

const NOW = Date.parse("2026-12-18T12:00:00+09:00");
const at = (hhmm) => `2026-12-18 ${hhmm}:00`;
// 줄 모양의 주인은 bff/src/workers/price-summary.ts(그쪽 시험이 같은 문장을 고정한다)
const summary = (hhmm, lastAgo = "3초 전", flushes = 120) =>
  `${at(hhmm)} \x1b[32minfo\x1b[39m: 📊 BFF 시세 10분: 반영 ${flushes} · 관심 실패 0 · 보유 실패 0 · 구독 104 · 캐시 101 · 마지막 시세 ${lastAgo}`;
const facts = (...lines) => parseLines(lines.join("\n"), "bff-worker").facts;

test("요약 줄은 오류로 세지 않는다 — '실패' 낱말이 들어 있어도", () => {
  const f = facts(summary("11:55"));
  assert.deepEqual(f.map((x) => x.k), ["bffSummary"]);
  assert.equal(f[0].lastAgoSec, 3);
});

const cases = [
  ["요약 있음 · 실패 없음 → 정상(0)", [summary("11:55")], 0],
  ["요약 20분 넘게 없음 → 묵음(?)", [summary("11:35")], null],
  ["요약 없음 · 실패 줄 → 실패 수", [`${at("11:58")} [error]: 보유 평가 시세 반영 실패 read ECONNRESET`], 1],
  ["요약 있음 · 실패 줄 → 실패 수", [summary("11:55"), `${at("11:58")} [error]: 관심 목록 시세 반영 실패 Error`], 1],
  ["시세 10분 넘게 못 받음 → 멈춤(60 = 중단)", [summary("11:55", "700초 전")], 60],
  ["시세를 한 번도 못 받음 → 멈춤(60)", [summary("11:55", "-")], 60],
  ["반영 0회 → 멈춤(60)", [summary("11:55", "3초 전", 0)], 60],
];
for (const [name, lines, value] of cases) {
  test(name, () => assert.equal(bffWorkerSignal(facts(...lines), NOW).value, value));
}

// 잠 구간(OPS-008) — 맥이 자는 동안엔 시세가 안 오는 게 맞다. 깨어 있던 시간으로 잰다
const SLEEP = { sleeps: [[Date.parse("2026-12-18T11:39:00+09:00"), Date.parse("2026-12-18T11:54:00+09:00")]] };
test("잠 15분 뒤 깬 직후 요약 '912초 전' → 정상(깨어 있던 분은 짧다)", () =>
  assert.equal(bffWorkerSignal(facts(summary("11:55", "912초 전")), NOW, SLEEP).value, 0));
test("같은 912초인데 잠이 없었으면 → 멈춤", () =>
  assert.equal(bffWorkerSignal(facts(summary("11:55", "912초 전")), NOW, { sleeps: [] }).value, 60));
test("막 깬 회차의 반영 0 은 멈춤이 아니다", () =>
  assert.equal(bffWorkerSignal(facts(summary("11:55", "3초 전", 0)), NOW, SLEEP).value, 0));
test("깬 지 3분 안 실패 줄(잠든 사이 끊긴 연결) → 세지 않음", () =>
  assert.equal(bffWorkerSignal(facts(summary("11:55"), `${at("11:55")} [error]: 보유 평가 시세 반영 실패 read ECONNRESET`), NOW, SLEEP).value, 0));
test("깬 지 3분 넘은 실패 줄 → 센다", () =>
  assert.equal(bffWorkerSignal(facts(summary("11:55"), `${at("11:58")} [error]: 보유 평가 시세 반영 실패 read ECONNRESET`), NOW, SLEEP).value, 1));

