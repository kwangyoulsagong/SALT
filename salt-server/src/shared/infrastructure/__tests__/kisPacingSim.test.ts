import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { simulateKis, type KisModel, type SimOptions } from "./support/kisLimitSim";

/**
 * KIS 한도 재생 시뮬레이션(`SRV-REQ-071`) — 실제 페이서 · 가상 시계 · 모형 셋(`support/kisLimitSim.ts`).
 *
 * 이 시험이 지키는 것은 **결정의 근거**다: "초과 ≤ 1% 를 받는 양을 안 깎고 내는 안이 세 모형 모두에서는 없다" — 그래서 감속 창
 * (`KIS_ADAPTIVE_PACING=window`)은 기본 꺼짐이고 켤지는 실측으로 정한다(spec 결정 표). 더 나은 안을 찾아 이 시험이 깨지면
 * 그 안을 기본으로 올릴 근거가 생긴 것이다.
 */
const MODELS: KisModel[] = ["second", "inflight", "busy"];
const SEEDS = [1, 2];
/** 포화 한 시간 — 10분에 720건(1.2건/s)을 세운다. 줄이 늘 차 있어 `succeededInSpan` 이 곧 받는 양 */
const SATURATED = Array(6).fill(720);
/** 장중 0.9건/s 창(11-16 ~ 11-20 장중 10분 창 65개가 이 근처 · 초과 2.45%) */
const BUSY_HOUR = Array(6).fill(540);

const run = async (o: Omit<SimOptions, "seed">) => {
  let calls = 0;
  let over = 0;
  let span = 0;
  for (const seed of SEEDS) {
    const r = await simulateKis({ ...o, seed });
    calls += r.calls;
    over += r.rateLimited;
    span += r.succeededInSpan;
  }
  return { ratio: over / calls, volume: span / SEEDS.length };
};

const WINDOW = { variant: "adaptive" as const, adaptive: { increaseFactor: 2, recoverMsPerStart: 100 } };

describe("KIS 한도 재생 — 모형이 관측을 재현한다 (SRV-REQ-071)", () => {
  for (const model of MODELS) {
    it(`${model}: 1건/s 고정 간격이면 초과 1 ~ 3%(관측 1.65 ~ 2.45%)`, async () => {
      const { ratio } = await run({ model, variant: "before", windows: BUSY_HOUR });
      assert.ok(ratio >= 0.01 && ratio <= 0.03, `${(ratio * 100).toFixed(2)}%`);
    });
  }

  for (const model of ["second", "inflight"] as const) {
    it(`${model}: 1.8건/s 면 초과 20% 넘게(관측 31%) — 속도를 올려 받는 양을 늘릴 수 없다`, async () => {
      const { ratio } = await run({ model, variant: "before", windows: BUSY_HOUR, perSecond: 1.8 });
      assert.ok(ratio > 0.2, `${(ratio * 100).toFixed(2)}%`);
    });
  }
});

describe("KIS 한도 재생 — 초과 ≤ 1% 와 받는 양의 맞바꿈 (SRV-REQ-071)", () => {
  it("새 신호만 쉬기는 초과 · 받는 양을 깎지 않는다(같이 떠 있던 초과가 쉬기를 키우지 않는다)", async () => {
    for (const model of MODELS) {
      const before = await run({ model, variant: "before", windows: SATURATED });
      const guard = await run({ model, variant: "guard", windows: SATURATED });
      assert.ok(guard.ratio <= before.ratio + 1e-9, model);
      assert.ok(guard.volume >= before.volume, model);
    }
  });

  it("감속 창은 몰려 오는 초과(busy)에서 ≤ 1% 에 가깝고 받는 양 −6% 안 — 처리 중 상한(inflight)에선 1% 를 못 맞춘다", async () => {
    const busyBefore = await run({ model: "busy", variant: "before", windows: SATURATED });
    const busyWindow = await run({ model: "busy", ...WINDOW, windows: SATURATED });
    assert.ok(busyWindow.ratio <= 0.011, `busy ${(busyWindow.ratio * 100).toFixed(2)}%`);
    assert.ok(busyWindow.volume >= busyBefore.volume * 0.94, `busy 받는 양 ${busyWindow.volume} / ${busyBefore.volume}`);

    const inflightWindow = await run({ model: "inflight", ...WINDOW, windows: SATURATED });
    assert.ok(inflightWindow.ratio > 0.015, `inflight ${(inflightWindow.ratio * 100).toFixed(2)}%`);
  });

  it("받는 양 −2% 안에서 초과 ≤ 1% 를 내는 안은 세 모형 모두에서는 없다 — 그래서 기본은 지금 그대로", async () => {
    const candidates: [string, Partial<SimOptions>][] = [
      ["감속 창", WINDOW],
      ["고정 1.1초", { variant: "before", perSecond: 1 / 1.1 }],
      ["동시 2", { variant: "before", maxInFlight: 2 }],
    ];
    for (const [label, candidate] of candidates) {
      let passesAll = true;
      for (const model of MODELS) {
        const before = await run({ model, variant: "before", windows: SATURATED });
        const after = await run({ model, variant: "before", windows: SATURATED, ...candidate });
        if (!(after.ratio <= 0.01 && after.volume >= before.volume * 0.98)) passesAll = false;
      }
      assert.equal(passesAll, false, `${label} 이 세 모형 모두 통과 — 기본으로 올릴 근거다(spec 결정 표 갱신)`);
    }
  });
});
