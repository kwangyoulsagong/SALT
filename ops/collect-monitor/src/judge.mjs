// 판정(OPS-006 FR-3 · 4 · 5 · 10) — 순수 함수. 화면 · CLI · 알림이 모두 이 결과만 읽는다(화면은 판정하지 않는다).
import { activeMinutes, backActive, isActive, nextActiveStart, MIN } from "./calendar.mjs";
import { dur } from "./words.mjs";

/** 상태 — 실시간: ok 정상 · warn 지연 · crit 중단 · rest 쉼 · unk ?, 백필: run 진행 · wait 대기 · stall 멈춤 · done 끝 */
export const RANK = { crit: 0, stall: 0, warn: 1, unk: 2, run: 3, ok: 4, wait: 5, rest: 6, done: 7 };
export const LABEL = { ok: "정상", warn: "지연", crit: "중단", rest: "쉼", unk: "?", run: "진행", wait: "대기", stall: "멈춤", done: "끝" };
export const ICON = { ok: "●", warn: "▲", crit: "■", rest: "○", unk: "?", run: "▶", wait: "⏸", stall: "■", done: "✓" };
export const worst = (...states) => states.filter(Boolean).sort((a, b) => RANK[a] - RANK[b])[0] ?? "unk";
/** 롤업에서 세지 않는 상태(따로 n) */
export const RESTFUL = new Set(["rest", "wait", "done"]);
/** 빨강 — 중단 · 멈춤에만 */
export const isRed = (s) => s === "crit" || s === "stall";

const calOf = (cfg) => ({ calendar: cfg.calendar ?? "crypto24", window: cfg.window });
const critOf = (cfg) => cfg.critMin ?? (cfg.warnMin != null ? cfg.warnMin * 2 : null);
/** 깬 직후 유예 — 따라잡는 동안은 지연까지만(FR-10 "깬 직후 10분은 묶어서"). 잠이 만든 밀림에만 준다(OPS-010) */
const WAKE_GRACE_MIN = 10;

/**
 * 신선도 — 마지막 데이터 뒤 활동 시간(분)을 경고 · 중단 문턱과 비교한다.
 * 장 밖이면 나이가 자라지 않는다. 마감 전에 이미 중단 문턱을 넘었으면 장 밖에도 중단(쉼으로 숨기지 않는다).
 */
export const judgeFresh = (cfg, lastAt, now, ctx = {}) => {
  const cal = calOf(cfg);
  const active = isActive(now, cal, ctx);
  if (lastAt == null) {
    if (cfg.emptyOk) return { state: active ? "ok" : "rest", age: null, note: "행 없음(정상)" };
    return { state: active ? "crit" : "rest", age: null, note: "데이터 없음" };
  }
  const age = activeMinutes(lastAt, now, cal, ctx);
  const warn = cfg.warnMin;
  const crit = critOf(cfg);
  let state = "ok";
  if (crit != null && age > crit) state = "crit";
  else if (warn != null && age > warn) state = "warn";
  if (!active && state !== "crit") state = "rest";
  const next = active ? lastAt + (cfg.periodMin ?? 0) * MIN : nextActiveStart(now, cal, ctx);
  // 이유 한 문장 — 판정이 지연 · 중단이면 "얼마나 · 문턱이 몇인지"를 남긴다(화면이 `마지막 회차 ok` 만 보여 중단 까닭이 안 보였다)
  const note = state === "crit" || state === "warn" ? `${dur(age)}째 새 데이터 없음(${[warn != null ? `지연 ${dur(warn)}` : null, crit != null ? `중단 ${dur(crit)}` : null].filter(Boolean).join(" · ")} — 활동 시간)` : undefined;
  return { state, age, next, ...(note ? { note } : {}) };
};

/** 값 문턱 — value ≥ critAt 중단 · ≥ warnAt 지연(lowerIsWorse 면 문턱 미만이 나쁨). 값이 없으면 ? */
export const judgeLevel = (cfg, value) => {
  if (cfg.warnAt == null && cfg.critAt == null && cfg.unkAt == null) return null;
  if (value == null || Number.isNaN(value)) return { state: cfg.levelEmpty ?? "unk" };
  const bad = (t) => t != null && (cfg.lowerIsWorse ? value < t : value >= t);
  // 이유 한 문장 — `덮임 42% — 지연 문턱 90% 밑` · `문제 주제 2 — 중단 문턱 1 이상`
  const fmt = (v) => (cfg.levelUnit === "ratio" ? `${Math.round(v * 100)}%` : cfg.levelUnit ? `${Math.round(v * 10) / 10}${cfg.levelUnit}` : `${Math.round(v * 100) / 100}`);
  const why = (t, name) => `${cfg.levelName ?? "값"} ${fmt(value)} — ${name} 문턱 ${fmt(t)} ${cfg.lowerIsWorse ? "밑" : "이상"}`;
  if (bad(cfg.critAt)) return { state: "crit", note: why(cfg.critAt, "중단") };
  if (bad(cfg.warnAt)) return { state: "warn", note: why(cfg.warnAt, "지연") };
  // 판정할 수 없는 몫이 있다(예: 성공 기록이 NULL 인 원천) — 숨기지 않고 ?
  if (cfg.unkAt != null && value >= cfg.unkAt) return { state: "unk" };
  return { state: "ok" };
};

/**
 * 마감 뒤 기한 — "개장일 16:30 뒤엔 그날 일봉이 있어야 한다". 지난 기한 가운데 가장 최근 날(KST)보다 데이터 날이 이르면 지연.
 * lastDay = 데이터의 KST 날짜 'YYYY-MM-DD'
 */
export const judgeDue = (cfg, lastDay, now, ctx = {}) => {
  if (!cfg.due) return null;
  const [h, m] = cfg.due.split(":").map(Number);
  const cal = { calendar: cfg.calendar ?? "krx_day" };
  for (let i = 0; i < 15; i++) {
    const day = now - i * 86_400_000;
    const ymd = new Date(day + 9 * 3_600_000).toISOString().slice(0, 10);
    const dueAt = Date.parse(`${ymd}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00+09:00`) + (cfg.graceMin ?? 0) * MIN;
    if (dueAt > now) continue;
    if (!isActive(dueAt - MIN, { calendar: cal.calendar }, { krxDays: ctx.krxDays })) continue;
    if (lastDay == null) return { state: "warn", note: `${ymd} 기한 지남 · 데이터 없음` };
    return lastDay >= ymd ? { state: "ok" } : { state: "warn", note: `${ymd} ${cfg.due} 기한 지남 · 마지막 ${lastDay}` };
  }
  return { state: "ok" };
};

const isBad = (s) => s === "crit" || s === "warn";
/**
 * 이 나쁨을 잠이 만들었나 — 유예는 여기에만 준다. 전엔 깨기만 하면 다 낮춰서, 잠과 무관한 결함(3종 빠짐 · LLM 실패 · 패널 결함)이 가려졌고
 * 10분마다 깨면 열 시간 멈춘 수집기도 알림이 영영 안 갔다(OPS-010).
 * - 신선도: 나이는 깨어 있던 분이라 자는 동안 안 자란다 — 깬 뒤 몫을 빼도 문턱을 넘으면 잠들기 전부터 고장이다
 * - 값 문턱: 깨면 줄어드는 밀림(`wakeCatchUp`)만
 */
const causedBySleep = (cfg, { fresh, level }, sinceWakeMin) =>
  !(fresh && isBad(fresh.state) && (fresh.age == null || fresh.age - sinceWakeMin > (cfg.warnMin ?? 0))) && !(level && isBad(level.state) && !cfg.wakeCatchUp);

/**
 * 실시간 줄 하나 — 신선도 · 값 문턱 · 기한 중 가장 나쁜 것. 셋 다 괜찮고 장 밖이면 쉼.
 * sig = { lastAt?, value?, lastDay?, detail? } · 쿼리 실패면 sig.error
 */
export const judgeRow = (cfg, sig, now, ctx = {}) => {
  if (!sig || sig.error) return { state: "unk", note: sig?.error ?? "신호 없음" };
  const parts = [];
  const fresh = cfg.warnMin != null || cfg.critMin != null ? judgeFresh(cfg, sig.lastAt ?? null, now, ctx) : null;
  const level = judgeLevel(cfg, sig.value ?? null);
  const due = judgeDue(cfg, sig.lastDay ?? null, now, ctx);
  if (fresh) parts.push(fresh);
  if (level) parts.push(level);
  if (due) parts.push(due);
  if (!parts.length) return { state: "unk", note: "판정 규칙 없음" };
  const nonRest = parts.filter((p) => p.state !== "rest").map((p) => p.state);
  let state = parts.some((p) => p.state === "rest") && nonRest.every((s) => s === "ok") ? "rest" : worst(...nonRest);
  const notes = parts.map((p) => p.note).filter(Boolean);
  // 깬 직후 10분 — 깨면 따라잡는다. 중단은 지연까지만 낮추고(잠들기 전부터 고장이면 보이게), 지연은 쉼으로(OPS-008 — 12-18 C3
  // 깬 뒤 밀린 종목 50 → 14 를 따라잡는 동안 지연이 떴다)
  if (ctx.lastWake != null && now - ctx.lastWake < WAKE_GRACE_MIN * MIN && isBad(state) && causedBySleep(cfg, { fresh, level }, (now - ctx.lastWake) / MIN)) {
    state = state === "crit" ? "warn" : "rest";
    notes.push("깬 직후 — 따라잡는 중");
  }
  return { state, age: fresh?.age ?? null, next: fresh?.next ?? null, note: notes.join(" · ") || undefined };
};

/**
 * 백필 — 하트비트(회차)와 워터마크(위치)를 따로 잰다(FR-5).
 * cfg = { dir: +1|-1, stallMin, stallMinSession?, wait?: {calendar, window}, allowRegress? }
 * bf = { pos, target, start?, points: [{t, pos}] 오래된 것부터, runs: [{t, status}] }
 */
/**
 * 위치 이력 = 원장 회차(끝난 시각 · 그 회차가 적은 위치) + 그보다 앞의 이력 파일(매분). 원장 점이 있는 구간은 원장만 —
 * 이력 칸은 몇 초 앞에 읽은 위치를 적은 시각에 찍어, 그 사이 끝난 회차와 섞이면 위치가 앞으로 간 것처럼 보였다
 * (2026-12-07 16:00 ~ 16:19 B1 "위치 후퇴" 17번 — 원장 위치는 한 번도 뒤로 안 감). 원장은 최근 30회만 주니 그 앞은 이력 파일로 잇는다
 */
export const mergeBackfillPoints = (hist, ledger) => {
  const own = [...ledger].sort((a, b) => a.t - b.t);
  const from = own.length ? own[0].t : Infinity;
  return [...hist.filter((h) => h.t < from), ...own].sort((a, b) => a.t - b.t);
};

export const judgeBackfill = (cfg, bf, now, ctx = {}) => {
  if (!bf || bf.error) return { state: "unk", note: bf?.error ?? "신호 없음" };
  const { pos, target } = bf;
  const dir = cfg.dir ?? 1;
  const waitCal = cfg.wait ? { calendar: cfg.wait.calendar, window: cfg.wait.window } : null;
  if (pos == null) return waitCal && isActive(now, waitCal, ctx) ? { state: "wait", note: "대기 창 — 위치는 다음 회차 뒤" } : { state: "unk", note: "위치 없음" };
  const progress = bf.start != null && target != null && target !== bf.start ? clamp01((pos - bf.start) / (target - bf.start)) : null;
  const remaining = target != null ? dir * (target - pos) : null;
  if (remaining != null && remaining <= 0) return { state: "done", progress: 1, remaining: 0 };

  const points = (bf.points ?? []).filter((p) => p.pos != null).sort((a, b) => a.t - b.t);
  const runs = bf.runs ?? [];
  const actCal = cfg.wait ? { calendar: cfg.wait.calendar, window: cfg.wait.window, invert: true } : { calendar: "crypto24" };

  // 후퇴 — 위치가 거꾸로 간 회차(최근 24시간). 위치가 뒤로만 가야 하는 백필(B1)에서만 결함
  if (!cfg.allowRegress) {
    for (let i = 1; i < points.length; i++) {
      if (points[i].t < now - 86_400_000) continue;
      if (dir * (points[i].pos - points[i - 1].pos) < 0) return { state: "stall", progress, remaining, note: "위치 후퇴(결함)", regress: true };
    }
  }

  if (cfg.wait && !isActive(now, actCal, ctx)) return { state: "wait", progress, remaining, note: "대기 창", eta: eta(points, pos, remaining, now, actCal, ctx, dir) };

  // 마지막 전진 시각
  let lastMove = null;
  for (let i = points.length - 1; i > 0; i--) {
    if (points[i].pos !== points[i - 1].pos) {
      lastMove = points[i].t;
      break;
    }
  }
  const inSession = isActive(now, { calendar: "krx_session" }, ctx);
  const limit = inSession && cfg.stallMinSession ? cfg.stallMinSession : cfg.stallMin ?? 60;
  const since = lastMove ?? points[0]?.t ?? now;
  const still = activeMinutes(since, now, actCal, ctx);
  if (still > limit) {
    const spun = runs.filter((r) => r.t > since && r.status === "ok").length;
    const note = spun > 0 ? `회차 ${spun}번 돌았는데 위치 그대로 ${Math.round(still)}분(헛돌기)` : `회차 없음 ${Math.round(still)}분`;
    return { state: "stall", progress, remaining, note };
  }
  return { state: "run", progress, remaining, eta: eta(points, pos, remaining, now, actCal, ctx, dir), note: lastMove == null ? "지켜보는 중" : undefined };
};

const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** ETA(활동 분) — 남은 양 ÷ 최근 24시간(활동 시간) 진척률. 목표 쪽으로 안 움직였으면 null(추정 불가) */
export const eta = (points, pos, remaining, now, actCal, ctx, dir = 1) => {
  if (remaining == null || !points.length) return null;
  const from = backActive(now, 24 * 60, actCal, ctx);
  const base = points.find((p) => p.t >= from) ?? points[0];
  const span = activeMinutes(base.t, now, actCal, ctx);
  const moved = dir * (pos - base.pos);
  if (!(span > 0) || !(moved > 0)) return null;
  return remaining / (moved / span);
};

/** 프로세스 — launchd 에 있나 · PID · 주기형은 마지막 종료 코드 */
export const judgeProcess = (cfg, p) => {
  if (!p) return { state: "crit", note: "launchd 에 없음" };
  if (cfg.periodic) return p.exit && p.exit !== 0 ? { state: "crit", note: `마지막 종료 코드 ${p.exit}` } : { state: "ok", note: p.pid ? `PID ${p.pid}(도는 중)` : "주기형 대기" };
  return p.pid ? { state: "ok", note: `PID ${p.pid}` } : { state: "crit", note: `PID 없음(종료 코드 ${p.exit ?? "?"})` };
};

/**
 * 공통 원인 억제(FR-4) — 프로세스가 죽었으면 그 프로세스 줄은 "원인: 프로세스"로 묶고 롤업에서 한 번만 센다.
 * DB 연결 실패면 DB 줄 전부 ? 한 줄. KIS 한도 ✗ 면 국내 KIS 줄의 지연에 "원인: 한도".
 */
export const applyCauses = (rows, causes) => {
  for (const r of rows) {
    if (causes.db && r.source === "db") {
      r.state = "unk";
      r.cause = "DB";
      r.note = causes.db;
      continue;
    }
    const down = (r.procs ?? []).find((p) => causes.down?.includes(p));
    if (down && r.group !== "process" && r.state !== "ok" && !RESTFUL.has(r.state)) {
      r.cause = `프로세스 ${down}`;
      r.suppressed = true;
    } else if (causes.kis && r.kis && r.state === "warn") {
      r.cause = "KIS 한도";
    }
  }
  return rows;
};

/** 롤업(L0) — 실시간 · 백필 따로. 묶인 줄(suppressed)은 세지 않고 따로 */
export const rollup = (rows) => {
  const live = rows.filter((r) => r.kind !== "backfill");
  const bf = rows.filter((r) => r.kind === "backfill");
  const n = (arr, s) => arr.filter((r) => r.state === s && !r.suppressed).length;
  const out = {
    crit: n(live, "crit"),
    warn: n(live, "warn"),
    unk: n(live, "unk") + n(bf, "unk"),
    ok: n(live, "ok"),
    rest: n(live, "rest"),
    run: n(bf, "run"),
    stall: n(bf, "stall"),
    wait: n(bf, "wait"),
    done: n(bf, "done"),
    suppressed: rows.filter((r) => r.suppressed).length,
  };
  out.worst = out.crit || out.stall ? "crit" : out.warn ? "warn" : out.unk ? "unk" : "ok";
  return out;
};

/**
 * 알림 히스테리시스(FR-10) — 진입은 2회 연속 위반, 해제는 2회 연속 정상. 쉼 · 대기 · 끝은 알리지 않는다(이전 상태 유지).
 * prev = { alerted: bool, streak: n, state } → { next, fire: 'enter'|'leave'|null }
 */
export const hysteresis = (prev, state) => {
  const p = prev ?? { alerted: false, streak: 0, state: "ok" };
  if (RESTFUL.has(state) || state === "unk") return { next: { ...p, streak: 0 }, fire: null };
  const bad = state === "crit" || state === "stall";
  if (bad === p.alerted) return { next: { alerted: p.alerted, streak: 0, state }, fire: null };
  const streak = p.streak + 1;
  if (streak >= 2) return { next: { alerted: bad, streak: 0, state }, fire: bad ? "enter" : "leave" };
  return { next: { ...p, streak, state }, fire: null };
};

/**
 * 예측 원천(F2) — 원천마다 판정하고 가장 나쁜 것을 줄 상태로. 폐기 · 꺼짐 원천은 세지 않고 따로 적는다.
 * 실패 중 = 마지막 실패가 마지막 성공보다 나중(성공 기록이 없으면 실패가 있는 한 실패 중) → 중단.
 * 성공이 원천 문턱(분, 없으면 cfg.warnMin)을 넘으면 지연, 두 배를 넘으면 중단.
 * rows = [{ source, success: ms|null, failure: ms|null, error }]
 */
// 원천 나이도 활동 시간이다 — 맥 수면에는 자라지 않는다(12-18 12:25 ~ 12:59 수면 뒤 kis_minutes · upbit_5m '1시간 전' 경고, OPS-008)
export const judgeSources = (cfg, rows, now, ctx = {}) => {
  const retired = new Set(cfg.retiredSources ?? []);
  const disabled = new Set(cfg.disabledSources ?? []);
  const per = rows
    .filter((r) => !retired.has(r.source) && !disabled.has(r.source))
    .map((r) => {
      const lim = cfg.sourceWarnMin?.[r.source] ?? cfg.warnMin;
      if (r.failure != null && (r.success == null || r.failure > r.success)) return { ...r, state: "crit", why: `실패 중 — ${r.error ?? ""}`.trim() };
      if (r.success == null) return { ...r, state: "unk", why: "기록 없음" };
      const age = activeMinutes(r.success, now, { calendar: "crypto24" }, ctx);
      return { ...r, age, state: age > lim * 2 ? "crit" : age > lim ? "warn" : "ok", why: age > lim ? `성공 ${Math.round(age / 60)}시간 전` : "" };
    });
  const bad = per.filter((p) => p.state !== "ok").sort((a, b) => RANK[a.state] - RANK[b.state]);
  // 일부 항목만 실패한 회차는 성공이다(source_status) — 정상으로 두되 숨기지 않는다. 전엔 구글 검색어 둘이 막혀도 21/21 정상이었다
  const partial = per.filter((p) => p.state === "ok" && p.error);
  const off = [...retired, ...disabled].filter((s) => rows.some((r) => r.source === s));
  const lastAt = per.filter((p) => p.success != null).reduce((m, p) => Math.min(m, p.success), Infinity);
  return {
    state: bad.length ? bad[0].state : per.length ? "ok" : "unk",
    lastAt: Number.isFinite(lastAt) ? lastAt : null,
    value: bad.length,
    detail: `${per.length - bad.length}/${per.length} 정상` + (bad.length ? ` · ${bad.slice(0, 4).map((b) => `${b.source} ${b.why}`).join(" · ")}` : "") + (partial.length ? ` · 일부 실패: ${partial.slice(0, 3).map((p) => `${p.source}(${p.error})`).join(" · ")}` : "") + (off.length ? ` · 뺌(폐기 · 꺼짐): ${off.join(", ")}` : ""),
  };
};
