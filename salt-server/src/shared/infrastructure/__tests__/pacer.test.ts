import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createRatePacer } from "../pacer";

/**
 * 출발 간격 제한 테스트.
 *
 * **시계를 주입한다** — 진짜로 1초씩 기다리면 아무도 안 돌린다. `sleep` 은 시계를
 * 그만큼 앞으로 민다.
 */
const fakeClock = () => {
  let t = 0;
  return {
    now: () => t,
    sleep: async (ms: number) => {
      t += ms;
    },
    get t() {
      return t;
    },
  };
};

describe("createRatePacer", () => {
  it("첫 호출은 기다리지 않는다", async () => {
    const clock = fakeClock();
    const pacer = createRatePacer({ perSecond: 4, now: clock.now, sleep: clock.sleep });

    const startedAt = await pacer.run(async () => clock.t);

    assert.equal(startedAt, 0);
  });

  it("동시에 던져도 1000 / perSecond 간격으로 출발한다", async () => {
    const clock = fakeClock();
    const pacer = createRatePacer({ perSecond: 4, now: clock.now, sleep: clock.sleep });

    const startedAt: number[] = [];
    await Promise.all(
      [1, 2, 3, 4, 5].map(() => pacer.run(async () => startedAt.push(clock.t)))
    );

    // 한꺼번에 내보내지 않는다 — 몰려서 출발하면 도착도 몰린다
    assert.deepEqual(startedAt, [0, 250, 500, 750, 1000]);
  });

  it("간격보다 늦게 온 호출은 기다리지 않는다", async () => {
    const clock = fakeClock();
    const pacer = createRatePacer({ perSecond: 4, now: clock.now, sleep: clock.sleep });

    await pacer.run(async () => undefined);
    await clock.sleep(1_000);
    const startedAt = await pacer.run(async () => clock.t);

    assert.equal(startedAt, 1_000);
  });

  it("요청 순서대로 출발한다", async () => {
    const clock = fakeClock();
    const pacer = createRatePacer({ perSecond: 1, now: clock.now, sleep: clock.sleep });

    const order: string[] = [];
    await Promise.all(
      ["a", "b", "c"].map((id) => pacer.run(async () => order.push(id)))
    );

    assert.deepEqual(order, ["a", "b", "c"]);
  });

  it("앞 호출이 실패해도 뒤 호출은 출발한다", async () => {
    const clock = fakeClock();
    const pacer = createRatePacer({ perSecond: 1, now: clock.now, sleep: clock.sleep });

    const failed = pacer.run(async () => {
      throw new Error("거래소 오류");
    });
    const next = pacer.run(async () => "ok");

    await assert.rejects(failed, /거래소 오류/);
    assert.equal(await next, "ok");
  });
});

describe("createRatePacer — 우선순위(F011 FR-91)", () => {
  it("자리가 날 때 기다리는 것 중 작은 우선순위가 먼저 나간다 · 같은 우선순위는 요청 순서", async () => {
    const clock = fakeClock();
    const pacer = createRatePacer({ perSecond: 1, now: clock.now, sleep: clock.sleep });

    const order: string[] = [];
    await Promise.all([
      pacer.run(async () => order.push("candle-1"), 2),
      pacer.run(async () => order.push("candle-2"), 2),
      pacer.run(async () => order.push("extra"), 3),
      pacer.run(async () => order.push("poll-1"), 1),
      pacer.run(async () => order.push("poll-2"), 1),
    ]);

    // 첫 호출은 줄이 비어 바로 나간다 — 그 뒤부터 우선순위
    assert.deepEqual(order, ["candle-1", "poll-1", "poll-2", "candle-2", "extra"]);
  });

  it("간격을 기다리는 동안 들어온 급한 호출이 앞선다", async () => {
    let t = 0;
    let onSleep: (() => void) | null = null;
    const pacer = createRatePacer({
      perSecond: 1,
      now: () => t,
      sleep: async (ms: number) => {
        onSleep?.();
        onSleep = null;
        t += ms;
      },
    });

    const order: string[] = [];
    const first = pacer.run(async () => order.push("a"), 2);
    // 두 번째 출발을 기다리는 사이 보유 종목 시세가 들어온다
    onSleep = () => void pacer.run(async () => order.push("urgent"), 0);
    const second = pacer.run(async () => order.push("b"), 2);
    await Promise.all([first, second]);
    await new Promise((resolve) => setImmediate(resolve));

    assert.deepEqual(order, ["a", "urgent", "b"]);
  });
});

describe("createRatePacer — 쉬기 (SRV-REQ-057 FR-3)", () => {
  it("쉬는 동안 아무것도 안 나가고, 끝나면 몰리지 않고 간격대로 나간다", async () => {
    const clock = fakeClock();
    const pacer = createRatePacer({ perSecond: 2, now: clock.now, sleep: clock.sleep });
    pacer.pauseUntil(5_000);

    const startedAt = await Promise.all(Array.from({ length: 4 }, () => pacer.run(async () => clock.t)));

    // 예전(호출 안에서 쉬기)이면 넷이 5000 에 한꺼번에 나갔다
    assert.deepEqual(startedAt, [5_000, 5_500, 6_000, 6_500]);
  });

  it("쉬기를 짧게 덮어쓰지 않는다 — 더 늦은 쪽", async () => {
    const clock = fakeClock();
    const pacer = createRatePacer({ perSecond: 10, now: clock.now, sleep: clock.sleep });
    pacer.pauseUntil(3_000);
    pacer.pauseUntil(1_000);
    assert.equal(await pacer.run(async () => clock.t), 3_000);
  });
});

describe("createRatePacer — 동시 대기 상한 (SRV-REQ-057 FR-3)", () => {
  it("상한 1 이면 앞 호출이 끝나야 다음이 나간다 — 실패도 자리를 돌려준다", async () => {
    const clock = fakeClock();
    const pacer = createRatePacer({ perSecond: 100, now: clock.now, sleep: clock.sleep, maxInFlight: 1 });
    let live = 0;
    let peak = 0;
    const op = (fail: boolean) => async () => {
      live++;
      peak = Math.max(peak, live);
      await new Promise((r) => setImmediate(r));
      live--;
      if (fail) throw new Error("x");
      return 1;
    };
    const results = await Promise.allSettled([pacer.run(op(false)), pacer.run(op(true)), pacer.run(op(false))]);
    assert.equal(peak, 1);
    assert.deepEqual(results.map((r) => r.status), ["fulfilled", "rejected", "fulfilled"]);
  });
});

describe("createRatePacer — 굶는 요청 0 (SRV-REQ-057 FR-9)", () => {
  /**
   * 우선순위 3 일꾼 6개가 끝없이 줄을 채운다(5분봉 1년 백필 — 2026-11-17 실측 18:40~18:50 분봉 1,003회 · 일봉 3회).
   * 그 사이 낮은 우선순위 한 건을 세우고 언제 나가는지 잰다. 간격 100ms · 한 단계 1초.
   */
  const saturate = async (lowPriority: number, enqueueAfterMs = 500) => {
    let t = 0;
    let running = true;
    // 가짜 시계 — 한 번씩 매크로태스크를 양보한다(안 하면 일꾼 · 페이서가 마이크로태스크로만 돌아 시험이 멈춘다).
    // 가짜 20초가 지나면 일꾼을 멈춘다 — 예전(순수 우선순위) 페이서면 그때서야 낮은 한 건이 나가 시험이 **실패**한다
    const sleep = async (ms: number) => {
      await new Promise((r) => setImmediate(r));
      t += ms;
      if (t > 20_000) running = false;
    };
    const pacer = createRatePacer({ perSecond: 10, agingMs: 1_000, now: () => t, sleep });
    let highStarts = 0;
    const workers = Array.from({ length: 6 }, async () => {
      while (running) await pacer.run(async () => highStarts++, 3);
    });
    // 일꾼들이 줄을 채운 뒤 낮은 한 건이 선다
    while (t < enqueueAfterMs) await new Promise((r) => setImmediate(r));
    const queuedAt = t;
    const startedAt = await pacer.run(async () => t, lowPriority);
    running = false;
    await Promise.all(workers);
    return { waited: startedAt - queuedAt, highStarts };
  };

  for (const { low, gap } of [
    { low: 4, gap: 1 },
    { low: 5, gap: 2 },
    { low: 6, gap: 3 },
  ]) {
    it(`우선순위 3 이 줄을 끝없이 채워도 ${low} 는 약 ${gap}초 뒤 나간다 — 그 전엔 앞지르지 않는다`, async () => {
      const { waited, highStarts } = await saturate(low);
      // 순수 우선순위였으면 영원히 못 나갔다(예전 페이서 — 이 시험이 멈춘다)
      assert.ok(waited <= gap * 1_000 + 700, `너무 오래 기다림 ${waited}ms`);
      // 우선순위는 여전히 뜻이 있다 — 한 단계 값만큼은 높은 쪽이 먼저
      assert.ok(waited >= gap * 1_000 - 100, `너무 일찍 나감 ${waited}ms`);
      assert.ok(highStarts > 0);
    });
  }

  it("같은 순간에 선 요청은 예전처럼 우선순위 순 · 다 0 이면 요청 순서(Upbit)", async () => {
    const clock = fakeClock();
    const pacer = createRatePacer({ perSecond: 1, now: clock.now, sleep: clock.sleep });
    const order: string[] = [];
    await Promise.all([
      pacer.run(async () => order.push("first"), 0),
      pacer.run(async () => order.push("backfill"), 5),
      pacer.run(async () => order.push("poll"), 2),
      pacer.run(async () => order.push("realtime"), 0),
    ]);
    assert.deepEqual(order, ["first", "realtime", "poll", "backfill"]);
  });

  it("agingMs 는 양의 유한수만 — 0 · 무한이면 순수 우선순위로 돌아가 다시 굶긴다", () => {
    for (const agingMs of [0, -1, Number.POSITIVE_INFINITY, Number.NaN]) {
      assert.throws(() => createRatePacer({ perSecond: 1, agingMs }), /agingMs/);
    }
  });
});

describe("createRatePacer — 초과 신호 · 적응 간격 (SRV-REQ-071)", () => {
  /** 차례로 한 건씩 출발시키고 출발 시각을 모은다 */
  const starts = async (pacer: ReturnType<typeof createRatePacer>, n: number, clock: ReturnType<typeof fakeClock>) => {
    const out: number[] = [];
    for (let i = 0; i < n; i++) out.push(await pacer.run(async () => clock.t));
    return out;
  };

  it("고정 간격(adaptive 없음)은 신호를 받아도 간격이 그대로 — 지금 Upbit · KIS 기본과 같다", async () => {
    const clock = fakeClock();
    const pacer = createRatePacer({ perSecond: 1, now: clock.now, sleep: clock.sleep });
    await pacer.run(async () => undefined);
    assert.equal(pacer.slowDown(0), true);
    assert.equal(pacer.intervalMs(), 1_000);
    assert.deepEqual(await starts(pacer, 2, clock), [1_000, 2_000]);
  });

  it("신호는 마지막 감속 뒤에 나간 호출의 것만 새 신호다 — 그 전에 나간 호출(같이 떠 있던 것)의 초과는 같은 신호", async () => {
    const clock = fakeClock();
    const pacer = createRatePacer({ perSecond: 1, now: clock.now, sleep: clock.sleep, adaptive: { maxIntervalMs: 2_000, increaseFactor: 2, recoverMsPerStart: 100 } });
    await clock.sleep(5_000);
    assert.equal(pacer.slowDown(4_000), true);
    assert.equal(pacer.intervalMs(), 2_000);
    // 4,500 에 나간 호출의 초과가 늦게 도착 — 감속(5,000) 전 출발이라 다시 넓히지 않는다
    assert.equal(pacer.slowDown(4_500), false);
    // 감속과 같은 밀리초(5,000)에 나간 호출도 감속 전부터 떠 있던 것 — 같은 신호
    assert.equal(pacer.slowDown(5_000), false);
    // 감속 뒤에 나간 호출의 초과는 새 신호 — 상한(2,000)에서 멈춘다
    assert.equal(pacer.slowDown(5_001), true);
    assert.equal(pacer.intervalMs(), 2_000);
  });

  it("감속 뒤 첫 출발은 감속 시각보다 늦다 — 그래서 같은 시각 출발은 늘 감속 전 것이다", async () => {
    const clock = fakeClock();
    // 초당 1,000건(간격 1ms) · 쉬기 없음 — 가장 촘촘한 경우
    const pacer = createRatePacer({ perSecond: 1_000, now: clock.now, sleep: clock.sleep });
    await clock.sleep(10);
    assert.equal(pacer.slowDown(10), true);
    const [first] = await starts(pacer, 1, clock);
    assert.ok(first > 10, `감속(10) 뒤 첫 출발 ${first}`);
    assert.equal(pacer.slowDown(first), true);
  });

  it("넓힌 간격은 출발마다 줄어 기본 간격으로 돌아오고, 기본보다 빨라지지 않는다", async () => {
    const clock = fakeClock();
    const pacer = createRatePacer({ perSecond: 1, now: clock.now, sleep: clock.sleep, adaptive: { maxIntervalMs: 2_000, increaseFactor: 2, recoverMsPerStart: 400 } });
    await pacer.run(async () => undefined); // 0 에 출발
    pacer.slowDown(0);
    // 다음 출발은 마지막 출발(0) + 2,000. 출발마다 그 간격을 쓰고 400 씩 줄인다: 2,000 · 1,600 · 1,200 · 1,000(바닥)
    assert.deepEqual(await starts(pacer, 5, clock), [2_000, 4_000, 5_600, 6_800, 7_800]);
    assert.equal(pacer.intervalMs(), 1_000);
  });

  it("손잡이 경계 — 배수 1 이하 · 회복 0 이하 · 무한 상한은 거절(영영 안 돌아오거나 안 넓혀진다)", () => {
    for (const adaptive of [
      { maxIntervalMs: 2_000, increaseFactor: 1 },
      { maxIntervalMs: 2_000, recoverMsPerStart: 0 },
      { maxIntervalMs: Number.POSITIVE_INFINITY },
    ]) {
      assert.throws(() => createRatePacer({ perSecond: 1, adaptive }), /adaptive/);
    }
  });

  it("적응 간격이어도 우선순위 · 나이 들이기 순서는 그대로", async () => {
    const clock = fakeClock();
    const pacer = createRatePacer({ perSecond: 1, agingMs: 1_000, now: clock.now, sleep: clock.sleep, adaptive: { maxIntervalMs: 2_000, increaseFactor: 2 } });
    await pacer.run(async () => undefined);
    pacer.slowDown(0);
    const order: string[] = [];
    await Promise.all([pacer.run(async () => order.push("backfill"), 5), pacer.run(async () => order.push("poll"), 0)]);
    assert.deepEqual(order, ["poll", "backfill"]);
  });
});
