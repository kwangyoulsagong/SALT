import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { krMinuteDayNeedsFetch, krMinutesHaveClose, type KrMinuteDayMark } from "../policy/krMinuteRefetch";

/**
 * 국내 5분봉 다시 받기 규칙(`SRV-REQ-073`) — 원천을 마감 뒤 끝까지 받은 날은 새 자료 신호가 없으면 다시 받지 않는다.
 * 2026-12-02 실측: 같은 60 종목·일(오늘 53 + 마감 분 없는 11-30 4 + 거래 정지 04-08 ~ 10 3)을 회차마다 231호출로 다시 받았다.
 */
const TODAY = "2026-12-02";
const CLOSE = 930; // 15:30
const COMPLETE = 70; // 78칸 − 8
const at = (iso: string) => new Date(iso);
const mark = (bars: number, hasClose: boolean, fetchedAt: string): KrMinuteDayMark => ({ bars, hasClose, fetchedAt: at(fetchedAt) });

describe("krMinuteDayNeedsFetch", () => {
  // [이름, 날, DB 봉(없으면 null), 받음 표, 최근 개장일 창 안, 다시 받나]
  const cases: Array<[string, string, { count: number; lastMinute: number } | null, KrMinuteDayMark | undefined, boolean, boolean]> = [
    // 허용(다시 받는다)
    ["표 없는 오늘", TODAY, { count: 77, lastMinute: 925 }, undefined, true, true],
    ["오늘 · 같은 날 받았는데 마감 분 없음(15:40 지연)", TODAY, { count: 76, lastMinute: 920 }, mark(76, false, "2026-12-02T06:40:00Z"), true, true],
    ["표 없는 봉 0 지난 날", "2026-04-08", null, undefined, false, true],
    ["표 없는 봉 모자란 날", "2026-04-07", { count: 60, lastMinute: 925 }, undefined, false, true],
    ["표 없는 최근 날 종가 봉 없음", "2026-11-30", { count: 76, lastMinute: 915 }, undefined, true, true],
    ["표가 있어도 DB 가 표보다 적다(지워짐)", "2026-04-07", { count: 40, lastMinute: 925 }, mark(77, true, "2026-04-08T00:00:00Z"), false, true],
    ["표 0봉인데 DB 도 0 — 그러나 같은 날 받은 오늘", TODAY, null, mark(0, false, "2026-12-02T06:40:00Z"), true, true],
    ["최근 날 · 같은 날 받은 표 · 마감 분 없음", "2026-11-30", { count: 76, lastMinute: 915 }, mark(76, false, "2026-11-30T07:00:00Z"), true, true],
    // 거절(건너뛴다)
    ["오늘 · 마감 분 있는 표", TODAY, { count: 77, lastMinute: 925 }, mark(77, true, "2026-12-02T06:40:00Z"), true, false],
    ["오늘 · 마감 분 있는 표 · 봉은 모자란 비유동 종목", TODAY, { count: 31, lastMinute: 925 }, mark(31, true, "2026-12-02T06:40:00Z"), true, false],
    ["거래 정지 0봉 · 뒤 날에 받음", "2026-04-08", null, mark(0, false, "2026-12-02T07:20:00Z"), false, false],
    ["마감 분 없는 날 · 뒤 날에 받음 · 최근 창 안", "2026-11-30", { count: 76, lastMinute: 915 }, mark(76, false, "2026-12-01T07:20:00Z"), true, false],
    ["DB 가 표보다 많다(실시간 집계 봉)", "2026-11-28", { count: 78, lastMinute: 925 }, mark(77, true, "2026-11-28T07:00:00Z"), true, false],
    ["표 없는 다 찬 지난 날(지난 규칙)", "2026-11-20", { count: 77, lastMinute: 925 }, undefined, false, false],
    ["표 없는 최근 창 밖 종가 봉 없는 날(지난 규칙)", "2026-10-08", { count: 76, lastMinute: 920 }, undefined, false, false],
  ];
  for (const [name, date, c, m, closeRetry, expected] of cases) {
    it(`${expected ? "받는다" : "건너뛴다"} — ${name}`, () => {
      const got = krMinuteDayNeedsFetch({ date, today: TODAY, coverage: c ?? undefined, mark: m, close: CLOSE, complete: COMPLETE, closeRetry });
      assert.equal(got, expected);
    });
  }
});

describe("krMinutesHaveClose", () => {
  const m = (kst: string) => ({ timestamp: new Date(`2026-12-02T${kst}:00+09:00`) });
  it("마감 분(15:30)이 있어야 — 15:29 · 15:25 는 아니다", () => {
    assert.equal(krMinutesHaveClose([m("09:00"), m("15:30")], CLOSE), true);
    assert.equal(krMinutesHaveClose([m("09:00"), m("15:29")], CLOSE), false);
    assert.equal(krMinutesHaveClose([], CLOSE), false);
  });
  it("수능일 마감 16:30", () => {
    assert.equal(krMinutesHaveClose([m("16:30")], 990), true);
    assert.equal(krMinutesHaveClose([m("15:30")], 990), false);
  });
});
