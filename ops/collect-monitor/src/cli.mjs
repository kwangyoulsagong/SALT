// 터미널 입구 — ops/salt.sh status 가 부른다(OPS-006 FR-2 · FR-11). 판정은 모니터와 같은 코드 · 같은 목록 파일.
//   node src/cli.mjs status     맨 아래 한 줄 "수집 모니터 http://127.0.0.1:4090 · 중단 n · 멈춤 n · ? n" (꺼져 있으면 ✗)
//   node src/cli.mjs lines [--problems]  줄마다 판정(--problems 면 요약 한 줄 + 문제 줄만)(salt.sh 의 옛 latest() 자리) — 모니터가 꺼져 있으면 한 회차를 직접 돈다(이력 없이)
//   node src/cli.mjs psql-vars  ops/collection-status.sql · panel-cells.sql 에 넘길 문턱(-v 이름=값) — 문턱은 collectors.json 한 곳
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HERE = join(import.meta.dirname, "..");
const URL_ = `http://127.0.0.1:${process.env.COLLECT_MONITOR_PORT ?? 4090}`;
const list = JSON.parse(readFileSync(join(HERE, "collectors.json"), "utf8"));
const byId = Object.fromEntries(list.collectors.map((c) => [c.id, c]));
const MARK = { ok: "ok", warn: "▲", crit: "✗", rest: "·", unk: "?", run: "▶", wait: "⏸", stall: "✗", done: "✓" };

const fetchSnap = async () => {
  try {
    const r = await fetch(`${URL_}/api/snapshot`, { signal: AbortSignal.timeout(3000) });
    const j = await r.json();
    return j.rows ? j : null;
  } catch {
    return null;
  }
};

const oneShot = async () => {
  const { createMonitor } = await import("./collect.mjs");
  const { createHistory } = await import("./history.mjs");
  const { readTail } = await import("./logtail.mjs");
  const { createDb, launchdList, runTree } = await import("./sources.mjs");
  const dir = mkdtempSync(join(tmpdir(), "collect-monitor-"));
  const db = createDb();
  try {
    const history = createHistory(dir);
    history.load(Date.now());
    const m = createMonitor({ db, history, list, io: { readTail, launchdList, runTree } });
    return await m.tick();
  } finally {
    await db.end().catch(() => {});
    rmSync(dir, { recursive: true, force: true });
  }
};

const kst = (ms) => (ms == null ? "—" : new Date(ms + 9 * 3_600_000).toISOString().slice(5, 16).replace("T", " "));
const ago = (min) => (min == null ? "" : min < 90 ? `${Math.round(min)}분` : min < 2880 ? `${Math.round(min / 60)}시간` : `${Math.round(min / 1440)}일`);

const cmd = process.argv[2] ?? "status";
if (cmd === "psql-vars") {
  const v = {
    crypto_stale_min: byId.C2.warnMin,
    fill_lag_min: byId.C3.fillLagMin,
    kr_stale_min: byId.K7.warnMin,
    kr_min_bars: byId.K7.minBars,
    panel_stale_h: byId.D2.warnMin / 60,
    body_target_pct: Math.round(byId.N6.warnAt * 100),
  };
  process.stdout.write(Object.entries(v).map(([k, x]) => `-v ${k}=${x}`).join(" ") + "\n");
} else if (cmd === "status") {
  const s = await fetchSnap();
  if (!s) {
    console.log(`  ✗  수집 모니터 ${URL_} — 꺼짐(ops/salt.sh up · ops/salt.sh logs collect-monitor)`);
  } else {
    const r = s.rollup;
    const old = Date.now() - s.at > 180_000;
    const mark = old ? "✗" : r.crit || r.stall ? "✗" : r.warn || r.unk ? "▲" : "ok";
    console.log(`  ${mark.padEnd(2)} 수집 모니터 ${URL_} · 중단 ${r.crit} · 멈춤 ${r.stall} · 지연 ${r.warn} · ? ${r.unk}${old ? ` · 마지막 회차 ${kst(s.at)}(멈춤)` : ""}`);
  }
} else if (cmd === "lines") {
  const s = (await fetchSnap()) ?? (await oneShot());
  const problems = process.argv.includes("--problems");
  const quiet = new Set(["ok", "rest", "run", "wait", "done"]);
  if (problems) {
    const r = s.rollup;
    console.log(`  ${r.crit || r.stall ? "✗ " : r.warn || r.unk ? "▲ " : "ok"} 수집 판정 ${kst(s.at)} — 중단 ${r.crit} · 지연 ${r.warn} · ? ${r.unk} · 정상 ${r.ok} · 쉼 ${r.rest} │ 백필 진행 ${r.run} · 멈춤 ${r.stall} · 대기 ${r.wait} · 끝 ${r.done}`);
  }
  for (const row of s.rows) {
    if (row.group === "process") continue;
    if (problems && quiet.has(row.state)) continue;
    const when = row.kind === "backfill" ? row.detail ?? "" : `${kst(row.lastAt)}${row.age != null ? ` (${ago(row.age)})` : ""}`;
    // 이유(판정 메모)를 앞에 — 화면 카드와 같은 순서(OPS-006-05)
    const tail = [row.note, row.cause ? `원인: ${row.cause}` : null, row.kind === "backfill" ? null : row.detail].filter(Boolean).join(" · ");
    console.log(`  ${(MARK[row.state] ?? "?").padEnd(2)} ${row.id.padEnd(3)} ${row.name} ${when}${tail ? ` — ${tail}` : ""}`.slice(0, 220));
  }
} else {
  console.error(`모르는 명령: ${cmd} — status | lines | psql-vars`);
  process.exit(2);
}
