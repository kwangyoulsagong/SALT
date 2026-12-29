import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  PollKrStockQuotes,
  SyncKrSlotlessMinuteBars,
  type ResolveKrStockUniverse,
} from "../../market/application/SyncKrStock";
import type { KrMarketCalendarStore, KrStockQuotePort, KrStockStore } from "../../market/domain";
import { KIS_PRIORITY } from "../../market/infrastructure/KisClient";
import { createRatePacer } from "../../shared/infrastructure/pacer";
import { krMinuteJobs, type KrMinuteJobDeps } from "../krMinuteJobs";

const deps = (order: string[], over: Partial<KrMinuteJobDeps> = {}): KrMinuteJobDeps => {
  const step = (name: string) => ({ execute: async () => void order.push(name) });
  return {
    pollQuotes: step("현재가"),
    revalueHoldings: step("평가"),
    pollIndices: step("지수"),
    inferMarketActions: step("추정"),
    pollViEvents: step("VI"),
    ...over,
  };
};
const job = (d: KrMinuteJobDeps, name: string) => krMinuteJobs(d).find((j) => j.name === name)!;
const fails = { execute: async () => Promise.reject(new Error("막힘")) };

describe("매분 국내 시세 작업 (SRV-REQ-265)", () => {
  it("현재가 회차는 현재가 · 평가만 — 지수 · VI 를 부르지 않는다", async () => {
    const order: string[] = [];
    await job(deps(order), "kr-quote-poll").run();
    assert.deepEqual(order, ["현재가", "평가"]);
  });

  it("시간외는 켰을 때만 현재가 회차 끝에", async () => {
    const order: string[] = [];
    await job(deps(order, { pollAfterHours: { execute: async () => void order.push("시간외") } }), "kr-quote-poll").run();
    assert.deepEqual(order, ["현재가", "평가", "시간외"]);
  });

  it("지수 → 추정 → VI 순서 — 추정이 방금 쌓은 분 기록을 본다", async () => {
    const order: string[] = [];
    await job(deps(order), "kr-market-status").run();
    assert.deepEqual(order, ["지수", "추정", "VI"]);
  });

  it("추정이 실패해도 VI 는 받고, 지수가 실패하면 회차가 실패로 남는다", async () => {
    const order: string[] = [];
    await job(deps(order, { inferMarketActions: fails }), "kr-market-status").run();
    assert.deepEqual(order, ["지수", "VI"]);
    await assert.rejects(job(deps([], { pollIndices: fails }), "kr-market-status").run(), /막힘/);
  });
});

/** 가상 시계 — 진짜 페이서 · 진짜 유스케이스를 기다림 없이 돌린다 */
const virtualClock = (start: number) => {
  let now = start;
  const queue: Array<{ at: number; fire: () => void }> = [];
  return {
    now: () => now,
    sleep: (ms: number) => new Promise<void>((fire) => void queue.push({ at: now + ms, fire })),
    runUntil: async (done: () => boolean) => {
      while (!done()) {
        await new Promise((r) => setImmediate(r));
        if (done()) return;
        queue.sort((a, b) => a.at - b.at);
        const next = queue.shift();
        assert.ok(next, "줄이 멈췄다");
        now = Math.max(now, next.at);
        next.fire();
      }
    },
  };
};

describe("5분봉과 겹친 분의 현재가 회차 — 진짜 페이서 (SRV-REQ-265)", () => {
  /** 운영 설정(0.83건/s · 동시 2) · 유니버스 54 중 슬롯 밖 12. 조회 한 건 응답 `latencyMs` */
  const play = async (iso: string, latencyMs: number) => {
    const start = Date.parse(iso);
    const clock = virtualClock(start);
    const pacer = createRatePacer({ perSecond: 0.83, maxInFlight: 2, now: clock.now, sleep: clock.sleep });
    const call = (priority: number) => pacer.run(() => clock.sleep(latencyMs), priority);
    const codes = Array.from({ length: 54 }, (_, i) => String(i).padStart(6, "0"));
    const now = () => new Date(clock.now());
    const universe = { execute: async () => codes } as unknown as ResolveKrStockUniverse;
    const calendar = { days: async () => [{ date: "2026-12-28", isOpen: true }] } as unknown as KrMarketCalendarStore;
    let received = 0;
    const kis = {
      quote: async (code: string) => {
        await call(KIS_PRIORITY.poll);
        return { code };
      },
      dayMinuteCandles: async (_c: string, _d: string, _t: string, opts?: { afterStatus?: boolean }) => {
        await call(opts?.afterStatus ? KIS_PRIORITY.backfill : KIS_PRIORITY.candles);
        return [];
      },
    } as unknown as KrStockQuotePort;
    const store = {
      quotes: async () => codes.map((code) => ({ code, priceUpdatedAt: new Date(start - 60_000) })),
      realtimeFreshCodes: async () => codes.slice(12),
      upsertQuotes: async (facts: unknown[]) => void (received = facts.length),
      upsertMinuteCandles: async () => {},
    } as unknown as KrStockStore;
    const none = { execute: async () => {} };
    const jobs = krMinuteJobs({
      pollQuotes: new PollKrStockQuotes(kis, store, calendar, universe, now),
      revalueHoldings: none,
      pollIndices: { execute: async () => (await call(KIS_PRIORITY.supplement), await call(KIS_PRIORITY.supplement)) },
      inferMarketActions: none,
      pollViEvents: { execute: () => call(KIS_PRIORITY.supplement) },
    });
    const bars = new SyncKrSlotlessMinuteBars(kis, store, calendar, universe, () => codes.slice(12), now);
    const ends: Record<string, number> = {};
    const track = (name: string, run: Promise<unknown>) =>
      void run.then(() => (ends[name] = Math.round((clock.now() - start) / 1_000)));
    track("5분봉", bars.execute());
    for (const j of jobs) track(j.name, j.run());
    await clock.runUntil(() => Object.keys(ends).length === 3);
    return { ends, received };
  };

  it("마감 동시호가 15:20 — 평소 오후 속도(2.6초)에서 현재가가 1분 안에 끝나고 절반을 다 받는다", async () => {
    const { ends, received } = await play("2026-12-28T06:20:00Z", 2_600);
    assert.equal(received, 27);
    assert.ok(ends["kr-quote-poll"] < 55, `현재가 ${ends["kr-quote-poll"]}초`);
  });

  it("지수 · VI 는 5분봉 묶음을 기다리지 않고, 5분봉도 다음 회차(10분) 전에 끝난다", async () => {
    for (const iso of ["2026-12-28T05:20:00Z", "2026-12-28T06:20:00Z"]) {
      const { ends } = await play(iso, 2_600);
      assert.ok(ends["kr-market-status"] < 60, `${iso} 지수 ${ends["kr-market-status"]}초`);
      assert.ok(ends["kr-market-status"] < ends["5분봉"], `${iso} ${JSON.stringify(ends)}`);
      assert.ok(ends["5분봉"] < 180, `${iso} 5분봉 ${ends["5분봉"]}초`);
    }
  });
});
