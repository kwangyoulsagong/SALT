// 신호 읽기(I/O) — DB(읽기 전용 역할 · 풀 2) · launchd · 실행 트리 · 로그. 판정은 하지 않는다(judge.mjs).
// 서비스 코드를 import 하지 않는다 — 서버 .env 의 DB 주소만 읽는다(FR-1).
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import pg from "pg";

const run = promisify(execFile);
export const ROOT = join(import.meta.dirname, "..", "..", "..");
export const HERE = join(import.meta.dirname, "..");
const sqlCache = new Map();
export const sqlText = (name) => {
  if (!sqlCache.has(name)) sqlCache.set(name, readFileSync(join(HERE, "sql", `${name}.sql`), "utf8"));
  return sqlCache.get(name);
};

/** DB 주소 — COLLECT_MONITOR_DB_URL, 없으면 서버 .env 의 주소에서 사용자만 읽기 전용 역할로 바꾼다 */
export const dbUrl = () => {
  if (process.env.COLLECT_MONITOR_DB_URL) return process.env.COLLECT_MONITOR_DB_URL;
  const env = readFileSync(join(ROOT, "salt-server", ".env"), "utf8");
  const raw = env.match(/^DATABASE_URL="?([^"\n?]+)/m)?.[1];
  if (!raw) throw new Error("salt-server/.env 에 DATABASE_URL 없음");
  return raw.replace(/\/\/[^@/]*@/, "//collect_monitor_ro@");
};

// 숫자 · 시각 — numeric/bigint 는 문자열로 온다
pg.types.setTypeParser(1700, Number);
pg.types.setTypeParser(20, Number);

export const createDb = (url = dbUrl()) => {
  const pool = new pg.Pool({
    connectionString: url,
    max: 2,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    // 역할에 걸려 있지만 다른 주소로 붙어도 같게(FR-8)
    options: "-c timezone=UTC -c default_transaction_read_only=on -c statement_timeout=5000",
    application_name: "collect-monitor",
  });
  pool.on("error", () => {}); // 끊긴 유휴 연결 — 다음 쿼리가 다시 붙는다
  const query = async (name) => {
    const t0 = performance.now();
    const res = await pool.query(sqlText(name));
    return { rows: res.rows, ms: Math.round(performance.now() - t0) };
  };
  return { pool, query, end: () => pool.end() };
};

/** 행의 시각 열 → ms */
export const toMs = (v) => (v == null ? null : v instanceof Date ? v.getTime() : Date.parse(v));

/** launchd — `launchctl list` 한 번(PID · 마지막 종료 코드 · 라벨) */
export const launchdList = async () => {
  const { stdout } = await run("launchctl", ["list"], { timeout: 5000 });
  const map = {};
  for (const line of stdout.split("\n").slice(1)) {
    const [pid, status, label] = line.split("\t");
    if (!label?.startsWith("com.salt.")) continue;
    map[label] = { pid: pid === "-" ? null : Number(pid), exit: Number(status) || 0 };
  }
  return map;
};
export const LABELS = {
  server: "com.salt.server", platform: "com.salt.platform", news: "com.salt.news", "bff-rest": "com.salt.bff-rest", "bff-ws": "com.salt.bff-ws",
  "bff-worker": "com.salt.bff-worker", forecast: "com.salt.forecast-daily", "forecast-live": "com.salt.forecast-live",
  "forecast-intraday": "com.salt.forecast-intraday", "forecast-backfill": "com.salt.forecast-backfill",
};

/** 예측 실행 트리(~/.salt-run) — origin/main 보다 뒤처짐 · 손댄 소스(salt.sh run_tree 와 같은 셈) */
export const runTree = async () => {
  const dir = join(homedir(), ".salt-run");
  const git = (...a) => run("git", ["-C", dir, ...a], { timeout: 5000 }).then((r) => r.stdout.trim());
  try {
    const head = await git("rev-parse", "--short", "HEAD");
    const behind = Number(await git("rev-list", "--count", "HEAD..origin/main"));
    const dirty = (await git("status", "--porcelain", "--", "salt-forecast/src", "salt-forecast/pyproject.toml", "salt-forecast/uv.lock")).split("\n").filter(Boolean).length;
    return { head, behind, dirty };
  } catch (e) {
    return { error: `실행 트리 읽기 실패 — ${String(e.message).slice(0, 80)}` };
  }
};

export const LOGS = join(homedir(), "Library", "Logs");
