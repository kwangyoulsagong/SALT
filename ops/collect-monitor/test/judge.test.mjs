// 판정 경계 표(OPS-006 AC 2 · 3 · 4 · 10) — 고정 시각. 2026-12-02 은 수요일(개장일).
import { test } from "node:test";
import assert from "node:assert/strict";
import { activeMinutes, isActive } from "../src/calendar.mjs";
import { applyCauses, hysteresis, judgeBackfill, judgeDue, mergeBackfillPoints, judgeFresh, judgeLevel, judgeProcess, judgeRow, rollup } from "../src/judge.mjs";

const k = (s) => Date.parse(`${s.replace(" ", "T")}:00+09:00`);
const M = 60_000;

test("달력 — 장중 · 장 밖 · 주말 · 휴장일 · 수면", () => {
  const sess = { calendar: "krx_session" };
  const cases = [
    ["2026-12-02 09:00", true],
    ["2026-12-02 15:29", true],
    ["2026-12-02 15:31", false],
    ["2026-12-02 08:59", false],
    ["2026-12-05 11:00", false], // 토
  ];
  for (const [at, want] of cases) assert.equal(isActive(k(at), sess, {}), want, at);
  // 휴장일 표가 평일을 이긴다
  assert.equal(isActive(k("2026-12-03 11:00"), sess, { krxDays: { "2026-12-03": false } }), false);
  // 장 밖 하룻밤은 활동 0분
  assert.equal(activeMinutes(k("2026-12-02 15:30"), k("2026-12-03 09:00"), sess, {}), 0);
  // 수면 구간은 뺀다
  assert.equal(activeMinutes(k("2026-12-02 10:00"), k("2026-12-02 10:40"), { calendar: "crypto24" }, { sleeps: [[k("2026-12-02 10:05"), k("2026-12-02 10:38")]] }), 7);
});

test("신선도 경계 — 정상 / 지연 / 중단 / 쉼", () => {
  const coin = { calendar: "crypto24", warnMin: 10, critMin: 20 };
  const now = k("2026-12-02 14:40");
  const at = (min) => now - min * M;
  assert.equal(judgeFresh(coin, at(10), now).state, "ok"); // 경계 포함
  assert.equal(judgeFresh(coin, at(11), now).state, "warn");
  assert.equal(judgeFresh(coin, at(20), now).state, "warn");
  assert.equal(judgeFresh(coin, at(21), now).state, "crit");

  const kr = { calendar: "krx_session", warnMin: 5, critMin: 10 };
  assert.equal(judgeFresh(kr, k("2026-12-02 14:37"), now).state, "ok");
  assert.equal(judgeFresh(kr, k("2026-12-02 14:29"), now).state, "crit");
  // 장 마감 뒤 — 마감 1분 전 데이터면 쉼, 장중에 이미 멈췄으면 밤에도 중단
  assert.equal(judgeFresh(kr, k("2026-12-02 15:29"), k("2026-12-02 22:00")).state, "rest");
  assert.equal(judgeFresh(kr, k("2026-12-02 15:00"), k("2026-12-02 22:00")).state, "crit");
  // 주말 · 휴장일 — 금요일 마감 데이터가 토요일에 쉼
  assert.equal(judgeFresh(kr, k("2026-12-04 15:29"), k("2026-12-05 11:00")).state, "rest");
  assert.equal(judgeFresh(kr, k("2026-12-02 15:29"), k("2026-12-03 11:00"), { krxDays: { "2026-12-03": false } }).state, "rest");
  // 다음 개장일 아침 — 나이는 개장부터 센다
  assert.equal(judgeFresh(kr, k("2026-12-04 15:29"), k("2026-12-07 09:04")).state, "ok");
  assert.equal(judgeFresh(kr, k("2026-12-04 15:29"), k("2026-12-07 09:12")).state, "crit");
});

test("맥 수면 — 잠든 동안의 구멍은 나이에 넣지 않는다 · 깬 직후는 지연까지만", () => {
  const coin = { calendar: "crypto24", warnMin: 10, critMin: 20 };
  const now = k("2026-12-02 10:40");
  const sleeps = [[k("2026-12-02 10:05"), k("2026-12-02 10:38")]];
  assert.equal(judgeFresh(coin, k("2026-12-02 10:00"), now).state, "crit");
  assert.equal(judgeFresh(coin, k("2026-12-02 10:00"), now, { sleeps }).state, "ok");
  // 깬 뒤에 문턱을 넘었으면 따라잡는 중 — 중단은 지연, 지연은 쉼
  const wake = (min) => ({ lastWake: k("2026-12-02 10:40") - min * 60_000 });
  const caught = judgeRow(coin, { lastAt: k("2026-12-02 10:18") }, now, wake(9.9)); // 나이 22 · 잠들기 전 12
  assert.equal(caught.state, "crit"); // 잠들기 전 이미 지연이었다
  const r = judgeRow({ ...coin, critMin: 12 }, { lastAt: k("2026-12-02 10:27") }, now, wake(5)); // 나이 13 · 잠들기 전 8
  assert.equal(r.state, "warn");
  assert.match(r.note, /깬 직후/);
  assert.equal(judgeRow(coin, { lastAt: k("2026-12-02 10:28") }, now, wake(5)).state, "rest"); // 나이 12 · 잠들기 전 7
  // 지연(값 문턱)은 깬 직후 쉼 — 따라잡는 중(OPS-008) · 10분 지나면 그대로 지연
  const gap = { calendar: "crypto24", warnAt: 1, wakeCatchUp: true };
  assert.equal(judgeRow(gap, { value: 15 }, now, { lastWake: k("2026-12-02 10:38") }).state, "rest");
  assert.equal(judgeRow(gap, { value: 15 }, now, { lastWake: k("2026-12-02 10:25") }).state, "warn");
});

test("값 문턱 · 기한 · ?", () => {
  assert.equal(judgeLevel({ critAt: 1 }, 0).state, "ok");
  assert.equal(judgeLevel({ critAt: 1 }, 1).state, "crit");
  assert.equal(judgeLevel({ warnAt: 1.0 }, 2.6).state, "warn");
  assert.equal(judgeLevel({ warnAt: 0.9, lowerIsWorse: true }, 0.92).state, "ok");
  assert.equal(judgeLevel({ warnAt: 0.9, lowerIsWorse: true }, 0.85).state, "warn");
  assert.equal(judgeLevel({ critAt: 1 }, null).state, "unk");

  const daily = { due: "16:30", calendar: "krx_day" };
  assert.equal(judgeDue(daily, "2026-12-01", k("2026-12-02 16:45")).state, "warn");
  assert.equal(judgeDue(daily, "2026-12-02", k("2026-12-02 16:45")).state, "ok");
  assert.equal(judgeDue(daily, "2026-12-01", k("2026-12-02 14:00")).state, "ok"); // 오늘 기한 전
  assert.equal(judgeDue(daily, "2026-12-04", k("2026-12-05 11:00")).state, "ok"); // 토요일 — 금요일 것이면 된다
  assert.equal(judgeDue(daily, "2026-12-03", k("2026-12-05 11:00")).state, "warn");

  assert.equal(judgeRow({ warnMin: 5 }, { error: "timeout" }, k("2026-12-02 10:00")).state, "unk");
  assert.equal(judgeRow({ warnMin: 5, emptyOk: true, calendar: "krx_session" }, { lastAt: null }, k("2026-12-02 10:00")).state, "ok");
  // 값은 나쁜데 장 밖 — 쉼으로 숨기지 않는다
  assert.equal(judgeRow({ calendar: "krx_session", warnMin: 5, warnAt: 1 }, { lastAt: k("2026-12-02 15:29"), value: 3 }, k("2026-12-02 22:00")).state, "warn");
  assert.equal(judgeRow({ calendar: "krx_session", warnMin: 5, warnAt: 1 }, { lastAt: k("2026-12-02 15:29"), value: 0 }, k("2026-12-02 22:00")).state, "rest");
});

test("백필 B1 헛돌기 재현 — 회차는 쌓이는데 위치 그대로 → 멈춤, 전진 → 진행, 후퇴 → 결함", () => {
  const cfg = { dir: -1, stallMin: 30, stallMinSession: 120 };
  const now = k("2026-12-02 22:00");
  const target = k("2025-12-02 00:00");
  const pos = k("2026-10-27 11:27");
  const minutes = [...Array(61).keys()].map((i) => now - (60 - i) * M);
  const runs = minutes.map((t) => ({ t, status: "ok" }));

  const spin = judgeBackfill(cfg, { pos, target, points: minutes.map((t) => ({ t, pos })), runs }, now);
  assert.equal(spin.state, "stall");
  assert.match(spin.note, /헛돌기/);

  const moving = minutes.map((t, i) => ({ t, pos: pos + (60 - i) * 10 * M })); // 분마다 10분치 뒤로
  const run = judgeBackfill(cfg, { pos, target, points: moving, runs }, now);
  assert.equal(run.state, "run");
  assert.ok(run.eta > 0, "진척이 있으면 ETA");

  const back = [...moving.slice(0, 30), { t: moving[30].t, pos: moving[0].pos + 60 * M }, ...moving.slice(31)];
  const reg = judgeBackfill(cfg, { pos, target, points: back, runs }, now);
  assert.equal(reg.state, "stall");
  assert.equal(reg.regress, true);

  assert.equal(judgeBackfill(cfg, { pos: target - M, target, points: [], runs }, now).state, "done");
  // 회차가 아예 없으면 "회차 없음"
  const none = judgeBackfill(cfg, { pos, target, points: minutes.map((t) => ({ t, pos })), runs: [] }, now);
  assert.match(none.note, /회차 없음/);
  // 장중엔 정체 문턱이 길다(2시간) — 60분 정체는 진행
  const noon = k("2026-12-02 11:00");
  const pts = [...Array(61).keys()].map((i) => ({ t: noon - (60 - i) * M, pos }));
  assert.equal(judgeBackfill(cfg, { pos, target, points: pts, runs }, noon).state, "run");
});

test("백필 대기 창 — 개장일 08:30~16:00 은 대기 · 주말은 활동", () => {
  const cfg = { dir: -1, stallMin: 60, wait: { calendar: "krx_session", window: "08:30-16:00" }, allowRegress: true };
  const bf = (now) => ({ pos: 109, target: 0, points: [{ t: now - 90 * M, pos: 109 }, { t: now, pos: 109 }], runs: [] });
  assert.equal(judgeBackfill(cfg, bf(k("2026-12-02 14:00")), k("2026-12-02 14:00")).state, "wait");
  assert.equal(judgeBackfill(cfg, bf(k("2026-12-05 14:00")), k("2026-12-05 14:00")).state, "stall");
  // 16:00 대기 창이 끝난 직후 — 창 안의 정체 시간은 세지 않는다
  const t = k("2026-12-02 16:20");
  assert.equal(judgeBackfill(cfg, { pos: 109, target: 0, points: [{ t: k("2026-12-02 12:00"), pos: 109 }, { t, pos: 109 }], runs: [] }, t).state, "run");
});

test("프로세스 · 공통 원인 억제 · 롤업", () => {
  assert.equal(judgeProcess({}, null).state, "crit");
  assert.equal(judgeProcess({}, { pid: 123 }).state, "ok");
  assert.equal(judgeProcess({}, { pid: null, exit: 1 }).state, "crit");
  assert.equal(judgeProcess({ periodic: true }, { pid: null, exit: 0 }).state, "ok");
  assert.equal(judgeProcess({ periodic: true }, { pid: null, exit: 2 }).state, "crit");

  const rows = [
    { id: "P1", group: "process", procs: ["server"], state: "crit" },
    { id: "C1", group: "coin", procs: ["server"], state: "crit", source: "db" },
    { id: "K1", group: "kr", procs: ["server"], state: "warn", source: "db" },
    { id: "N1", group: "news", procs: ["news"], state: "crit", source: "db" },
    { id: "B1", group: "backfill", kind: "backfill", procs: ["server"], state: "stall", source: "db" },
  ];
  applyCauses(rows, { down: ["server"] });
  assert.equal(rows[1].cause, "프로세스 server");
  assert.equal(rows[1].suppressed, true);
  assert.equal(rows[3].suppressed, undefined);
  const r = rollup(rows);
  assert.equal(r.crit, 2); // P1 + N1 — 서버 줄은 묶였다
  assert.equal(r.suppressed, 3);
  assert.equal(r.worst, "crit");

  const dbRows = [{ id: "C1", source: "db", state: "ok" }, { id: "P1", group: "process", state: "ok" }];
  applyCauses(dbRows, { db: "연결 실패" });
  assert.equal(dbRows[0].state, "unk");
  assert.equal(dbRows[1].state, "ok");
});

test("알림 — 상태가 바뀔 때만 · 2회 연속 진입 · 2회 연속 해제 · 쉼은 무시", () => {
  let st;
  const fires = [];
  for (const s of ["ok", "crit", "ok", "crit", "crit", "crit", "crit", "rest", "crit", "ok", "ok", "ok"]) {
    const h = hysteresis(st, s);
    st = h.next;
    if (h.fire) fires.push(h.fire);
  }
  assert.deepEqual(fires, ["enter", "leave"]);
  // 같은 상태 10분 → 알림 1회
  st = undefined;
  let n = 0;
  for (let i = 0; i < 10; i++) {
    const h = hysteresis(st, "crit");
    st = h.next;
    if (h.fire) n++;
  }
  assert.equal(n, 1);
});

test("판정 불가 몫(unkAt) — 나쁜 값이 먼저, 그다음 ?", () => {
  assert.equal(judgeLevel({ unkAt: 1 }, 0).state, "ok");
  assert.equal(judgeLevel({ unkAt: 1 }, 2).state, "unk");
  assert.equal(judgeLevel({ unkAt: 1, critAt: 1 }, 2).state, "crit");
  assert.equal(judgeLevel({ warnAt: 0.9, lowerIsWorse: true }, 0.9).state, "ok"); // 문턱 값은 통과
});

test("알림 — 걸린 뒤 쉼 · ? 가 이어져도 회복 알림을 보내지 않는다", () => {
  let st = { alerted: true, streak: 0, state: "crit" };
  for (const s of ["rest", "rest", "unk", "wait", "done", "rest"]) {
    const h = hysteresis(st, s);
    st = h.next;
    assert.equal(h.fire, null, s);
  }
  assert.equal(st.alerted, true);
});

test("예측 원천 — 실패는 성공과 견준다 · 폐기 · 꺼짐은 뺀다 · 원천별 문턱", async () => {
  const { judgeSources } = await import("../src/judge.mjs");
  const now = k("2026-12-02 16:00");
  const cfg = { warnMin: 1560, sourceWarnMin: { kis_minutes: 30 }, retiredSources: ["kis_hourly"], disabledSources: ["naver_datalab"] };
  const r = (source, sMin, fMin, error) => ({ source, success: sMin == null ? null : now - sMin * M, failure: fMin == null ? null : now - fMin * M, error });
  // 옛 실패 칸이 남아도 그 뒤 성공했으면 정상(fred 11-16 실패 · 오늘 성공)
  assert.equal(judgeSources(cfg, [r("fred", 60, 16 * 1440)], now).state, "ok");
  // 성공 기록 없이 실패만 — 실패 중(binance 부분 실패를 전체 실패로 적던 때)
  assert.equal(judgeSources(cfg, [r("binance", null, 60, "spot:AKT")], now).state, "crit");
  // 실패가 성공보다 나중
  assert.equal(judgeSources(cfg, [r("x", 120, 30)], now).state, "crit");
  // 폐기 · 꺼짐은 판정에서 뺀다
  const off = judgeSources(cfg, [r("kis_hourly", 16 * 1440, null), r("naver_datalab", null, 16 * 1440, "KRW-META"), r("fred", 60, null)], now);
  assert.equal(off.state, "ok");
  assert.match(off.detail, /kis_hourly/);
  // 원천별 문턱 — 5분 원천은 30분 넘으면 지연, 60분 넘으면 중단
  assert.equal(judgeSources(cfg, [r("kis_minutes", 31, null)], now).state, "warn");
  assert.equal(judgeSources(cfg, [r("kis_minutes", 61, null)], now).state, "crit");
  assert.equal(judgeSources(cfg, [r("fred", 1500, null)], now).state, "ok");
  // 잠(OPS-008) — 성공 61분 전이어도 그중 35분을 잤으면 깨어 있던 26분 — 정상
  const slept = { sleeps: [[now - 60 * 60_000, now - 25 * 60_000]] };
  assert.equal(judgeSources(cfg, [r("kis_minutes", 61, null)], now, slept).state, "ok");
  assert.equal(judgeSources(cfg, [], now).state, "unk");
});

// 이유 한 문장 — 지연 · 중단엔 까닭이 판정 결과에 들어간다(OPS-006-05, 2026-12-07). 화면이 `마지막 회차 ok` 만 보여 중단 까닭이 안 보였다
test("판정 이유 — 신선도 · 값 문턱", async () => {
  const { judgeFresh, judgeLevel } = await import("../src/judge.mjs");
  const now = Date.parse("2026-12-07T03:00:00Z");
  const cfg = { calendar: "crypto24", warnMin: 120, periodMin: 5 };
  const crit = judgeFresh(cfg, now - 300 * 60_000, now);
  assert.equal(crit.state, "crit");
  assert.equal(crit.note, "5시간째 새 데이터 없음(지연 2시간 · 중단 4시간 — 활동 시간)");
  const warn = judgeFresh(cfg, now - 150 * 60_000, now);
  assert.equal(warn.state, "warn");
  assert.equal(warn.note, "2시간 30분째 새 데이터 없음(지연 2시간 · 중단 4시간 — 활동 시간)");
  // 정상이면 이유를 달지 않는다
  assert.equal(judgeFresh(cfg, now - 10 * 60_000, now).note, undefined);
  // 값 문턱 — 비율 · 밑이 나쁨 · 단위 · 이름 없음
  assert.equal(judgeLevel({ warnAt: 0.9, lowerIsWorse: true, levelName: "덮임", levelUnit: "ratio" }, 0.42).note, "덮임 42% — 지연 문턱 90% 밑");
  assert.equal(judgeLevel({ critAt: 1, levelName: "문제 주제" }, 2).note, "문제 주제 2 — 중단 문턱 1 이상");
  assert.equal(judgeLevel({ warnAt: 1.0, levelName: "초과율", levelUnit: "%" }, 2.14).note, "초과율 2.1% — 지연 문턱 1% 이상");
  assert.equal(judgeLevel({ warnAt: 3 }, 5).note, "값 5 — 지연 문턱 3 이상");
  assert.equal(judgeLevel({ warnAt: 3 }, 1).note, undefined);
});

// 업비트 상태 키는 봉 길이마다 따로(예측 수집이 2026-12-07 나눔) — 일봉 `upbit` 은 하루 한 번, 1시간봉 `upbit_1h` 은 매시.
// 일봉 키에 150분 문턱을 걸어 매일 몇 시간씩 지연으로 떴다 — 실제 목록 설정으로 경계를 잰다
test("예측 원천 문턱 — 업비트 봉 길이별 키", async () => {
  const { readFileSync } = await import("node:fs");
  const { judgeSources } = await import("../src/judge.mjs");
  const list = JSON.parse(readFileSync(new URL("../collectors.json", import.meta.url), "utf8"));
  const cfg = list.collectors.find((c) => c.id === "F2");
  const now = Date.parse("2026-12-07T04:30:00Z");
  const r = (source, min) => ({ source, success: now - min * 60_000, failure: null });
  assert.equal(judgeSources(cfg, [r("upbit", 5 * 60)], now).state, "ok"); // 일봉 5시간 전 — 하루 한 번이라 정상
  assert.equal(judgeSources(cfg, [r("upbit", 27 * 60)], now).state, "warn"); // 하루 넘게 — 지연
  assert.equal(judgeSources(cfg, [r("upbit_1h", 60)], now).state, "ok");
  assert.equal(judgeSources(cfg, [r("upbit_1h", 151)], now).state, "warn");
  assert.equal(judgeSources(cfg, [r("upbit_5m", 31)], now).state, "warn");
  assert.equal(judgeSources(cfg, [r("upbit_5m", 10)], now).state, "ok");
});

// DART 실적은 종목마다 20시간에 한 번 다시 맞춘다(`DART_EARNINGS_REFRESH_MS`) — 묶음 사이 몇 시간 새 행이 없는 게 정상.
// 60분 문턱이라 12-07 07:30 묶음 뒤 매일 낮 '중단'으로 떴다 — 실제 목록 설정으로 경계를 잰다
test("N5 DART 실적 문턱 — 다시 맞추는 주기(20시간)", async () => {
  const { readFileSync } = await import("node:fs");
  const list = JSON.parse(readFileSync(new URL("../collectors.json", import.meta.url), "utf8"));
  const cfg = list.collectors.find((c) => c.id === "N5");
  const now = Date.parse("2026-12-07T04:51:00Z");
  const at = (min) => now - min * 60_000;
  assert.equal(judgeFresh(cfg, at(6 * 60 + 21), now).state, "ok"); // 실측 12-07 07:30 → 13:51
  assert.equal(judgeFresh(cfg, at(20 * 60 + 5), now).state, "ok"); // 주기 + 한 회차
  assert.equal(judgeFresh(cfg, at(21 * 60 + 1), now).state, "warn"); // 주기를 한 시간 넘김
  assert.equal(judgeFresh(cfg, at(42 * 60 + 1), now).state, "crit"); // 두 주기 — 다시 맞추기가 멈춤
  assert.equal(judgeFresh(cfg, at(6 * 60), now).next, at(6 * 60) + 20 * 3_600_000); // 다음 기대 = 다시 맞추는 때(회차 5분이 아니다)
});

test("위치 이력 합치기 — 원장 구간은 원장만 · 이력 칸이 늦게 찍혀도 후퇴 0(2026-12-07 B1 16:00 ~ 16:19 재현)", () => {
  const cfg = { dir: -1, stallMin: 30, stallMinSession: 120 };
  const now = k("2026-12-07 16:20");
  const target = k("2025-12-07 00:00");
  // 원장: 분마다 끝난 회차가 위치를 뒤로(실제 12-07 위치 모양)
  const ledger = [0, 1, 2, 3].map((i) => ({ t: k("2026-12-07 16:00") + i * M + 59_000, pos: k("2026-08-05 18:21") - i * 100 * M }));
  // 이력 칸: 3초 뒤에 찍히지만 위치는 그 회차 전에 읽은 값(한 회차 늦음)
  const ticks = ledger.map((p, i) => ({ t: p.t + 3_000, pos: i === 0 ? k("2026-08-06 03:47") : ledger[i - 1].pos }));
  const before = [{ t: k("2026-12-07 15:58"), pos: k("2026-08-06 03:50") }];
  const runs = ledger.map((p) => ({ t: p.t, status: "ok" }));

  const naive = [...before, ...ticks, ...ledger].sort((a, b) => a.t - b.t);
  assert.equal(judgeBackfill(cfg, { pos: ledger.at(-1).pos, target, points: naive, runs }, now).regress, true, "옛 합치기는 후퇴로 읽는다");

  const merged = mergeBackfillPoints([...before, ...ticks], ledger);
  assert.deepEqual(merged.map((p) => p.t), [before[0].t, ...ledger.map((p) => p.t)], "원장 앞 이력만 남는다");
  const j = judgeBackfill(cfg, { pos: ledger.at(-1).pos, target, points: merged, runs }, now);
  assert.notEqual(j.regress, true);
  assert.equal(j.state, "run");

  // 진짜 후퇴(원장 위치가 앞으로)는 그대로 결함
  const back = [...ledger.slice(0, 2), { t: ledger[2].t, pos: ledger[0].pos + 60 * M }, ledger[3]];
  assert.equal(judgeBackfill(cfg, { pos: ledger[3].pos, target, points: mergeBackfillPoints(ticks, back), runs }, now).regress, true);
  // 원장 점이 없으면(SQL 위치 백필) 이력 파일 전부
  assert.equal(mergeBackfillPoints(ticks, []).length, ticks.length);
});


test("B1 국내 제목 1년 — 장중엔 서버가 쉰다(SRV-REQ-259): 같은 위치 회차가 쌓여도 대기 · 16:00 뒤 30분 넘게 그대로면 멈춤", async () => {
  const { readFile } = await import("node:fs/promises");
  const conf = JSON.parse(await readFile(new URL("../collectors.json", import.meta.url), "utf8"));
  const cfg = conf.collectors.find((c) => c.id === "B1");
  const target = k("2025-12-02 00:00");
  const pos = k("2026-06-15 15:47");
  // 08:29 에 마지막으로 움직이고 그 뒤 매분 같은 위치(쉬는 회차)
  const series = (now) => {
    const pts = [{ t: k("2026-12-02 08:28"), pos: pos + 10 * M }, { t: k("2026-12-02 08:29"), pos }];
    for (let t = k("2026-12-02 08:30"); t <= now; t += M) pts.push({ t, pos });
    return { pos, target, points: pts, runs: pts.map((p) => ({ t: p.t, status: "ok" })) };
  };
  assert.equal(judgeBackfill(cfg, series(k("2026-12-02 15:59")), k("2026-12-02 15:59")).state, "wait");
  assert.equal(judgeBackfill(cfg, series(k("2026-12-02 16:10")), k("2026-12-02 16:10")).state, "run");
  const late = judgeBackfill(cfg, series(k("2026-12-02 16:40")), k("2026-12-02 16:40"));
  assert.equal(late.state, "stall");
  assert.match(late.note, /헛돌기/);
});
