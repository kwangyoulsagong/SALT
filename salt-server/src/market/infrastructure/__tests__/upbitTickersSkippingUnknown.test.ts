import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { tickersSkippingUnknown, UpbitTickerError } from "../UpbitClient";

/**
 * 거래소는 요청에 모르는 종목이 하나만 섞여도 묶음 전체를 404 로 답한다(12-09 CPOOL — 활성 코인 305 시세가 4시간 멈출 뻔).
 * 404 면 상장 목록에 없는 종목을 빼고 한 번 더 부른다(`SRV-REQ-258`).
 */
const LISTED = ["BTC", "ETH", "XRP"];

const fakeExchange = () => {
  const calls: string[][] = [];
  let listCalls = 0;
  return {
    calls,
    listCalls: () => listCalls,
    fetch: async (symbols: string[]) => {
      calls.push(symbols);
      if (symbols.some((s) => !LISTED.includes(s.toUpperCase()))) throw new UpbitTickerError(true);
      return symbols.map((s) => ({ market: `KRW-${s}` }));
    },
    list: async () => (listCalls++, LISTED),
  };
};

describe("업비트 티커 — 모르는 종목 빼고 다시 (SRV-REQ-258)", () => {
  it("모두 아는 종목이면 한 번 부르고 상장 목록을 받지 않는다", async () => {
    const x = fakeExchange();
    const got = await tickersSkippingUnknown(["BTC", "ETH"], x.fetch, x.list);
    assert.equal(got.length, 2);
    assert.equal(x.calls.length, 1);
    assert.equal(x.listCalls(), 0);
  });

  it("모르는 종목이 섞이면 그것만 빼고 다시 불러 나머지를 돌려준다", async () => {
    const x = fakeExchange();
    const got = await tickersSkippingUnknown(["BTC", "CPOOL", "eth"], x.fetch, x.list);
    assert.deepEqual(got, [{ market: "KRW-BTC" }, { market: "KRW-eth" }]);
    assert.deepEqual(x.calls, [["BTC", "CPOOL", "eth"], ["BTC", "eth"]]);
    assert.equal(x.listCalls(), 1);
  });

  it("전부 모르는 종목이면 빈 목록 — 다시 부르지 않는다", async () => {
    const x = fakeExchange();
    assert.deepEqual(await tickersSkippingUnknown(["GONE", "CPOOL"], x.fetch, x.list), []);
    assert.equal(x.calls.length, 1);
  });

  it("404 인데 모르는 종목이 없으면 원래 오류 그대로", async () => {
    const err = new UpbitTickerError(true);
    await assert.rejects(
      tickersSkippingUnknown(["BTC", "ETH"], async () => { throw err; }, async () => LISTED),
      (e) => e === err
    );
  });

  it("404 가 아닌 실패(429 · 5xx · 응답 없음)는 상장 목록을 받지 않고 그대로", async () => {
    let listCalls = 0;
    const err = new UpbitTickerError(false);
    await assert.rejects(
      tickersSkippingUnknown(["BTC", "CPOOL"], async () => { throw err; }, async () => (listCalls++, LISTED)),
      (e) => e === err
    );
    assert.equal(listCalls, 0);
  });

  it("상장 목록 받기가 실패하면 그 오류로 실패한다(시세를 비워 성공으로 두지 않는다)", async () => {
    await assert.rejects(
      tickersSkippingUnknown(
        ["BTC", "CPOOL"],
        async () => { throw new UpbitTickerError(true); },
        async () => { throw new Error("markets down"); }
      ),
      /markets down/
    );
  });
});
