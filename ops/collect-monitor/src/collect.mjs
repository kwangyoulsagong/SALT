// 한 회차(매분) — 신호를 모아 판정하고 이력에 남긴다. 화면 · CLI · 알림은 이 스냅샷만 읽는다.
import { join } from "node:path";
import { applyCauses, hysteresis, ICON, judgeBackfill, judgeProcess, mergeBackfillPoints, judgeRow, judgeSources, LABEL, rollup } from "./judge.mjs";
import { activeMinutes } from "./calendar.mjs";
import { kisSummary, triadSummary } from "./logtail.mjs";
import { LABELS, LOGS, toMs } from "./sources.mjs";
import { jobName, kstFull, opsCheckLine } from "./words.mjs";

const MIN = 60_000;
const HEAVY_EVERY = 10 * MIN;
const RUN_CELL = { ok: "ok", failed: "crit", skipped: "warn" };

/** 목록 항목이 부르는 SQL 이름들 */
const sqlNames = (c) => [c.signal.sql, c.signal.detail].filter(Boolean);

export const createMonitor = ({ db, history, list, io, notify = null, clock = Date.now }) => {
  const cache = new Map(); // sql 이름 → {at, rows|error, ms}
  const logState = { server: {}, bff: {}, ws: {} };
  let runTreeCache = { at: 0, value: null };
  let alerts = history.readJson("alerts.json", {});
  let pendingWake = [];
  let pendingSince = null;
  let last = null;

  const querySql = async (name, heavy, now) => {
    const hit = cache.get(name);
    if (heavy && hit && !hit.error && now - hit.at < HEAVY_EVERY) return hit;
    try {
      const { rows, ms } = await db.query(name);
      const v = { at: now, rows, ms };
      cache.set(name, v);
      return v;
    } catch (e) {
      const v = { at: now, error: String(e.message ?? e).slice(0, 160) };
      cache.set(name, v);
      return v;
    }
  };

  const tick = async () => {
    const now = clock();
    // 1) 로그 꼬리 → 사실(재기동 뒤에도 남게 이력 파일로)
    for (const [key, file, source] of [["server", "salt-server.log", "server"], ["bff", "salt-bff-worker.log", "bff-worker"], ["ws", "salt-bff-ws.log", "bff-ws"]]) {
      const r = io.readTail(join(LOGS, file), logState[key], source);
      logState[key] = r.state;
      if (r.facts.length) history.appendFacts(r.facts);
    }

    // 2) DB — 공통(달력 · 원장 · 예측 점검 · 연결) 먼저. 첫 쿼리가 연결부터 실패하면 DB 줄 전부 ? 한 줄
    const common = {};
    for (const n of ["holidays", "ledger", "ledger_hour", "opscheck", "dbconn"]) common[n] = await querySql(n, false, now);
    const dbDown = common.holidays.error && /connect|ECONNREFUSED|terminat|timeout|password|role/i.test(common.holidays.error) ? common.holidays.error : null;
    const sigs = {};
    if (!dbDown) {
      for (const c of list.collectors) for (const n of sqlNames(c)) if (!sigs[n]) sigs[n] = await querySql(n, !!c.signal.heavy, now);
    }

    // 3) launchd · 실행 트리(10분)
    let launchd = null;
    try {
      launchd = await io.launchdList();
    } catch (e) {
      launchd = { error: String(e.message) };
    }
    if (now - runTreeCache.at > HEAVY_EVERY) runTreeCache = { at: now, value: await io.runTree() };

    // 4) 달력 · 수면
    const krxDays = {};
    for (const r of common.holidays.rows ?? []) krxDays[r.d] = r.is_open;
    const sleeps = history.sleeps(now - 8 * 86_400_000);
    const lastWake = sleeps.length ? sleeps.at(-1)[1] : null;
    const ctx = { krxDays, sleeps, lastWake };

    const ledgerByJob = new Map();
    for (const r of common.ledger.rows ?? []) {
      const arr = ledgerByJob.get(r.job) ?? [];
      arr.push({ ...r, t: toMs(r.finished_at) });
      ledgerByJob.set(r.job, arr);
    }
    for (const arr of ledgerByJob.values()) arr.sort((a, b) => a.t - b.t);
    const runsOf = (jobs) => (jobs ?? []).flatMap((j) => ledgerByJob.get(j) ?? []).sort((a, b) => a.t - b.t);
    const facts = history.facts;

    // 5) 줄마다 판정
    const rows = list.collectors.map((c) => {
      const row = { id: c.id, group: c.group, name: c.name, kind: c.kind === "backfill" ? "backfill" : c.kind ?? "realtime", procs: c.procs ?? [], kis: !!c.kis, todo: c.todo, source: "db", cfg: c };
      const s = c.signal;
      const jobs = s.ledger ?? s.ledgerRemaining?.flat() ?? (s.ledgerCursor ? [s.ledgerCursor] : null);
      const runs = runsOf(jobs);
      if (jobs) {
        row.jobs = jobs;
        row.cells = runs.slice(-24).map((r) => RUN_CELL[r.status] ?? "unk");
        row.cellsKind = "runs";
        const lastErr = [...runs].reverse().find((r) => r.error);
        if (lastErr) row.lastError = `${new Date(lastErr.t).toISOString()} ${lastErr.error}`;
      }
      try {
        if (s.process) {
          row.source = "launchd";
          if (launchd.error) Object.assign(row, { state: "unk", note: launchd.error });
          else Object.assign(row, judgeProcess(c, launchd[LABELS[s.process]] ?? null));
          // 프로세스 줄은 판정 메모가 곧 설명 — 두 칸에 같은 글을 두지 않는다(CLI 가 둘 다 찍었다)
          row.detail = row.note;
          row.note = undefined;
        } else if (s.runtree) {
          row.source = "git";
          const t = runTreeCache.value;
          if (!t || t.error) Object.assign(row, { state: "unk", note: t?.error });
          else {
            row.state = t.behind || t.dirty ? "warn" : "ok";
            row.detail = t.behind || t.dirty ? `${t.head} — origin/main 보다 ${t.behind}커밋 뒤 · 손댄 소스 ${t.dirty}` : `${t.head} = origin/main`;
          }
        } else if (s.sourceStatus) {
          const q = sigs[s.sql];
          if (q?.error) Object.assign(row, { state: "unk", note: q.error });
          else {
            const j = judgeSources(c, (q?.rows ?? []).map((r) => ({ source: r.source, success: toMs(r.last_success_at), failure: toMs(r.last_failure_at), error: r.last_error })), now, ctx);
            Object.assign(row, { state: j.state, lastAt: j.lastAt, value: j.value, detail: j.detail });
          }
        } else if (c.kind === "backfill") {
          judgeBackfillRow(row, c, s, sigs, runs, now, ctx, history.points(c.id, now - 2 * 86_400_000));
        } else {
          const sig = signalOf(c, s, sigs, runs, facts, common, now, ctx);
          row.lastAt = sig.lastAt ?? null;
          row.detail = sig.detail;
          row.value = sig.value;
          row.total = sig.total;
          if (sig.error) row.error = sig.error;
          Object.assign(row, judgeRow(c, sig, now, ctx));
          if (sig.force && row.state !== "crit") {
            row.state = sig.force;
            row.note = [row.note, sig.forceNote].filter(Boolean).join(" · ");
          }
          if (s.log || s.scheduler) row.source = "log";
        }
      } catch (e) {
        Object.assign(row, { state: "unk", note: `판정 실패 — ${String(e.message).slice(0, 120)}` });
      }
      return row;
    });

    // 6) 공통 원인
    const down = list.collectors
      .filter((c) => c.signal.process && !c.periodic)
      .filter((c) => rows.find((r) => r.id === c.id)?.state === "crit")
      .map((c) => c.signal.process);
    const kisRow = rows.find((r) => r.id === "K13");
    applyCauses(rows, { down, db: dbDown, kis: kisRow && (kisRow.state === "warn" || kisRow.state === "crit") });
    for (const r of rows) {
      r.label = LABEL[r.state];
      r.icon = ICON[r.state];
      if (!r.cells) {
        r.cells = history.hourCells(r.id, now);
        r.cellsKind = "hours";
      }
      delete r.cfg;
    }
    const roll = rollup(rows);

    // 7) 이력 · 알림
    const tickRow = {};
    for (const r of rows) tickRow[r.id] = [r.state, r.age == null ? null : Math.round(r.age), r.pos ?? null];
    history.appendTick({ t: now, r: tickRow });
    const fired = [];
    for (const r of rows) {
      if (r.suppressed) continue;
      const h = hysteresis(alerts[r.id], r.state);
      alerts[r.id] = h.next;
      if (h.fire) fired.push({ id: r.id, name: r.name, fire: h.fire, state: r.state, note: r.cause ?? r.note ?? r.detail ?? "" });
    }
    history.writeJson("alerts.json", alerts);
    if (notify) {
      // 깬 직후 알림은 묶어 보내되 20분을 넘겨 쥐지 않는다 — 10분마다 깨면 영영 안 갔다(OPS-010)
      if (fired.length && pendingSince == null) pendingSince = now;
      const inGrace = lastWake != null && now - lastWake < 10 * MIN && (pendingSince == null || now - pendingSince < 20 * MIN);
      if (inGrace) pendingWake.push(...fired);
      else {
        pendingSince = null;
        const batch = [...pendingWake, ...fired];
        pendingWake = [];
        if (batch.length) notify(batch);
      }
    }

    const kis = kisSummary(facts, now);
    const conn = common.dbconn.rows?.[0];
    const procRows = rows.filter((r) => r.group === "process" && r.id !== "P11");
    last = {
      at: now,
      rollup: roll,
      rows,
      dbError: dbDown,
      chips: {
        process: `${procRows.filter((r) => r.state === "ok").length}/${procRows.length}`,
        processDown: down,
        db: conn ? `${conn.value}/${conn.total}` : "?",
        lastWake,
        kis: kis.value == null ? "줄 없음" : `${kis.value.toFixed(1)}%`,
        kisBad: kisRow?.state === "warn" || kisRow?.state === "crit",
        runTree: rows.find((r) => r.id === "P11")?.detail ?? "?",
      },
      queries: Object.fromEntries([...cache].map(([k, v]) => [k, { ms: v.ms ?? null, error: v.error ?? null, at: v.at }])),
      fired,
    };
    return last;
  };

  return { tick, last: () => last, cache };
};

const first = (q) => q?.rows?.[0] ?? null;

/**
 * W1 BFF 시세 워커(OPS-008) — 정상 신호는 10분 요약 줄(bff price-summary.ts). 값 = 지난 10분 실패 줄 수.
 * 요약이 20분 넘게 없으면 워커가 묵음(? — 죽었거나 옛 코드). 요약이 있는데 시세를 10분 넘게 못 받았거나 한 번도 반영 못 했으면 실패로 센다
 */
export const BFF_STALLED = 60;
export const bffWorkerSignal = (facts, now, ctx = {}) => {
  // 맥 수면 · 꺼짐에는 시간이 흐르지 않는다(calendar.mjs) — 마지막 시세 나이는 깨어 있던 분으로, 깬 지 3분 안 실패 줄(잠든 사이
  // 끊긴 연결의 ECONNRESET)은 세지 않는다. 12-18 12:3x 수면 뒤 '마지막 시세 912초 전'이 멈춤으로 떴다(OPS-008)
  const awakeMin = (from, to) => activeMinutes(from, to, { calendar: "crypto24" }, ctx);
  const errs = facts.filter((f) => f.k === "bffError" && f.t > now - 10 * MIN && awakeMin(f.t - 3 * MIN, f.t) >= 2.99);
  const summary = facts.filter((f) => f.k === "bffSummary" && f.t > now - 20 * MIN).at(-1);
  if (!summary) {
    return errs.length ? { value: errs.length, detail: errs.at(-1).msg } : { value: null, detail: "10분 요약 없음 — 워커 묵음" };
  }
  const priceAwakeMin = summary.lastAgoSec == null ? null : awakeMin(summary.t - summary.lastAgoSec * 1000, summary.t);
  // 반영 0 은 10분 내내 깨어 있었을 때만 — 막 깬 회차는 새 시세가 오기 전이라 0 이 정상이다(워커가 묵은 값을 보내지 않는다, BFF-REQ-155)
  const stalled = priceAwakeMin == null || priceAwakeMin > 10 || (summary.flushes === 0 && awakeMin(summary.t - 10 * MIN, summary.t) > 9);
  const head = `반영 ${summary.flushes} · 구독 ${summary.subscribed} · 마지막 시세 ${summary.lastAgoSec == null ? "-" : summary.lastAgoSec + "초 전"}`;
  if (errs.length) return { value: errs.length, detail: `${errs.at(-1).msg} · ${head}` };
  // 시세가 멈춘 것은 실패 몇 줄보다 무겁다 — 중단 문턱(critAt)에 닿게 해 알림이 간다(전엔 지연까지만이라 알림이 갈 수 없었다)
  if (stalled) return { value: BFF_STALLED, detail: `시세 반영 멈춤 — ${head}` };
  return { value: 0, detail: head };
};

/** W2 화면 시세(OPS-010) — bff-ws 는 프로세스 줄만 있어 소켓이 얼어도 정상이었다. 보는 사람이 없으면(구독 0) 안 오는 게 맞다 */
export const bffScreenSignal = (facts, now, ctx = {}) => {
  const s = facts.filter((f) => f.k === "wsSummary" && f.t > now - 20 * MIN).at(-1);
  if (!s) return { value: null, detail: "10분 요약 없음" };
  if (s.subscribed === 0) return { value: 0, detail: "보는 화면 없음" };
  const age = s.lastAgoSec == null ? null : activeMinutes(s.t - s.lastAgoSec * 1000, s.t, { calendar: "crypto24" }, ctx);
  return { value: age == null ? 0 : Math.round(age * 10) / 10, detail: `접속 ${s.clients} · 구독 ${s.subscribed} · 마지막 시세 ${s.lastAgoSec == null ? "아직" : s.lastAgoSec + "초 전"}` };
};

/** 실시간 · 점검 줄의 신호 */
const signalOf = (c, s, sigs, runs, facts, common, now, ctx = {}) => {
  const okRuns = runs.filter((r) => r.status === "ok");
  const ledgerLast = okRuns.at(-1)?.t ?? null;
  if (s.log === "kis") return { ...kisSummary(facts, now), forceNote: "연속 실패" };
  if (s.log === "triad") return triadSummary(facts);
  if (s.log === "bffScreen") return bffScreenSignal(facts, now, ctx);
  if (s.log === "bffWorker") return bffWorkerSignal(facts, now, ctx);
  if (s.scheduler) {
    // 지난 1시간 작업 × 상태 수(ledger_hour.sql) — 작업당 30회로 자른 ledger.sql 로 세면 매분 작업이 반만 잡힌다
    const q = common.ledger_hour;
    if (q?.error) return { error: q.error };
    const skipped = {};
    let failed = 0;
    for (const r of q?.rows ?? []) {
      if (r.status === "skipped") skipped[r.job] = r.n;
      if (r.status === "failed") failed += r.n;
    }
    const top = Object.entries(skipped).sort((a, b) => b[1] - a[1]);
    const loops = facts.filter((f) => f.k === "loop" && f.t > now - 60 * MIN);
    const worstLoop = loops.reduce((m, f) => Math.max(m, f.maxMs), 0);
    return {
      value: top[0]?.[1] ?? 0,
      force: failed ? "warn" : null,
      forceNote: failed ? `실패 회차 ${failed}` : null,
      detail: `1시간 중복 건너뜀 ${top.slice(0, 3).map(([j, n]) => `${jobName(j)} ${n}`).join(" · ") || "0"} · 실패 ${failed} · 루프 막힘 ${loops.length}회${worstLoop ? `(최대 ${worstLoop}ms)` : ""}`,
    };
  }
  if (s.opscheck) {
    const q = common.opscheck;
    if (q.error) return { error: q.error };
    const rows = (q.rows ?? []).filter((r) => (s.opscheck === "jobs" ? !r.subject.startsWith("ledger:") : true));
    const bad = rows.filter((r) => r.status !== "ok");
    return {
      lastAt: toMs(rows[0]?.as_of),
      value: bad.length,
      detail: bad.length ? bad.map(opsCheckLine).join(" · ") : `${rows.length}개 모두 정상`,
    };
  }
  const q = s.sql ? sigs[s.sql] : null;
  if (q?.error) return { error: q.error };
  const r = first(q) ?? {};
  const d = s.detail ? first(sigs[s.detail]) : null;
  return {
    lastAt: toMs(r.last_at) ?? ledgerLast,
    value: r.value ?? null,
    total: r.total ?? null,
    lastDay: r.last_day ?? null,
    detail: r.detail ?? d?.detail ?? (ledgerLast ? `마지막 회차 ${okRuns.at(-1).note ?? "정상"}` : undefined),
  };
};

/** 백필 줄 — 위치 · 목표 · 회차 → 진행 / 대기 / 멈춤 / 끝 */
const judgeBackfillRow = (row, c, s, sigs, runs, now, ctx, hist) => {
  row.unit = c.unit ?? "count";
  if (c.freshAs) {
    // 주기형 재실행(B8) — 신선도로 판정해 백필 상태로 옮긴다
    const q = sigs[s.sql];
    const r = first(q) ?? {};
    const j = q?.error ? { state: "unk", note: q.error } : judgeRow(c, { lastAt: toMs(r.last_at) }, now, ctx);
    Object.assign(row, { ...j, state: c.freshAs[j.state] ?? j.state, lastAt: toMs(r.last_at), detail: r.detail });
    return;
  }
  let pos = null;
  let target = null;
  let start = null;
  let detail;
  let points = [];
  if (s.ledgerCursor) {
    const withPos = runs.filter((r) => r.cursor_after);
    const lastRun = withPos.at(-1);
    pos = lastRun ? Date.parse(lastRun.cursor_after) : null;
    const goal = lastRun?.note?.match(/목표 (\d{4}-\d{2}-\d{2})/)?.[1];
    target = goal ? Date.parse(`${goal}T00:00:00Z`) : now - 365 * 86_400_000;
    start = now;
    points = withPos.map((r) => ({ t: r.t, pos: Date.parse(r.cursor_after) }));
    // 위치는 서울 시각 · 목표는 한 번만(회차 메모에도 `목표 …` 가 있어 두 번 찍혔다)
    const memo = (lastRun?.note ?? "").replace(/\s*·?\s*목표 \d{4}-\d{2}-\d{2}/g, "").replace(/^\s*·\s*/, "").trim();
    detail = lastRun ? [`위치 ${kstFull(lastRun.cursor_after)}`, `목표 ${goal ?? "1년 전"}`, memo || null].filter(Boolean).join(" · ") : "원장에 위치 없음";
  } else if (s.ledgerRemaining) {
    // 같은 유스케이스를 다른 시각에 부르는 작업은 한 묶음(마지막 보고가 그 묶음의 남은 양) — 묶음마다 더한다
    const groups = s.ledgerRemaining.map((g) => (Array.isArray(g) ? g : [g]));
    const latest = groups.map((g) => runs.filter((r) => g.includes(r.job) && r.remaining != null).at(-1) ?? null);
    const missing = groups.filter((_, i) => !latest[i]).map((g) => g[0]);
    const known = latest.filter(Boolean);
    pos = known.length ? known.reduce((n, r) => n + r.remaining, 0) : null;
    // 보고 안 한 묶음이 있으면 끝이라 말할 수 없다
    target = missing.length ? -1 : 0;
    const byT = new Map();
    for (const r of runs.filter((x) => x.remaining != null)) byT.set(r.t, r.remaining);
    points = known.length === groups.length ? [...byT].map(([t]) => ({ t, pos: groups.reduce((n, g) => n + (runs.filter((r) => g.includes(r.job) && r.remaining != null && r.t <= t).at(-1)?.remaining ?? 0), 0) })) : [];
    detail = [known.map((r) => `${jobName(r.job)} 남음 ${r.remaining}${r.note ? ` (${r.note})` : ""}`).join(" · "), missing.length ? `보고 전: ${missing.map(jobName).join(", ")}` : null, !known.length && runs.at(-1)?.note ? runs.at(-1).note : null].filter(Boolean).join(" · ") || "원장에 남은 양 없음";
    if (missing.length && pos === 0) pos = null; // 보고한 묶음은 끝났지만 나머지를 모른다 → ?
  } else {
    const q = sigs[s.sql];
    if (q?.error) return Object.assign(row, { state: "unk", note: q.error });
    const r = first(q) ?? {};
    pos = r.pos ?? null;
    target = r.target ?? null;
    detail = r.detail;
    if (c.dir === 1 && target != null) start = 0;
  }
  // 위치 이력 = 원장 회차 + 그 앞의 이력 파일(매분) — `mergeBackfillPoints`
  const merged = mergeBackfillPoints(hist, points);
  const j = judgeBackfill(c, { pos, target, start, points: merged, runs: runs.map((r) => ({ t: r.t, status: r.status })) }, now, ctx);
  Object.assign(row, j, { pos, target, detail, lastAt: runs.at(-1)?.t ?? null });
};
