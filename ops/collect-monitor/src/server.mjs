// 수집 모니터 서버(OPS-006) — 127.0.0.1:4090 만. 매분 한 회차 · 화면은 /api/snapshot 을 읽어 그리기만 한다.
// 쓰기 동작 없음(FR-8 · FR-12) — 수집기를 다시 돌리거나 멈추는 경로가 없다.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { createMonitor } from "./collect.mjs";
import { createHistory } from "./history.mjs";
import { readTail } from "./logtail.mjs";
import { notifyMac } from "./notify.mjs";
import { createDb, HERE, launchdList, LOGS, runTree, sqlText } from "./sources.mjs";
import { cssVarsOf, loadTokens } from "./tokens.mjs";
import { ageTrend, kisTrend, sleepBands, stateTrend } from "./trend.mjs";

const PORT = Number(process.env.COLLECT_MONITOR_PORT ?? 4090);
const HOST = "127.0.0.1";
const list = JSON.parse(readFileSync(join(HERE, "collectors.json"), "utf8"));
const db = createDb();
// 디자인 토큰 — 기동 때 한 번 원본에서 읽는다(못 읽으면 화면 기본값)
const tokens = await loadTokens(join(HERE, "..", ".."));
const tokenCss = tokens ? cssVarsOf(tokens) : "";
console.log(tokens ? "디자인 토큰 — salt-microFe/packages/tokens 에서 읽음" : "디자인 토큰 — 원본을 못 읽어 화면 기본값");
const BACKFILL = new Set(list.collectors.filter((c) => c.kind === "backfill").map((c) => c.id));
const history = createHistory(join(HERE, "data"));
history.load(Date.now());
history.prune(Date.now());
const monitor = createMonitor({
  db,
  history,
  list,
  io: { readTail, launchdList, runTree },
  notify: process.env.COLLECT_MONITOR_NOTIFY === "0" ? null : notifyMac,
});

let running = false;
const loop = async () => {
  if (running) return;
  running = true;
  try {
    const s = await monitor.tick();
    const r = s.rollup;
    console.log(`${new Date(s.at).toISOString()} 중단 ${r.crit} · 지연 ${r.warn} · ? ${r.unk} · 정상 ${r.ok} · 쉼 ${r.rest} │ 백필 진행 ${r.run} · 멈춤 ${r.stall} · 끝 ${r.done}${s.fired.length ? ` · 알림 ${s.fired.length}` : ""}`);
  } catch (e) {
    console.error(`회차 실패 — ${e.stack ?? e}`);
  } finally {
    running = false;
  }
};
// 분 경계에 맞춰 돈다(회차 칸 · 수면 빈틈 판정이 분 단위)
await loop();
setTimeout(() => {
  loop();
  setInterval(loop, 60_000);
}, 60_000 - (Date.now() % 60_000) + 2_000);
setInterval(() => history.prune(Date.now()), 6 * 3_600_000);

const page = () => readFileSync(join(HERE, "public", "index.html"), "utf8").replace("/*TOKENS*/", tokenCss);

/** 추이(OPS-006-14) — 상태 수 · KIS 호출 · 수집기별 24시간 나이 · 수면 띠 */
const trend = (range) => {
  const now = Date.now();
  const live = list.collectors.filter((c) => !BACKFILL.has(c.id)).map((c) => c.id);
  const rng = range === "7d" ? "7d" : "24h";
  return {
    at: now,
    range: rng,
    states: stateTrend(history.ticks, now, rng, BACKFILL),
    kis: kisTrend(history.facts, now),
    ages: ageTrend(history.ticks, now, live),
    sleeps: sleepBands(history.sleeps(now - 8 * 86_400_000), now, rng),
  };
};

/** 상세(L2) — 7일 나이 · 위치, 판정 SQL 원문, 원장 최근 회차, 로그 5줄 */
const detail = (id) => {
  const snap = monitor.last();
  const row = snap?.rows.find((r) => r.id === id);
  const cfg = list.collectors.find((c) => c.id === id);
  if (!row || !cfg) return null;
  const since = Date.now() - 7 * 86_400_000;
  const sqls = [cfg.signal.sql, cfg.signal.detail].filter(Boolean).map((n) => ({ name: `${n}.sql`, text: sqlText(n) }));
  if (cfg.signal.ledger || cfg.signal.ledgerRemaining || cfg.signal.ledgerCursor) sqls.push({ name: "ledger.sql", text: sqlText("ledger") });
  if (cfg.signal.opscheck) sqls.push({ name: "opscheck.sql", text: sqlText("opscheck") });
  const proc = cfg.procs?.[0];
  const logFile = { server: "salt-server.log", news: "salt-news.log", "bff-worker": "salt-bff-worker.log", platform: "salt-platform.log" }[proc];
  let logLines = [];
  if (logFile) {
    try {
      const text = readFileSync(join(LOGS, logFile), "utf8").slice(-400_000).replace(/\x1b\[[0-9;]*m/g, "");
      const keys = [...(row.jobs ?? []), ...(cfg.logKeys ?? [])];
      const lines = text.split("\n").filter((l) => l && (keys.length ? keys.some((k) => l.includes(k)) : /warn|error/.test(l)));
      logLines = lines.slice(-5);
    } catch {
      logLines = [];
    }
  }
  const restarts = history.facts.filter((f) => f.k === "sleep" && f.to > since).map((f) => ({ t: f.to, label: "수면" }));
  return { row, cfg, series: history.series(id, since), sqls, logLines, marks: restarts };
};

const send = (res, code, body, type = "application/json; charset=utf-8") => {
  res.writeHead(code, { "content-type": type, "cache-control": "no-store", "x-content-type-options": "nosniff" });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};

createServer((req, res) => {
  if (req.method !== "GET") return send(res, 405, { error: "읽기 전용" });
  const url = new URL(req.url, `http://${HOST}`);
  if (url.pathname === "/") return send(res, 200, page(), "text/html; charset=utf-8");
  if (url.pathname === "/api/snapshot") return send(res, 200, monitor.last() ?? { error: "첫 회차 전" });
  if (url.pathname === "/api/groups") return send(res, 200, list.groups);
  if (url.pathname === "/api/trend") return send(res, 200, trend(url.searchParams.get("range")));
  const m = url.pathname.match(/^\/api\/collector\/([A-Z]\d{1,2})$/);
  if (m) {
    const d = detail(m[1]);
    return d ? send(res, 200, d) : send(res, 404, { error: "없는 수집기" });
  }
  if (url.pathname === "/health") return send(res, monitor.last() && Date.now() - monitor.last().at < 180_000 ? 200 : 503, { at: monitor.last()?.at ?? null });
  send(res, 404, { error: "없음" });
}).listen(PORT, HOST, () => console.log(`수집 모니터 http://${HOST}:${PORT}`));

const stop = async () => {
  await db.end().catch(() => {});
  process.exit(0);
};
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
