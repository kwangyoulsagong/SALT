import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { KrMarketCalendarStore, KrStockQuoteFact, KrStockQuotePort, KrStockStore } from "../../domain";
import { KR_FIELD_REFRESH_DEADLINE_MS, krFieldRefreshSlot, PollKrStockQuotes, type ResolveKrStockUniverse } from "../SyncKrStock";

/** 현재가 폴링 — 장 밖에서도 시세가 없는 유니버스 종목은 받는다(F011 슬라이스 3b) */

const calendar: KrMarketCalendarStore = { upsertDays: async () => {}, daysFromDailyCandles: async () => [], days: async () => [] };

const setup = (stored: string[], at: string) => {
  const asked: string[] = [];
  const kis = {
    quote: async (code: string) => {
      asked.push(code);
      return { code } as unknown as KrStockQuoteFact;
    },
  } as unknown as KrStockQuotePort;
  const store = {
    quotes: async (q: { codes?: string[] }) => stored.filter((c) => q.codes?.includes(c)).map((code) => ({ code })),
    realtimeFreshCodes: async () => [],
    upsertQuotes: async () => {},
  } as unknown as KrStockStore;
  const universe = { execute: async () => ["005930", "000660", "499790"] } as unknown as ResolveKrStockUniverse;
  const poll = new PollKrStockQuotes(kis, store, calendar, universe, () => new Date(at));
  return { poll, asked };
};

// 목요일 — 21:00 KST(장 마감 뒤) · 16:30 KST(시간외 단일가) · 10:00 KST(정규장)
const NIGHT = "2026-10-08T12:00:00Z";
const AFTER_HOURS_SINGLE = "2026-10-08T07:30:00Z";
const REGULAR = "2026-10-08T01:00:00Z";

describe("PollKrStockQuotes — 시세 없는 종목 채우기", () => {
  it("장 밖(기동 회차 뒤)엔 시세가 없는 종목만 받는다", async () => {
    const { poll, asked } = setup(["005930", "000660"], NIGHT);
    await poll.execute(); // 기동 회차 — 전부
    asked.length = 0;
    const r = await poll.execute();
    assert.deepEqual(asked, ["499790"]);
    assert.equal(r.skipped, false);
  });

  it("장 밖에 빠진 종목이 없으면 KIS 를 부르지 않는다", async () => {
    const { poll, asked } = setup(["005930", "000660", "499790"], NIGHT);
    await poll.execute();
    asked.length = 0;
    assert.equal((await poll.execute()).skipped, true);
    assert.deepEqual(asked, []);
  });

  it("시간외 단일가 중엔 빠진 종목도 받지 않는다 — 그 현재가는 시간외 값이다", async () => {
    const { poll, asked } = setup([], AFTER_HOURS_SINGLE);
    assert.equal((await poll.execute()).skipped, true);
    assert.deepEqual(asked, []);
  });

  it("정규장엔 전부 받는다", async () => {
    const { poll, asked } = setup(["005930", "000660", "499790"], REGULAR);
    await poll.execute();
    assert.deepEqual(asked.sort(), ["000660", "005930", "499790"]);
  });
});

// SRV-REQ-257 — 실시간 종목의 나머지 칸 채우기를 5분에 나눈다(전: :x0 · :x5 에 몰아 받아 그 회차가 1분을 넘겼다)
// SRV-REQ-265 — 5분 → 10분 · :x0 · :x3 · :x5 비움(KIS 간격 1.2초 뒤 장 마감 전 회차가 1분을 넘김, 2026-12-18)
describe("PollKrStockQuotes — 실시간 종목 칸 채우기 나누기 (SRV-REQ-265)", () => {
  const REALTIME = Array.from({ length: 41 }, (_, i) => String(100000 + i * 37).padStart(6, "0"));
  const POLLED = ["900001", "900002", "900003"];
  const run = async (at: string) => {
    const asked: string[] = [];
    const kis = { quote: async (code: string) => (asked.push(code), { code } as unknown as KrStockQuoteFact) } as unknown as KrStockQuotePort;
    const store = {
      quotes: async () => [],
      realtimeFreshCodes: async () => REALTIME,
      upsertQuotes: async () => {},
    } as unknown as KrStockStore;
    const universe = { execute: async () => [...REALTIME, ...POLLED] } as unknown as ResolveKrStockUniverse;
    await new PollKrStockQuotes(kis, store, calendar, universe, () => new Date(at)).execute();
    return asked;
  };
  const minuteOf = (i: number) => new Date(Date.parse(REGULAR) + i * 60_000).toISOString();

  it("정규장 10분 동안 실시간 종목은 저마다 정확히 한 번 · 폴링 종목은 매분", async () => {
    const counts = new Map<string, number>();
    for (let i = 0; i < 10; i++) for (const code of await run(minuteOf(i))) counts.set(code, (counts.get(code) ?? 0) + 1);
    for (const code of REALTIME) assert.equal(counts.get(code), 1, code);
    for (const code of POLLED) assert.equal(counts.get(code), 10, code);
  });

  it("한 회차에 실시간 종목을 몰아 받지 않는다 — 어느 분도 폴링 종목 + 실시간 절반 미만", async () => {
    for (let i = 0; i < 10; i++) {
      const asked = await run(minuteOf(i));
      assert.ok(asked.length < POLLED.length + REALTIME.length / 4, `${i}분: ${asked.length}`);
    }
  });

  it("한 종목의 칸은 늘 같은 분 — 유니버스가 바뀌어도 간격 10분", () => {
    assert.equal(krFieldRefreshSlot("005930"), krFieldRefreshSlot("005930"));
    for (const code of REALTIME) assert.ok([1, 2, 4, 6, 7, 8, 9].includes(krFieldRefreshSlot(code)));
  });

  it(":x0 · :x3 · :x5 엔 실시간 종목 칸을 받지 않는다 — 5분봉(:x0 · :x5) · 프로그램 매매 묶음(:x3)과 겹치지 않게", async () => {
    for (const i of [0, 3, 5]) assert.deepEqual((await run(minuteOf(i))).sort(), [...POLLED].sort(), `${i}분`);
  });

  it("장전 5분 회차는 실시간 신선 여부와 무관하게 전부 · 그 사이 분엔 0", async () => {
    const all = [...REALTIME, ...POLLED];
    const asked: string[] = [];
    let at = "2026-10-07T23:44:00Z"; // 08:44 KST — 기동 회차를 먼저 쓴다
    const kis = { quote: async (code: string) => (asked.push(code), { code } as unknown as KrStockQuoteFact) } as unknown as KrStockQuotePort;
    const store = {
      quotes: async () => all.map((code) => ({ code })),
      realtimeFreshCodes: async () => REALTIME,
      upsertQuotes: async () => {},
    } as unknown as KrStockStore;
    const universe = { execute: async () => all } as unknown as ResolveKrStockUniverse;
    const poll = new PollKrStockQuotes(kis, store, calendar, universe, () => new Date(at));
    await poll.execute();
    asked.length = 0;
    at = "2026-10-07T23:46:00Z"; // 08:46 — 5분 회차 아님
    await poll.execute();
    assert.equal(asked.length, 0);
    at = "2026-10-07T23:45:00Z"; // 08:45 — 5분 회차
    await poll.execute();
    assert.equal(asked.length, all.length);
  });
});

// FR-5 — 칸 채우기만 마감에 걸린다. 다른 작업이 같은 KIS 줄을 써서 조회가 느려도 회차가 1분을 넘기지 않게
describe("PollKrStockQuotes — 칸 채우기 마감 (SRV-REQ-257 FR-5)", () => {
  const REALTIME = Array.from({ length: 41 }, (_, i) => String(100000 + i * 37).padStart(6, "0"));
  const POLLED = Array.from({ length: 17 }, (_, i) => String(900000 + i).padStart(6, "0"));
  /** 조회 한 번에 `perCallMs` 씩 흐르는 시계 · 같은 인스턴스로 여러 분을 돈다 */
  const setupSlow = (perCallMs: number) => {
    let clock = Date.parse(REGULAR) + 60_000; // 10:01 KST — 칸 1
    const asked: string[] = [];
    const kis = {
      quote: async (code: string) => {
        asked.push(code);
        clock += perCallMs;
        return { code } as unknown as KrStockQuoteFact;
      },
    } as unknown as KrStockQuotePort;
    const store = { quotes: async () => [], realtimeFreshCodes: async () => REALTIME, upsertQuotes: async () => {} } as unknown as KrStockStore;
    const universe = { execute: async () => [...REALTIME, ...POLLED] } as unknown as ResolveKrStockUniverse;
    const poll = new PollKrStockQuotes(kis, store, calendar, universe, () => new Date(clock));
    const nextMinute = () => {
      clock = (Math.floor(clock / 60_000) + 1) * 60_000;
    };
    return { poll, asked, nextMinute };
  };

  it("마감이 지나도 폴링 종목은 다 받는다 — 넘기는 것은 칸 채우기뿐", async () => {
    const { poll, asked } = setupSlow(5_000); // 폴링 17종목만으로 85초 — 마감 넘김
    const r = await poll.execute();
    for (const code of POLLED) assert.ok(asked.includes(code), code);
    assert.equal(asked.filter((c) => REALTIME.includes(c)).length, 0);
    assert.ok(r.skipped === false && r.deferred > 0);
  });

  it("마감 뒤 새 칸 채우기를 시작하지 않는다 · 마감 안이면 이번 분 칸을 다 받는다", async () => {
    const fast = setupSlow(100);
    await fast.poll.execute();
    const slot1 = REALTIME.filter((c) => krFieldRefreshSlot(c) === 1);
    assert.deepEqual(fast.asked.filter((c) => REALTIME.includes(c)).sort(), slot1.sort());

    const slow = setupSlow(2_000); // 17 × 2초 = 34초 뒤 칸 채우기 — 마감까지 몇 개만
    const r = await slow.poll.execute();
    const started = slow.asked.filter((c) => REALTIME.includes(c)).length;
    assert.ok(started > 0 && started < slot1.length, `시작 ${started} / 칸 ${slot1.length}`);
    assert.equal(r.skipped === false && r.deferred, slot1.length - started);
    assert.ok(KR_FIELD_REFRESH_DEADLINE_MS < 60_000);
  });

  it("넘긴 칸은 다음 회차가 제 분 칸보다 먼저 받는다", async () => {
    const { poll, asked, nextMinute } = setupSlow(2_000);
    await poll.execute();
    const deferred = REALTIME.filter((c) => krFieldRefreshSlot(c) === 1 && !asked.includes(c));
    asked.length = 0;
    nextMinute();
    await poll.execute();
    const firstField = asked.filter((c) => REALTIME.includes(c));
    assert.ok(firstField.length > 0);
    assert.deepEqual(firstField, deferred.slice(0, firstField.length));
  });

  it("실측 부하(조회당 1.3초)에선 10분 안에 모든 실시간 종목을 받는다", async () => {
    const { poll, asked, nextMinute } = setupSlow(1_300);
    for (let i = 0; i < 10; i++) {
      await poll.execute();
      nextMinute();
    }
    for (const code of REALTIME) assert.ok(asked.includes(code), code);
  });
});

describe("KIS 한도 초과율 (SRV-REQ-057 FR-3)", () => {
  it("전체 호출 중 초과 비율 — 호출 0 이면 0", async () => {
    const { krRateLimitRatio } = await import("../SyncKrStock");
    assert.equal(krRateLimitRatio({}), 0);
    assert.equal(
      krRateLimitRatio({ A: { calls: 90, rateLimited: 1 }, B: { calls: 10, rateLimited: 0 } }),
      0.01
    );
  });
});
