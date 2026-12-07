import { describe, expect, it } from "vitest";

import { formatMonthDay, formatMonthDayTime, formatYmdMonthDay, formatYmdShort } from "./formatMonthDay";

/** 날짜 한 칸은 "12.10(목)" 한 모양 · 서울 기준(`FE-REQ-046`) — 자정 앞뒤 · 한 자리 달 · 해 넘김을 경계로 둔다 */
describe("날짜 한 칸", () => {
  it.each([
    ["UTC 19:00 = 서울 다음 날 04:00", "2026-12-09T19:00:00.000Z", "12.10(목)", "12.10(목) 04:00"],
    ["서울 자정 직전", "2026-12-31T14:59:00.000Z", "12.31(목)", "12.31(목) 23:59"],
    ["서울 자정 = 해 넘김", "2026-12-31T15:00:00.000Z", "01.01(금)", "01.01(금) 00:00"],
    ["한 자리 달 · 날", "2027-02-01T00:00:00.000Z", "02.01(월)", "02.01(월) 09:00"],
  ])("%s", (_, iso, day, dayTime) => {
    expect(formatMonthDay(iso)).toBe(day);
    expect(formatMonthDayTime(iso)).toBe(dayTime);
  });

  it.each([
    ["2027-03-31", "03.31(수)", "03.31"],
    ["2027-01-06", "01.06(수)", "01.06"],
    ["2026-12-07", "12.07(월)", "12.07"],
  ])("서울 날짜 %s", (ymd, day, short) => {
    expect(formatYmdMonthDay(ymd)).toBe(day);
    expect(formatYmdShort(ymd)).toBe(short);
  });
});
