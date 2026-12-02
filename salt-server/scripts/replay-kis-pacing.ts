/**
 * KIS 한도 재생(`SRV-REQ-071`) — 서버 로그의 `KIS 10분` 줄에서 장중(09:00 ~ 15:30) 10분 창 호출 수를 읽어, 그 날들의 부르는 모양을
 * 페이서 시뮬레이션(`src/shared/infrastructure/__tests__/support/kisLimitSim.ts`)에 다시 흘린다. DB · KIS · 서버 재기동 없음.
 *
 * ```bash
 * ./node_modules/.bin/tsx scripts/replay-kis-pacing.ts ~/Library/Logs/salt-server.log.old-20261202-150407
 * ```
 *
 * 부를 양 = 창의 (호출 − 초과) — 로그의 호출에는 재시도가 섞여 있어 그만큼 뺀다. 창 안의 시각 분포는 모른다(매분 회차 셋으로 가정).
 */
import { readFileSync } from "node:fs";

import { simulateKis, type KisModel, type SimOptions } from "../src/shared/infrastructure/__tests__/support/kisLimitSim";

const path = process.argv[2];
if (!path) {
  console.error("사용법: tsx scripts/replay-kis-pacing.ts <서버 로그 경로>");
  process.exit(1);
}

// 날짜 → 장중 10분 창 수요(시각 순)
const days = new Map<string, number[]>();
for (const raw of readFileSync(path, "utf8").split("\n")) {
  if (!raw.includes("KIS 10분")) continue;
  const line = raw.replace(/\x1b\[[0-9;]*m/g, "");
  const m = line.match(/^(\d{4}-\d{2}-\d{2}) (\d{2}):(\d{2})/);
  if (!m) continue;
  const minutes = Number(m[2]) * 60 + Number(m[3]);
  // 창 끝 시각이 09:10 ~ 15:30 인 줄 = 장중
  if (minutes < 9 * 60 + 10 || minutes > 15 * 60 + 30) continue;
  let demand = 0;
  for (const g of line.matchAll(/[A-Z0-9]+ (\d+)\/(\d+)\/(\d+)/g)) demand += Number(g[1]) - Number(g[3]);
  const list = days.get(m[1]) ?? [];
  list.push(demand);
  days.set(m[1], list);
}

const POLICIES: [string, Partial<SimOptions>][] = [
  ["지금(고정 1초 · 초과마다 쉬기 두 배)", { variant: "before" }],
  ["새 신호만 쉬기", { variant: "guard" }],
  ["감속 창(KIS_ADAPTIVE_PACING=window)", { variant: "adaptive", adaptive: { increaseFactor: 2, recoverMsPerStart: 100 } }],
  ["고정 1.1초(KIS_REQUESTS_PER_SECOND=0.91)", { variant: "before", perSecond: 1 / 1.1 }],
  ["고정 1.2초(KIS_REQUESTS_PER_SECOND=0.83)", { variant: "before", perSecond: 1 / 1.2 }],
  ["고정 1.3초(KIS_REQUESTS_PER_SECOND=0.77)", { variant: "before", perSecond: 1 / 1.3 }],
  ["감속 창 + 고정 1.1초", { variant: "adaptive", perSecond: 1 / 1.1, adaptive: { increaseFactor: 2, recoverMsPerStart: 110 } }],
  ["동시 2(KIS_MAX_IN_FLIGHT=2)", { variant: "before", maxInFlight: 2 }],
];
const MODELS: KisModel[] = ["second", "inflight", "busy"];

const main = async () => {
  const demand = [...days.values()].flat().reduce((a, b) => a + b, 0);
  console.log(`장중 ${days.size}일 · 10분 창 ${[...days.values()].reduce((a, d) => a + d.length, 0)}개 · 부를 양 ${demand}건`);
  for (const model of MODELS) {
    console.log(`\n[${model}]`);
    let base = 0;
    for (const [label, policy] of POLICIES) {
      let calls = 0;
      let over = 0;
      let inSpan = 0;
      let p95 = 0;
      for (const [day, windows] of days) {
        const r = await simulateKis({ model, windows, seed: Number(day.replaceAll("-", "")) % 997, variant: "before", ...policy });
        calls += r.calls;
        over += r.rateLimited;
        inSpan += r.succeededInSpan;
        p95 = Math.max(p95, r.p95WaitMs);
      }
      if (!base) base = inSpan;
      console.log(
        `  ${label.padEnd(40)} 초과 ${((over / calls) * 100).toFixed(2)}% · 장중에 받은 양 ${inSpan} (${(((inSpan - base) / base) * 100).toFixed(1)}%) · 대기 p95(가장 나쁜 날) ${(p95 / 1000).toFixed(0)}초`
      );
    }
  }
};

void main();
