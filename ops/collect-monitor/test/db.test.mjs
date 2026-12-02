// 실 DB 시험(OPS-006 AC 6 · 7) — 읽기 전용 역할로 쓰기 거부 · UTC 경계 · 실제로 보내는 SQL 의 실행 계획에 봉 표 전체 스캔 0.
// DB 에 닿지 않으면 건너뛴다(역할은 `ops/salt.sh up` 또는 psql -f sql/role.sql).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
import { dbUrl, ROOT } from "../src/sources.mjs";

const SQL_DIR = join(import.meta.dirname, "..", "sql");
const connect = async (url) => {
  const c = new pg.Client({ connectionString: url, connectionTimeoutMillis: 3000 });
  await c.connect();
  return c;
};
let ro = null;
try {
  ro = await connect(dbUrl());
} catch {
  ro = null;
}
const skip = ro ? false : "DB 또는 collect_monitor_ro 역할 없음";

test("읽기 전용 — 쓰기 시도는 실패한다", { skip }, async () => {
  await assert.rejects(ro.query("create temp table cm_probe(a int)"), /read-only/);
  await assert.rejects(ro.query("delete from kr_news_title_gap where false"), /read-only|permission/);
  // 역할 기본값을 꺼도 권한이 막는다
  await assert.rejects(ro.query("begin read write; insert into kr_news_title_gap(id, from_at, to_at, created_at) values ('x', now(), now(), now())"), /permission|read-only/);
  await ro.query("rollback");
  // KIS 토큰 원문 열은 못 읽는다
  await assert.rejects(ro.query("select token from external_api_tokens limit 1"), /permission/);
});

test("timezone UTC 경계 — UTC 벽시계 열 · timestamptz 열 각 1건", { skip }, async () => {
  const env = readFileSync(join(ROOT, "salt-server", ".env"), "utf8");
  const admin = await connect(env.match(/^DATABASE_URL="?([^"\n?]+)/m)[1]);
  try {
    assert.equal((await ro.query("show timezone")).rows[0].TimeZone, "UTC");
    // UTC 벽시계 열(timestamp) — 세션에서 그냥 timestamptz 로 바꾸면 UTC 로 읽혀야 한다. 관리자(서울 세션)는 명시 변환
    const a = (await ro.query("select extract(epoch from max(price_updated_at)::timestamptz) e from kr_stock_quotes")).rows[0].e;
    const b = (await admin.query("select extract(epoch from max(price_updated_at) at time zone 'UTC') e from kr_stock_quotes")).rows[0].e;
    assert.equal(Number(a), Number(b));
    // timestamptz 열 — 세션과 무관하게 같은 순간
    const c = (await ro.query("select extract(epoch from max(fetched_at)) e from news_ai_body")).rows[0].e;
    const d = (await admin.query("select extract(epoch from max(fetched_at)) e from news_ai_body")).rows[0].e;
    assert.equal(Number(c), Number(d));
    // localtimestamp 가 UTC 벽시계와 같다(signal-skill-stale 식이 9시간 어긋나지 않는다)
    const z = (await ro.query("select abs(extract(epoch from (now() at time zone 'UTC') - localtimestamp)) z")).rows[0].z;
    assert.ok(Number(z) < 1);
  } finally {
    await admin.end();
  }
});

test("실행 계획 — price_history · forecast.price_bar 전체 스캔 0(보내는 SQL 전부)", { skip }, async () => {
  const files = readdirSync(SQL_DIR).filter((f) => f.endsWith(".sql") && f !== "role.sql");
  const bad = [];
  for (const f of files) {
    const plan = (await ro.query(`explain (format json) ${readFileSync(join(SQL_DIR, f), "utf8")}`)).rows[0]["QUERY PLAN"];
    const walk = (n) => {
      if (n["Node Type"] === "Seq Scan" && ["price_history", "price_bar"].includes(n["Relation Name"])) bad.push(`${f}: ${n["Relation Name"]}`);
      for (const k of n.Plans ?? []) walk(k);
    };
    walk(plan[0].Plan);
  }
  assert.deepEqual(bad, []);
  assert.ok(files.length > 30);
});

test.after(async () => ro?.end());
