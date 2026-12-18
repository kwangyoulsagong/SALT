// 본문 덮임 셈의 깨어 있던 시간 시계([awake-clock], OPS-008)는 세 파일이 글자 그대로 같이 쓴다 —
// 모니터 N6 줄 · 매체별 표 · 패널 칸 점검이 다른 시계로 재면 한 화면에서 둘은 정상 · 하나는 결함이 된다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const OPS = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const FILES = ["collect-monitor/sql/n6.sql", "ai-body-coverage.sql", "panel-cells.sql"];

/** [awake-clock] ~ [/awake-clock] 사이 — 줄 앞 공백은 뺀다(panel-cells 는 하위 쿼리 안이라 두 칸 들여 쓴다) */
const block = (sql) => {
  const m = sql.match(/-- \[awake-clock\][\s\S]*?-- \[\/awake-clock\]/);
  return m ? m[0].split("\n").map((l) => l.trimStart()).join("\n") : null;
};

test("세 파일의 깨어 있던 시간 시계가 같다", () => {
  const blocks = FILES.map((f) => [f, block(readFileSync(join(OPS, f), "utf8"))]);
  for (const [f, b] of blocks) assert.ok(b, `${f} 에 [awake-clock] 블록이 없다`);
  for (const [f, b] of blocks.slice(1)) assert.equal(b, blocks[0][1], `${f} 의 블록이 ${FILES[0]} 과 다르다`);
});

test("판정은 벽시계가 아니라 깨어 있던 시간이다 — 1시간 창을 벽시계로 다시 걸지 않는다", () => {
  for (const f of FILES) {
    const sql = readFileSync(join(OPS, f), "utf8");
    assert.doesNotMatch(sql, /fetched_at <= b\.title_published_at \+ interval '1 hour'/, `${f} 에 벽시계 1시간 판정이 남았다`);
    assert.match(sql, /\b(judged|ready)\b/, `${f} 가 judged 를 읽지 않는다`);
  }
});
