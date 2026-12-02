import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { selectCryptoJudgmentUniverse, utcDayKey } from "../policy/cryptoJudgmentUniverse";

/**
 * 불변식(SRV-REQ-068): 코인 판단 대상 = 거래대금 순서대로, 일봉 ≥ 문턱인 종목 앞에서 N — 사람의 관심 · 보유와 무관하게 늘 있다.
 * 관심 · 보유만 보던 때 둘 다 비자 판단 원장 코인 행이 2026-11-20 뒤로 0 이었다
 */
describe("코인 판단 유니버스 선택", () => {
  const bars = new Map<string, number>([
    ["EUL", 130],
    ["SANC", 20],
    ["BTC", 536],
    ["NIL", 59],
    ["ETH", 536],
    ["POD", 60],
  ]);
  const candidates = ["EUL", "SANC", "BTC", "NIL", "ETH", "POD"];

  it("허용 · 거절 경계 — 일봉 60 은 들고 59 는 빠진다 · 일봉 기록이 없으면 0 으로 센다", () => {
    const picked = selectCryptoJudgmentUniverse([...candidates, "NOBARS"], bars, { topN: 10, minDailyBars: 60 });
    assert.deepEqual(picked, ["EUL", "BTC", "ETH", "POD"]);
  });

  it("거래대금 순서를 지키고 N 개에서 멈춘다", () => {
    assert.deepEqual(selectCryptoJudgmentUniverse(candidates, bars, { topN: 2, minDailyBars: 60 }), ["EUL", "BTC"]);
  });

  it("N = 0 이면 끔 · 후보가 모자라면 있는 만큼", () => {
    assert.deepEqual(selectCryptoJudgmentUniverse(candidates, bars, { topN: 0, minDailyBars: 60 }), []);
    assert.deepEqual(selectCryptoJudgmentUniverse(candidates, bars, { topN: 30, minDailyBars: 1000 }), []);
  });

  it("스테이블코인은 빼고 다음 종목으로 N 을 채운다 · 소문자 설정도 같다", () => {
    const b = new Map([["USDT", 900], ["BTC", 900], ["usds", 900], ["ETH", 900], ["XRP", 900]]);
    const picked = selectCryptoJudgmentUniverse(["USDT", "BTC", "usds", "ETH", "XRP"], b, { topN: 3, minDailyBars: 60, exclude: ["usdt", "USDS"] });
    assert.deepEqual(picked, ["BTC", "ETH", "XRP"]);
    // 빼는 목록이 없으면 그대로(옛 동작)
    assert.deepEqual(selectCryptoJudgmentUniverse(["USDT", "BTC"], b, { topN: 2, minDailyBars: 60 }), ["USDT", "BTC"]);
  });

  it("대문자 · 중복 제거", () => {
    const picked = selectCryptoJudgmentUniverse(["btc", "BTC", "eth"], new Map([["btc", 100], ["eth", 100]]), { topN: 5, minDailyBars: 60 });
    assert.deepEqual(picked, ["BTC", "ETH"]);
  });

  it("날짜 키는 UTC — 원장 as_of_date 와 같은 날(KST 08:59 는 전날, 09:00 은 그날)", () => {
    assert.equal(utcDayKey(new Date("2026-12-02T23:59:00Z")), "2026-12-02");
    assert.equal(utcDayKey(new Date("2026-12-03T00:00:00Z")), "2026-12-03");
  });
});
