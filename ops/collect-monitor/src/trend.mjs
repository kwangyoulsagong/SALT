// 추이(OPS-006-14) — 매분 이력(ticks)과 로그 사실(facts)을 화면 그래프용 칸으로 모은다. 순수 함수.
// 판정은 하지 않는다 — 회차마다 이미 판정된 상태를 칸마다 센다. 화면은 받은 칸을 그리기만 한다.

const MIN = 60_000;
const HOUR = 60 * MIN;
const PROBLEM = ["crit", "warn", "unk"];

/** 범위 — 24시간은 10분 칸 144개, 7일은 1시간 칸 168개 */
export const RANGES = { "24h": { span: 24 * HOUR, step: 10 * MIN }, "7d": { span: 7 * 24 * HOUR, step: HOUR } };

const bucketsOf = (now, { span, step }) => {
  const end = Math.floor(now / step) * step + step;
  const n = span / step;
  return Array.from({ length: n }, (_, i) => end - (n - i) * step);
};

/**
 * 상태 수 추이 — 칸마다 그 칸의 마지막 회차를 센다(평균하지 않는다 — 그 시각의 실제 수).
 * 회차가 없는 칸은 `gap: true`(맥 수면 · 모니터 꺼짐) — 0 으로 채우지 않는다.
 * 백필 줄은 세지 않는다(실시간 수집기 상태만).
 */
export const stateTrend = (ticks, now, range = "24h", skip = new Set()) => {
  const r = RANGES[range] ?? RANGES["24h"];
  const starts = bucketsOf(now, r);
  const last = new Map();
  for (const t of ticks) {
    if (t.t < starts[0] || t.t >= starts.at(-1) + r.step) continue;
    const i = Math.floor((t.t - starts[0]) / r.step);
    const prev = last.get(i);
    if (!prev || t.t >= prev.t) last.set(i, t);
  }
  return starts.map((t0, i) => {
    const tick = last.get(i);
    if (!tick) return { t: t0, gap: true };
    const n = { crit: 0, warn: 0, unk: 0, ok: 0, rest: 0 };
    for (const [id, v] of Object.entries(tick.r)) {
      if (skip.has(id)) continue;
      const s = v?.[0];
      if (s === "stall") n.crit++;
      else if (s in n) n[s]++;
    }
    return { t: t0, ...n, problems: PROBLEM.reduce((a, k) => a + n[k], 0) };
  });
};

/** KIS 호출 — 10분 사실 줄을 30분 칸에 더한다(호출 · 초과). 줄이 없는 칸은 `gap` */
export const kisTrend = (facts, now, { span = 24 * HOUR, step = 30 * MIN } = {}) => {
  const starts = bucketsOf(now, { span, step });
  const acc = starts.map((t) => ({ t, calls: 0, over: 0, lines: 0 }));
  for (const f of facts) {
    if (f.k !== "kis" || f.t < starts[0] || f.t >= starts.at(-1) + step) continue;
    const b = acc[Math.floor((f.t - starts[0]) / step)];
    b.calls += f.calls ?? 0;
    b.over += f.over ?? 0;
    b.lines++;
  }
  return acc.map(({ lines, ...b }) => (lines ? b : { t: b.t, gap: true }));
};

/** 수집기마다 24시간 데이터 나이(10분 칸의 마지막 값, 없으면 null) — 미니 그래프용 */
export const ageTrend = (ticks, now, ids) => {
  const r = RANGES["24h"];
  const starts = bucketsOf(now, r);
  const out = Object.fromEntries(ids.map((id) => [id, starts.map(() => null)]));
  const lastT = new Array(starts.length).fill(-1);
  for (const t of ticks) {
    if (t.t < starts[0] || t.t >= starts.at(-1) + r.step) continue;
    const i = Math.floor((t.t - starts[0]) / r.step);
    if (t.t < lastT[i]) continue;
    lastT[i] = t.t;
    for (const id of ids) out[id][i] = t.r[id]?.[1] ?? null;
  }
  return { t0: starts[0], step: r.step, ages: out };
};

/** 수면 구간이 칸에 걸치면 칸 시작들 — 그래프 회색 띠 */
export const sleepBands = (sleeps, now, range = "24h") => {
  const r = RANGES[range] ?? RANGES["24h"];
  const from = Math.floor(now / r.step) * r.step + r.step - r.span;
  return sleeps.filter(([, to]) => to > from).map(([a, b]) => [Math.max(a, from), b]);
};
