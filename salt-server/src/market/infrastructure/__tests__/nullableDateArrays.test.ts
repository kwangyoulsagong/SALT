import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

/**
 * 빌 수 있는 시각 열을 `Date | null` 배열째 `::timestamptz[]` 로 넘기지 않는다(SRV-REQ-267).
 *
 * 값이 전부 null 이면 Prisma 가 배열을 `integer[]` 로 묶어 Postgres 가 캐스트를 거절한다(42846). 11-17 실적 문서 · 12-21 VI · 서킷브레이커로
 * 두 번 터졌다. 끝 · 해제 · 만료처럼 "아직 없음"이 정상인 이름만 본다 — ISO 문자열로 바꿔 `::text[]::timestamptz[]` 로 넘긴다
 */
const NULLABLE = /\$\{col\(\(\w+\) => \w+\.(\w*(?:ended|released|expires|delisted|scheduled|extracted|purged|closed)At)\)\}::timestamptz\[\]/i;
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? (f === "__tests__" || f === "node_modules" ? [] : walk(p)) : p.endsWith(".ts") ? [p] : [];
  });

describe("빌 수 있는 시각 배열", () => {
  it("검사식이 그 모양을 잡는다", () => {
    assert.match("${col((e) => e.releasedAt)}::timestamptz[]", NULLABLE);
    assert.doesNotMatch("${col((e) => isoOrNull(e.releasedAt))}::text[]::timestamptz[]", NULLABLE);
  });
  it("src 전체에 0건", () => {
    const hits = walk(join(__dirname, "../../..")).filter((p) => NULLABLE.test(readFileSync(p, "utf8")));
    assert.deepEqual(hits, []);
  });
});
