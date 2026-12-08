import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, it } from "node:test";

/**
 * 거래소 차트용 세 메서드(`dailyCandles` · `weeklyCandles` · `minuteCandles`)는 한도 줄에서 **수집보다 먼저** 나간다
 * (`UpbitClient` `UPBIT_PRIORITY.viewer`, `SRV-REQ-256`). 워커 · 수집이 이 셋을 부르기 시작하면 화면 몫을 수집이 가로채
 * 우선순위가 아무것도 앞세우지 못한다 — 그래서 부르는 곳을 화면 유스케이스로 묶는다. 수집 · 백필은 `candlesByTimeframe`.
 */
const SRC = resolve(__dirname, "../../..");
const VIEWER_CALLERS = new Set([
  "market/application/ReadMarketData.ts", // GetChartData — 코인 상세 차트
  "market/application/GetMarketSummary.ts", // 시장 요약 스파크라인 — 화면 요청 때 · 캐시
]);
const CALL = /\bexchange\.(dailyCandles|weeklyCandles|minuteCandles)\(/g;

const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "__tests__" ? [] : sources(path);
    return path.endsWith(".ts") ? [path] : [];
  });

describe("업비트 화면 우선순위 — 차트용 메서드는 화면 유스케이스만", () => {
  it("거래소 차트용 메서드를 부르는 파일이 화면 유스케이스 목록 안이다", () => {
    const callers = new Map<string, string[]>();
    for (const path of sources(SRC)) {
      const hits = [...readFileSync(path, "utf8").matchAll(CALL)].map((m) => m[1]);
      if (hits.length) callers.set(relative(SRC, path), hits);
    }
    const outside = [...callers.keys()].filter((file) => !VIEWER_CALLERS.has(file));
    assert.deepEqual(outside, [], `화면 우선순위 메서드를 화면 밖에서 부른다 — 수집은 candlesByTimeframe: ${outside.join(", ")}`);
    // 목록이 헛돌지 않게 — 두 화면 유스케이스가 실제로 부른다
    assert.deepEqual([...callers.keys()].sort(), [...VIEWER_CALLERS].sort());
  });
});
