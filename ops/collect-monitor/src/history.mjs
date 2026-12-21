// 이력(OPS-006 FR-6) — 매분 판정 · 위치 · 로그 사실을 자기 저장소(data/, git 제외)에 30일. 서비스 DB 에는 쓰지 않는다.
// 하루 한 파일(JSONL, KST 날짜): ticks-YYYY-MM-DD.jsonl(회차마다 한 줄) · facts-YYYY-MM-DD.jsonl(로그 사실).
// 메모리엔 최근 2일 전부 + 그 앞 5일은 10회차에 하나(7일 스파크라인용)만 둔다.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { kstDate } from "./calendar.mjs";
import { RANK as RANK_KEYS } from "./judge.mjs";

const DAY = 86_400_000;
const SLEEP_GAP = 3 * 60_000;

export const createHistory = (dir, { retentionDays = 30 } = {}) => {
  mkdirSync(dir, { recursive: true });
  const ticks = []; // {t, r: {id: [state, age, pos]}}
  const facts = [];
  const factKeys = new Set();
  let thinnedBefore = 0;
  // 회차 사이 빈틈(= 잠) — **솎기 전** 회차로 잰다. 이틀 지난 회차는 메모리에서 10회차에 하나만 남아, 솎은 뒤 재면 깨어 있던 10분마다
  // 9분이 잠이 됐다. 하루 한 번 도는 수집기가 죽어도 나이가 안 자라 일주일 넘게 정상이었다(2026-12-21, OPS-009)
  const gaps = []; // [끝난 회차, 다음 회차]
  let lastTick = null;
  const noteGap = (t) => {
    if (lastTick != null && t - lastTick > SLEEP_GAP && t - lastTick < 3 * DAY) gaps.push([lastTick + 60_000, t]);
    lastTick = Math.max(lastTick ?? t, t);
  };
  const key = (f) => `${f.k}:${f.t}:${f.from ?? ""}`;

  const readJsonl = (file) => {
    if (!existsSync(file)) return [];
    const out = [];
    for (const line of readFileSync(file, "utf8").split("\n")) {
      if (!line) continue;
      try {
        out.push(JSON.parse(line));
      } catch {
        // 덜 쓴 줄(꺼지는 중) — 버린다
      }
    }
    return out;
  };

  const load = (now) => {
    ticks.length = 0;
    facts.length = 0;
    factKeys.clear();
    gaps.length = 0;
    lastTick = null;
    for (let i = 7; i >= 0; i--) {
      const d = kstDate(now - i * DAY);
      const ts = readJsonl(join(dir, `ticks-${d}.jsonl`));
      for (const t of ts) noteGap(t.t);
      const keep = i <= 1 ? ts : ts.filter((_, j) => j % 10 === 0);
      for (const t of keep) ticks.push(t);
      for (const f of readJsonl(join(dir, `facts-${d}.jsonl`))) {
        if (factKeys.has(key(f))) continue;
        factKeys.add(key(f));
        facts.push(f);
      }
    }
    ticks.sort((a, b) => a.t - b.t);
    thinnedBefore = now - 2 * DAY;
    facts.sort((a, b) => a.t - b.t);
  };

  const appendTick = (tick) => {
    noteGap(tick.t);
    ticks.push(tick);
    appendFileSync(join(dir, `ticks-${kstDate(tick.t)}.jsonl`), JSON.stringify(tick) + "\n");
    // 한 시간마다 — 2일보다 오래된 회차는 메모리에서 10회차에 하나로 줄인다(파일은 그대로). 이미 줄인 구간은 다시 안 줄인다
    if (tick.t - thinnedBefore > 3_600_000 + 2 * DAY) {
      const cut = tick.t - 2 * DAY;
      const lo = ticks.findIndex((t) => t.t >= thinnedBefore);
      const hi = ticks.findIndex((t) => t.t >= cut);
      if (lo >= 0 && hi > lo) ticks.splice(lo, hi - lo, ...ticks.slice(lo, hi).filter((_, j) => j % 10 === 0));
      thinnedBefore = cut;
    }
  };

  /** 새 사실만 더한다(이미 본 것 — 같은 줄을 재기동 뒤 다시 읽음 — 은 버림). 더한 수 */
  const appendFacts = (list) => {
    let n = 0;
    const byDay = new Map();
    for (const f of list) {
      const k = key(f);
      if (factKeys.has(k)) continue;
      factKeys.add(k);
      facts.push(f);
      const d = kstDate(f.t);
      byDay.set(d, (byDay.get(d) ?? "") + JSON.stringify(f) + "\n");
      n++;
    }
    for (const [d, text] of byDay) appendFileSync(join(dir, `facts-${d}.jsonl`), text);
    if (n) facts.sort((a, b) => a.t - b.t);
    return n;
  };

  /** 맥 수면 구간 — 서버 로그의 수면 줄 ∪ 내 회차 사이 3분 넘는 빈틈(모니터도 같이 잤다) */
  const sleeps = (since) => {
    const out = facts.filter((f) => f.k === "sleep" && f.to > since).map((f) => [f.from, f.to]);
    for (const g of gaps) if (g[1] > since) out.push(g);
    return out.sort((a, b) => a[0] - b[0]);
  };

  /** 마지막 깸 시각 */
  const lastWake = () => {
    const s = sleeps(Date.now() - 2 * DAY);
    return s.length ? s.at(-1)[1] : null;
  };

  /** 수집기 하나의 위치 이력 [{t, pos}] */
  const points = (id, since) => ticks.filter((t) => t.t >= since && t.r[id]?.[2] != null).map((t) => ({ t: t.t, pos: t.r[id][2] }));

  /** 최근 24시간 시간 칸(가장 나쁜 상태) — 회차가 없던 시간은 miss */
  const hourCells = (id, now) => {
    const cells = [];
    const end = Math.floor(now / 3_600_000) * 3_600_000 + 3_600_000;
    for (let h = 23; h >= 0; h--) {
      const lo = end - (h + 1) * 3_600_000;
      const hi = lo + 3_600_000;
      let best = null;
      for (const t of ticks) {
        if (t.t < lo || t.t >= hi) continue;
        const s = t.r[id]?.[0];
        if (s && (best == null || RANK_KEYS[s] < RANK_KEYS[best])) best = s;
      }
      cells.push(best ?? "miss");
    }
    return cells;
  };

  /** 7일 나이 · 위치 시계열(상세 그림) */
  const series = (id, since) => ticks.filter((t) => t.t >= since && t.r[id]).map((t) => ({ t: t.t, s: t.r[id][0], age: t.r[id][1], pos: t.r[id][2] }));

  const prune = (now) => {
    const keep = kstDate(now - retentionDays * DAY);
    for (const f of readdirSync(dir)) {
      const m = f.match(/^(ticks|facts)-(\d{4}-\d{2}-\d{2})\.jsonl$/);
      if (m && m[2] < keep) unlinkSync(join(dir, f));
    }
  };

  const readJson = (name, fallback) => {
    try {
      return JSON.parse(readFileSync(join(dir, name), "utf8"));
    } catch {
      return fallback;
    }
  };
  const writeJson = (name, value) => writeFileSync(join(dir, name), JSON.stringify(value));

  return { load, appendTick, appendFacts, sleeps, lastWake, points, hourCells, series, prune, facts, ticks, readJson, writeJson };
};
