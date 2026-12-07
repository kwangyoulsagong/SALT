import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  KR_QUOTE_STALE_MS,
  dropUnopenedKrDay,
  findDailyRewrite,
  isKrQuoteWindow,
  krFeedState,
  krLimitState,
  krBackfillWindow,
  krFiveMinuteBucketsOn,
  krMarketSession,
  krRegularHoursOn,
  KR_LOGO_MIN_SHARPNESS,
  krLogoCandidates,
  krLogoSharpness,
  krStatusBadges,
  krStockLogoUrl,
  krTickSize,
  krxNoticeDays,
  KRX_NOTICE_CLOSURES,
  KRX_NOTICE_COVERED_THROUGH,
  normalizeHomepageDomain,
  toLuminanceOverWhite,
} from "../index";

/** KST 시각 → UTC Date */
const kst = (iso: string) => new Date(`${iso}+09:00`);

describe("날마다 다른 장 시간 — 수능일 · 새해 첫 개장일 (2026-11-21)", () => {
  // 2026-11-18 수(평상) · 11-19 목(수능) · 11-20 금
  const nov = new Map([
    ["2026-11-18", true],
    ["2026-11-19", true],
    ["2026-11-20", true],
  ]);
  const session = (iso: string, cal: ReadonlyMap<string, boolean> = nov) => krMarketSession(kst(iso), cal).session;

  it("수능일 경계 표 — 전부 1시간 늦다(장전 09:30 · 정규 10:00 · 동시호가 16:20 · 빈 칸 16:30 · 시간외 16:40 · 단일가 17:00 · 19:00 closed)", () => {
    const cases: Array<[string, string]> = [
      ["2026-11-19T09:29:00", "closed"],
      ["2026-11-19T09:30:00", "pre_open"],
      ["2026-11-19T09:59:00", "pre_open"],
      ["2026-11-19T10:00:00", "regular"],
      ["2026-11-19T16:19:00", "regular"],
      ["2026-11-19T16:20:00", "closing_auction"],
      ["2026-11-19T16:30:00", "closed"],
      ["2026-11-19T16:40:00", "after_hours_close"],
      ["2026-11-19T17:00:00", "after_hours_single"],
      ["2026-11-19T19:00:00", "closed"],
    ];
    for (const [iso, want] of cases) assert.equal(session(iso), want, iso);
  });

  it("평상일은 그대로 — 수능 전날 · 다음 날 09:00 정규 · 15:30 closed", () => {
    assert.equal(session("2026-11-18T09:00:00"), "regular");
    assert.equal(session("2026-11-18T15:30:00"), "closed");
    assert.equal(session("2026-11-20T09:00:00"), "regular");
    assert.equal(session("2026-11-20T15:20:00"), "closing_auction");
  });

  it("마지막 마감 · 다음 개장은 그 날의 장 시간 — 수능 전날 밤 → 다음 개장 10:00 · 수능일 밤 → 마지막 마감 16:30", () => {
    assert.deepEqual(krMarketSession(kst("2026-11-18T21:00:00"), nov).nextOpenAt, kst("2026-11-19T10:00:00"));
    assert.deepEqual(krMarketSession(kst("2026-11-19T21:00:00"), nov).lastCloseAt, kst("2026-11-19T16:30:00"));
    // 수능일 09:30(장전) — 아직 개장 전이라 마지막 마감은 전날 15:30 · 다음 개장은 오늘 10:00
    const morning = krMarketSession(kst("2026-11-19T09:45:00"), nov);
    assert.deepEqual(morning.lastCloseAt, kst("2026-11-18T15:30:00"));
    assert.deepEqual(morning.nextOpenAt, kst("2026-11-19T10:00:00"));
  });

  it("새해 첫 개장일 — 장전이 10:00 까지 · 정규 10:00 부터 · 마감 15:30 그대로(1월 1일은 늘 휴장)", () => {
    const jan26 = new Map([["2026-01-01", false], ["2026-01-02", true], ["2026-01-05", true]]);
    assert.equal(session("2026-01-02T09:30:00", jan26), "pre_open");
    assert.equal(session("2026-01-02T10:00:00", jan26), "regular");
    assert.equal(session("2026-01-02T15:30:00", jan26), "closed");
    assert.equal(session("2026-01-05T09:00:00", jan26), "regular"); // 둘째 개장일은 평상
    // 2027 — 1월 1일(금) 휴장 · 주말 → 1월 4일(월)이 첫 개장일
    const jan27 = new Map([["2027-01-01", false], ["2027-01-04", true]]);
    assert.equal(session("2027-01-04T09:30:00", jan27), "pre_open");
    assert.equal(session("2027-01-04T10:00:00", jan27), "regular");
  });

  it("장 시간 · 5분봉 칸 수 — 평상 09:00~15:30 78 · 새해 첫날 10:00~15:30 66 · 수능일 10:00~16:30 78", () => {
    const cal = new Map([...nov, ["2026-01-01", false], ["2026-01-02", true]]);
    assert.deepEqual(krRegularHoursOn("2026-11-18", cal), { open: 540, close: 930 });
    assert.deepEqual(krRegularHoursOn("2026-11-19", cal), { open: 600, close: 990 });
    assert.deepEqual(krRegularHoursOn("2026-01-02", cal), { open: 600, close: 930 });
    assert.equal(krFiveMinuteBucketsOn("2026-11-18", cal), 78);
    assert.equal(krFiveMinuteBucketsOn("2026-11-19", cal), 78);
    assert.equal(krFiveMinuteBucketsOn("2026-01-02", cal), 66);
  });

  it("큰 백필 시세 창 — 수능일은 17:00 까지 닫힘(장후 시간외가 늦다) · 평상일은 16:00 에 열림", () => {
    const csat = krBackfillWindow(kst("2026-11-19T16:30:00"), nov);
    assert.equal(csat.open, false);
    if (!csat.open) assert.deepEqual(csat.reopensAt, kst("2026-11-19T17:00:00"));
    assert.equal(krBackfillWindow(kst("2026-11-19T17:00:00"), nov).open, true);
    assert.equal(krBackfillWindow(kst("2026-11-18T16:00:00"), nov).open, true);
  });
});

describe("krMarketSession — 장 상태는 KST 시계 + 달력 (F011 FR-26)", () => {
  // 2026-10-07 수 · 10-08 목 · 10-09 금(한글날) · 10-10 토
  const calendar = new Map([
    ["2026-10-07", true],
    ["2026-10-08", true],
    ["2026-10-09", false],
    ["2026-10-12", true],
  ]);

  it("정규장 중에는 마지막 마감 · 다음 개장이 없다", () => {
    const v = krMarketSession(kst("2026-10-07T14:00:00"), calendar);
    assert.equal(v.session, "regular");
    assert.equal(v.lastCloseAt, null);
    assert.equal(v.nextOpenAt, null);
    assert.equal(v.calendarKnown, true);
  });

  it("경계 — 08:30 장전 · 15:20 동시호가 · 15:30~15:40 빈 칸은 closed · 16:00 단일가 · 18:00 closed", () => {
    assert.equal(krMarketSession(kst("2026-10-07T08:30:00"), calendar).session, "pre_open");
    assert.equal(krMarketSession(kst("2026-10-07T15:20:00"), calendar).session, "closing_auction");
    assert.equal(krMarketSession(kst("2026-10-07T15:35:00"), calendar).session, "closed");
    assert.equal(krMarketSession(kst("2026-10-07T15:40:00"), calendar).session, "after_hours_close");
    assert.equal(krMarketSession(kst("2026-10-07T16:00:00"), calendar).session, "after_hours_single");
    assert.equal(krMarketSession(kst("2026-10-07T18:00:00"), calendar).session, "closed");
  });

  it("목요일 밤 — 다음 개장은 휴장 금요일과 주말을 건너 월요일 09:00", () => {
    const v = krMarketSession(kst("2026-10-08T21:00:00"), calendar);
    assert.equal(v.session, "closed");
    assert.deepEqual(v.lastCloseAt, kst("2026-10-08T15:30:00"));
    assert.deepEqual(v.nextOpenAt, kst("2026-10-12T09:00:00"));
  });

  it("장 시작 전 아침 — 마지막 마감은 전 개장일", () => {
    const v = krMarketSession(kst("2026-10-08T07:00:00"), calendar);
    assert.deepEqual(v.lastCloseAt, kst("2026-10-07T15:30:00"));
    assert.deepEqual(v.nextOpenAt, kst("2026-10-08T09:00:00"));
  });

  it("평일 휴장은 holiday, 주말은 closed — 화면이 '휴장' 과 '정규장 아님' 을 구분한다", () => {
    assert.equal(krMarketSession(kst("2026-10-09T11:00:00"), calendar).session, "holiday");
    assert.equal(krMarketSession(kst("2026-10-10T11:00:00"), calendar).session, "closed");
  });

  it("달력에 없는 날은 평일 = 개장으로 추정하고 그 사실을 calendarKnown=false 로 드러낸다", () => {
    const v = krMarketSession(kst("2026-11-04T10:00:00"), new Map());
    assert.equal(v.session, "regular");
    assert.equal(v.calendarKnown, false);
  });
});

describe("krxNoticeDays — KRX 휴장일 공시로 미래 달력 채우기 (F011 FR-14)", () => {
  const asCalendar = (from: string, to: string) => new Map(krxNoticeDays(from, to).map((d) => [d.date, d.isOpen]));

  it("공시 표의 날짜는 전부 평일이고 겹치지 않는다 — 주말을 적으면 '휴장' 으로 잘못 읽힌다", () => {
    const dates = KRX_NOTICE_CLOSURES.map((c) => c.date);
    assert.equal(new Set(dates).size, dates.length);
    for (const d of dates) assert.ok(![0, 6].includes(new Date(`${d}T00:00:00Z`).getUTCDay()), d);
  });

  it("평일만 내고, 표에 있으면 휴장 · 없으면 개장", () => {
    const days = krxNoticeDays("2026-12-21", "2026-12-27");
    assert.deepEqual(
      days.map((d) => [d.date, d.isOpen]),
      [
        ["2026-12-21", true],
        ["2026-12-22", true],
        ["2026-12-23", true],
        ["2026-12-24", true],
        ["2026-12-25", false],
      ]
    );
  });

  it("표 범위 밖은 내지 않는다 — 모르는 날을 개장으로 적지 않는다", () => {
    assert.equal(krxNoticeDays("2027-01-04", "2027-03-31").length, 0);
    assert.equal(krxNoticeDays("2025-12-01", "2025-12-31").length, 0);
    assert.equal(krxNoticeDays("2026-12-28", "2027-12-31").at(-1)?.date, KRX_NOTICE_COVERED_THROUGH);
  });

  it("공시로 채운 달력이면 성탄절은 휴장 · 미리 안다(calendarKnown) · 다음 개장은 월요일", () => {
    const v = krMarketSession(kst("2026-12-25T10:00:00"), asCalendar("2026-12-01", "2027-01-01"));
    assert.equal(v.session, "holiday");
    assert.equal(v.calendarKnown, true);
    assert.deepEqual(v.lastCloseAt, kst("2026-12-24T15:30:00"));
    assert.deepEqual(v.nextOpenAt, kst("2026-12-28T09:00:00"));
    assert.equal(v.holidayName, "성탄절");
  });

  it("휴장 사유는 공시 표에 있는 평일 휴장에만 — 주말 · 장날 · 표에 없는 휴장은 null (FR-41)", () => {
    const cal = asCalendar("2026-12-01", "2027-01-01");
    assert.equal(krMarketSession(kst("2026-12-26T10:00:00"), cal).holidayName, null);
    assert.equal(krMarketSession(kst("2026-12-24T10:00:00"), cal).holidayName, null);
    // 관측이 찾은 임시 휴장(표에 없음) — 이름을 지어내지 않는다
    const temp = krMarketSession(kst("2026-11-04T10:00:00"), new Map([["2026-11-04", false]]));
    assert.equal(temp.session, "holiday");
    assert.equal(temp.holidayName, null);
  });

  it("연말 휴장 · 신정을 건너 다음 개장은 2027-01-04 월요일 10:00(새해 첫 개장일 — 2026-11-21 정정, 옛 기대 09:00)", () => {
    const v = krMarketSession(kst("2026-12-30T16:30:00"), asCalendar("2026-12-01", "2027-01-01"));
    assert.deepEqual(v.nextOpenAt, kst("2027-01-04T10:00:00"));
  });

  it("09:10 관측 전 아침에도 오늘이 달력에 있다 — 예전엔 평일 아침마다 calendarKnown=false 였다", () => {
    const v = krMarketSession(kst("2026-11-04T08:00:00"), asCalendar("2026-11-04", "2026-11-30"));
    assert.equal(v.session, "closed");
    assert.equal(v.calendarKnown, true);
  });
});

describe("krTickSize — 호가 단위(FR-42)", () => {
  it("가격대 경계", () => {
    assert.equal(krTickSize(1_999), 1);
    assert.equal(krTickSize(2_000), 5);
    assert.equal(krTickSize(19_990), 10);
    assert.equal(krTickSize(20_000), 50);
    assert.equal(krTickSize(199_900), 100);
    assert.equal(krTickSize(270_750), 500);
    assert.equal(krTickSize(500_000), 1_000);
  });
});

describe("상태 배지 · 상하한 · 지연 — 서버가 판정한다(FR-43 · 44 · 45)", () => {
  it("종목상태 · 시장경고 코드를 합친다. 55(신용가능)는 배지가 아니다", () => {
    const q = (over: Partial<Parameters<typeof krStatusBadges>[0]>) => ({
      statusCode: "55", warnCode: "00", isHalted: false, viCode: "N",
      cautionFlag: false, managedFlag: false, liquidationFlag: false, shortOverheatFlag: false, ...over,
    });
    assert.deepEqual(krStatusBadges(q({})), []);
    assert.deepEqual(krStatusBadges(q({ statusCode: "58" })), ["halted"]);
    // F016 단계 A(2026-11-06): 상태 코드가 58 이 아닌 정지 플래그는 임시정지로 가른다(앞 판은 둘 다 halted 였다)
    assert.deepEqual(krStatusBadges(q({ statusCode: "51", warnCode: "02", isHalted: true })).sort(), ["administrative", "paused", "warning"]);
  });

  it("상한가 · 하한가 — 값이 없으면 판단하지 않는다", () => {
    assert.equal(krLimitState({ price: 353_500, upperLimit: 353_500, lowerLimit: 190_500 }), "upper");
    assert.equal(krLimitState({ price: 190_500, upperLimit: 353_500, lowerLimit: 190_500 }), "lower");
    assert.equal(krLimitState({ price: 270_750, upperLimit: null, lowerLimit: null }), null);
  });

  it("시세 받는 시간대에만 오래된 값을 stale 로 — 밤에 오후 3시 값은 정상 값이다", () => {
    const calendar = new Map([["2026-10-07", true]]);
    const updated = kst("2026-10-07T15:30:00");
    const old = new Date(kst("2026-10-07T14:00:00").getTime() - KR_QUOTE_STALE_MS - 1);
    assert.equal(krFeedState({ feed: "poll_1m", priceUpdatedAt: updated }, kst("2026-10-07T21:00:00"), krMarketSession(kst("2026-10-07T21:00:00"), calendar)), "poll_1m");
    assert.equal(krFeedState({ feed: "poll_1m", priceUpdatedAt: old }, kst("2026-10-07T14:00:00"), krMarketSession(kst("2026-10-07T14:00:00"), calendar)), "stale");
  });
});

describe("isKrQuoteWindow — 시세 받는 창 08:30~16:00 (시간외 단일가 제외)", () => {
  const calendar = new Map([["2026-10-07", true]]);
  const at = (hhmm: string) => isKrQuoteWindow(krMarketSession(kst(`2026-10-07T${hhmm}:00`), calendar));

  it("장전 · 정규장 · 동시호가 · 장후 시간외 종가는 받고, 16:00 시간외 단일가부터는 받지 않는다", () => {
    assert.deepEqual(["08:20", "08:30", "10:00", "15:25", "15:45", "16:00", "17:59", "18:30"].map(at), [
      false, true, true, true, true, false, false, false,
    ]);
  });
});


describe("krStockLogoUrl — 로고 주소는 서버가 정한다(F011 FR-47)", () => {
  const target = { code: "066570", market: "KOSPI" as const, homepage: "lg.com" };

  it("키가 없으면 로고 없음(화면 이니셜) — FMP 는 쓰지 않는다", () => {
    assert.equal(krStockLogoUrl({ ...target, logoSource: "ticker" }), null);
  });

  it("판정 전 · 티커면 티커 주소, 도메인이면 도메인 주소, none 이면 null", () => {
    assert.equal(
      krStockLogoUrl({ ...target, logoSource: null }, "pk_t"),
      "https://img.logo.dev/ticker/066570.KS?token=pk_t&size=128&format=png&fallback=404",
    );
    assert.equal(
      krStockLogoUrl({ ...target, logoSource: "domain" }, "pk_t"),
      "https://img.logo.dev/lg.com?token=pk_t&size=128&format=png&fallback=404",
    );
    assert.equal(krStockLogoUrl({ ...target, logoSource: "none" }, "pk_t"), null);
  });

  it("KOSDAQ 은 .KQ, 홈페이지가 없으면 후보는 티커 하나", () => {
    const candidates = krLogoCandidates({ code: "247540", market: "KOSDAQ", homepage: null }, "pk_t");
    assert.deepEqual(candidates.map((c) => c.source), ["ticker"]);
    assert.match(candidates[0]!.url, /\/ticker\/247540\.KQ\?/);
  });
});

describe("normalizeHomepageDomain — DART hm_url → 도메인", () => {
  it("www · 스킴 · 경로를 떼고 소문자", () => {
    assert.equal(normalizeHomepageDomain("www.lg.com"), "lg.com");
    assert.equal(normalizeHomepageDomain("http://www.LGCorp.com/"), "lgcorp.com");
    assert.equal(normalizeHomepageDomain("https://www2.samsung.com/sec"), "samsung.com");
  });

  it("주소가 아니면 null", () => {
    assert.equal(normalizeHomepageDomain(""), null);
    assert.equal(normalizeHomepageDomain(null), null);
    assert.equal(normalizeHomepageDomain("없음"), null);
  });
});

describe("krLogoSharpness — 경계가 한 픽셀 안에서 바뀌는가", () => {
  const W = 32;
  /** 가운데 세로 경계 — 폭 `blur` 픽셀에 걸쳐 0 → 255 */
  const edge = (blur: number) => {
    const lum = new Uint8Array(W * W);
    for (let y = 0; y < W; y++) {
      for (let x = 0; x < W; x++) {
        const t = blur <= 1 ? (x >= W / 2 ? 1 : 0) : Math.min(1, Math.max(0, (x - (W / 2 - blur / 2)) / blur));
        lum[y * W + x] = Math.round(255 * t);
      }
    }
    return lum;
  };

  it("또렷한 경계는 기준을 넘고 여러 픽셀에 번진 경계는 못 넘는다", () => {
    assert.ok(krLogoSharpness(edge(1), W, W)! >= KR_LOGO_MIN_SHARPNESS);
    assert.ok(krLogoSharpness(edge(4), W, W)! < KR_LOGO_MIN_SHARPNESS);
  });

  it("경계가 없으면(단색) 판정 근거 없음", () => {
    assert.equal(krLogoSharpness(new Uint8Array(W * W).fill(200), W, W), null);
  });

  it("투명 로고는 흰 바탕에 합성해 잰다", () => {
    const rgba = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 255]);
    assert.deepEqual([...toLuminanceOverWhite(rgba)], [255, 0]);
  });
});

describe("findDailyRewrite — 수정주가 재작성 판정(FR-42)", () => {
  const day = (d: string) => new Date(`${d}T15:00:00Z`);
  const candle = (d: string, close: number) => ({ open: close, high: close, low: close, close, volume: 1, timestamp: day(d) });
  const stored = [
    { timestamp: day("2026-10-05"), close: 296 },
    { timestamp: day("2026-10-06"), close: 296 },
    { timestamp: day("2026-10-07"), close: 300 },
  ];

  it("겹치는 확정 봉의 종가가 다르면 재작성 — 어긋난 첫 날을 준다(1:5 병합)", () => {
    const fresh = [candle("2026-10-05", 1480), candle("2026-10-06", 1480), candle("2026-10-07", 1500)];
    assert.deepEqual(findDailyRewrite(stored, fresh, day("2026-10-07")), { timestamp: day("2026-10-05"), stored: 296, fresh: 1480 });
  });

  it("저장된 마지막 날만 다르면 재작성이 아니다 — 장중 미확정 봉을 확정 값이 덮는 것", () => {
    const fresh = [candle("2026-10-05", 296), candle("2026-10-06", 296), candle("2026-10-07", 310)];
    assert.equal(findDailyRewrite(stored, fresh, day("2026-10-07")), null);
  });

  it("반올림 1원 차이 · 겹치지 않는 날은 무시한다", () => {
    const fresh = [candle("2026-10-05", 297), candle("2026-10-08", 999)];
    assert.equal(findDailyRewrite(stored, fresh, day("2026-10-07")), null);
  });

  it("비싼 종목은 0.1% 를 넘어야 재작성 — 원 단위 오차와 배당 수준 조정을 가른다", () => {
    const rich = [{ timestamp: day("2026-10-05"), close: 100_000 }];
    assert.equal(findDailyRewrite(rich, [candle("2026-10-05", 100_090)], day("2026-10-07")), null);
    assert.notEqual(findDailyRewrite(rich, [candle("2026-10-05", 98_000)], day("2026-10-07")), null);
  });
});

/** 장 전 오늘 일봉(`SRV-REQ-253`) — KIS 가 장 전에 주는 오늘 날짜 행(전일 종가 · 거래량 0)은 봉이 아니다 */
describe("dropUnopenedKrDay", () => {
  const day = (date: string, close = 100, volume = 1) => ({ open: close, high: close, low: close, close, volume, timestamp: new Date(Date.parse(`${date}T00:00:00Z`) - 9 * 3_600_000) });
  const rows = [day("2026-12-04", 96300, 177024), day("2026-12-07", 96300, 0)];
  const kst = (hhmm: string) => new Date(`2026-12-07T${hhmm}:00+09:00`);

  it("정규장 전(05:39 · 08:28 · 08:59)엔 그날 행을 뺀다 — 지난 날 행은 그대로", () => {
    for (const at of ["05:39", "08:28", "08:59"]) assert.deepEqual(dropUnopenedKrDay(rows, kst(at)).map((c) => c.timestamp), [rows[0].timestamp], at);
  });

  it("09:00 부터는 그날 봉(미확정)도 그대로 — 확정 회차가 덮는다", () => {
    for (const at of ["09:00", "14:30", "15:45"]) assert.equal(dropUnopenedKrDay(rows, kst(at)).length, 2, at);
  });

  it("자정 직후(00:30 KST — UTC 로는 전날)도 KST 날짜로 판정한다", () => {
    assert.deepEqual(dropUnopenedKrDay(rows, kst("00:30")).map((c) => c.timestamp), [rows[0].timestamp]);
  });

  it("그날 행이 없으면 받은 그대로", () => {
    assert.equal(dropUnopenedKrDay([rows[0]], kst("06:00")).length, 1);
  });
});
