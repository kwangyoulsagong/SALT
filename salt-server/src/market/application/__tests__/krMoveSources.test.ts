import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runWithProgress, type RunProgress } from "../../../shared/lib/runReport";

import {
  isKrNewsPollMinute,
  isKrNewsPromo,
  krNewsBackfillPages,
  krNewsGapAfterPoll,
  krNewsPageCursor,
  type KrNewsTitleGap,
  krNewsKindOf,
  krSectorIndexCodeOf,
  type KrMarketCalendarStore,
  type KrMoveSourcePort,
  type KrMoveSourceStore,
  type KrNewsTitleFact,
  type KrProgramFlowFact,
  type KrStockStore,
} from "../../domain";
import { KrArticleBodyUnavailableError, KrStockNotAvailableError } from "../../domain";
import { GetKrIntradayFlows, GetKrNewsBody, GetKrStockNews } from "../ReadKrStock";
import type { ResolveKrStockUniverse } from "../SyncKrStock";
import {
  BackfillKrIndexDaily,
  BackfillKrNewsTitles,
  FillKrNewsTitleGaps,
  PollKrNewsTitles,
  PollKrProgramFlows,
  PollKrSectorIndices,
  PruneKrMoveSources,
  SupplementFailures,
} from "../SyncKrMoveSources";

/** F016 단계 B — 시황/공시 제목 · 업종 지수 · 장중 프로그램 매매(SRV-REQ-051 FR-1 · 4 · 5) */

const kst = (hm: string, date = "2026-11-06") => new Date(`${date}T${hm}:00+09:00`);
/** 초까지 — 쪽 넘김 자정 경계(SRV-REQ-065) */
const kstAt = (dateTime: string) => new Date(`${dateTime}+09:00`);
const titleAt = (serial: string, dateTime: string): KrNewsTitleFact => ({
  serial, providerCode: "6", providerName: "연합뉴스", publishedAt: kstAt(dateTime), title: "제목", categoryCode: "03", codes: ["005930"],
});
const rateLimited = Object.assign(new Error("KIS 초과"), { msgCode: "EGW00201" });
const calendar = (open: boolean): KrMarketCalendarStore => ({
  upsertDays: async () => {},
  daysFromDailyCandles: async () => [],
  days: async (from, to) => {
    const out = [];
    for (let d = new Date(`${from}T00:00:00Z`); d.toISOString().slice(0, 10) <= to; d = new Date(d.getTime() + 86_400_000)) {
      const date = d.toISOString().slice(0, 10);
      out.push({ date, isOpen: open, isTradingDay: open, isBusinessDay: open, isSettlementDay: open });
    }
    return out;
  },
});
/** 평일 개장 · 주말 휴장 · `holidays` 는 휴장 평일 */
const weekdayCalendar = (holidays: string[] = []): KrMarketCalendarStore => ({
  upsertDays: async () => {},
  daysFromDailyCandles: async () => [],
  days: async (from, to) => {
    const out = [];
    for (let d = new Date(`${from}T00:00:00Z`); d.toISOString().slice(0, 10) <= to; d = new Date(d.getTime() + 86_400_000)) {
      const date = d.toISOString().slice(0, 10);
      const open = d.getUTCDay() >= 1 && d.getUTCDay() <= 5 && !holidays.includes(date);
      out.push({ date, isOpen: open, isTradingDay: open, isBusinessDay: open, isSettlementDay: open });
    }
    return out;
  },
});
const universe = (codes: string[]) => ({ execute: async () => codes }) as unknown as ResolveKrStockUniverse;

describe("원천 판정 — 허용 · 거절 경계", () => {
  it("공시/시황 — 제공처 이름에 '공시'가 있으면 공시(2026-11-05 표본 `코스닥 공시` · `공시`)", () => {
    const table: Array<[string, "news" | "disclosure"]> = [
      ["코스닥 공시", "disclosure"],
      ["공시", "disclosure"],
      ["연합뉴스", "news"],
      ["인포스탁", "news"],
      ["", "news"],
    ];
    for (const [name, kind] of table) assert.equal(krNewsKindOf(name), kind, name);
  });

  it("광고성 — 패턴이 맞을 때만 · 패턴이 없으면 아무것도 거르지 않는다", () => {
    const patterns = [/!!|이 정보 하나로|리딩\s*방/i];
    assert.equal(isKrNewsPromo("시장 역전의 기회, 이 정보 하나로 결정!!", patterns), true);
    assert.equal(isKrNewsPromo("무료 리딩 방 모집", patterns), true);
    assert.equal(isKrNewsPromo("\"AI붕괴 아니다…수급 불안에 낙폭 확대\"", patterns), false);
    assert.equal(isKrNewsPromo("이 정보 하나로 결정!!", []), false);
  });

  it("업종 지수 코드 — 분류 없음(0000) · 시장 대표(x001) · 형식 틀림은 업종 몫 없음", () => {
    const table: Array<[string | null, string | null]> = [
      ["0027", "0027"],
      ["1009", "1009"],
      ["0021", "0021"],
      ["0000", null],
      ["0001", null],
      ["1001", null],
      ["2001", null],
      ["27", null],
      [null, null],
    ];
    for (const [input, out] of table) assert.equal(krSectorIndexCodeOf(input), out, String(input));
  });

  it("중분류가 있으면 중분류 — 대분류 '제조업'(0027)은 반도체가 지배해 제약사 업종 몫이 틀렸다(2026-11-09 동화약품 β −3.5)", () => {
    const table: Array<[string | null, string | null, string | null]> = [
      ["0027", "0013", "0013"], // 삼성전자 · SK하이닉스 — 전기전자
      ["0027", "0009", "0009"], // 동화약품 · 셀트리온 — 의약품
      ["1009", "1028", "1028"], // 코스닥 중분류
      ["0021", null, "0021"], // 중분류 없음 → 대분류(금융)
      ["0027", "0000", "0027"],
      ["0000", "0013", "0013"],
      ["0000", null, null],
      ["0001", "0001", null],
    ];
    for (const [big, mid, out] of table) assert.equal(krSectorIndexCodeOf(big, mid), out, `${big}/${mid}`);
  });

  it("제목 회차 — KST 07~20시 짝수 분 · 그 밖은 정각 · 30분만", () => {
    const table: Array<[string, boolean]> = [
      ["06:59", false],
      ["06:30", true],
      ["07:00", true],
      ["07:01", false],
      ["12:42", true],
      ["19:58", true],
      ["20:00", true],
      ["20:02", false],
      ["23:30", true],
    ];
    for (const [hm, due] of table) assert.equal(isKrNewsPollMinute(kst(hm)), due, hm);
  });

});

const title = (serial: string, hm: string, codes: string[] = ["005930"], t = "제목"): KrNewsTitleFact => ({
  serial, providerCode: "6", providerName: "연합뉴스", publishedAt: kst(hm), title: t, categoryCode: "03", codes,
});

describe("krNewsPageCursor — 쪽 넘김 입력에 000000 을 보내지 않는다(SRV-REQ-065)", () => {
  it("자정만 전날 235959 · 그 밖은 KST 그대로 — 허용 · 거절 경계", () => {
    const table: Array<[string, string, string]> = [
      ["2026-10-28T00:00:00", "2026-10-27", "235959"],
      ["2026-10-28T00:00:01", "2026-10-28", "000001"],
      ["2026-10-27T23:59:59", "2026-10-27", "235959"],
      ["2026-10-28T00:47:05", "2026-10-28", "004705"],
      ["2026-12-01T00:00:00", "2026-11-30", "235959"],
      ["2026-01-01T00:00:00", "2025-12-31", "235959"],
    ];
    for (const [at, date, hhmmss] of table) assert.deepEqual(krNewsPageCursor(kstAt(at)), { date, hhmmss }, at);
  });
});

describe("PollKrNewsTitles — 시장 전체 한 번 · 이미 받은 시각까지만 쪽을 넘긴다", () => {
  const run = async (opts: { pages: Array<KrNewsTitleFact[] | Error>; latest: Date | null; at?: Date; force?: boolean }) => {
    const asked: Array<{ date: string; hhmmss: string } | null> = [];
    const saved: Array<KrNewsTitleFact & { kind: string; promo: boolean }> = [];
    const gaps: Array<{ from: Date; to: Date }> = [];
    const kis = {
      newsTitlesPage: async (before: { date: string; hhmmss: string } | null) => {
        const page = opts.pages[asked.length];
        asked.push(before);
        if (page instanceof Error) throw page;
        return page ?? [];
      },
    } as unknown as KrMoveSourcePort;
    const store = {
      latestNewsPublishedAt: async () => opts.latest,
      saveNewsTitles: async (facts: typeof saved) => {
        saved.push(...facts);
        return facts.length;
      },
      openNewsTitleGap: async (gap: { from: Date; to: Date }) => void gaps.push(gap),
    } as unknown as KrMoveSourceStore;
    const result = await new PollKrNewsTitles(kis, store, [/이 정보 하나로/], () => opts.at ?? kst("11:42")).execute({ force: opts.force });
    return { asked, saved, gaps, result };
  };

  it("첫 쪽이 이미 받은 시각까지 닿으면 한 쪽으로 끝 · 관련 종목 없는 제목은 저장하지 않는다 · 공시/광고성 판정을 붙인다", async () => {
    const { asked, saved } = await run({
      pages: [[title("3", "11:41"), title("2", "11:40", []), { ...title("1", "11:39"), providerName: "코스닥 공시", title: "이 정보 하나로" }]],
      latest: kst("11:39"),
    });
    assert.deepEqual(asked, [null]);
    assert.deepEqual(saved.map((s) => [s.serial, s.kind, s.promo]), [["3", "news", false], ["1", "disclosure", true]]);
  });

  it("빈 구간이 있으면 가장 오래된 행 시각(KST hhmmss)부터 다음 쪽 — 받은 시각에 닿으면 멈춘다", async () => {
    const { asked } = await run({
      pages: [[title("4", "11:41"), title("3", "11:40")], [title("3", "11:40"), title("2", "11:30")], [title("1", "11:20")]],
      latest: kst("11:35"),
    });
    assert.deepEqual(asked, [null, { date: "2026-11-06", hhmmss: "114000" }]);
  });

  it("표가 비었으면(첫 수집) 한 쪽만 — 지난 30일을 거슬러 받지 않는다", async () => {
    const { asked } = await run({ pages: [[title("2", "11:41")], [title("1", "11:00")]], latest: null });
    assert.equal(asked.length, 1);
  });

  it("같은 초에 쪽이 꽉 차 다음 쪽 시작이 같으면 멈춘다(무한 반복 0)", async () => {
    const page = [title("b", "11:40"), title("a", "11:40")];
    const { asked } = await run({ pages: [page, page, page, page, page], latest: kst("11:00") });
    assert.equal(asked.length, 2);
  });

  it("한도 초과면 받은 쪽만 저장하고 접는다", async () => {
    const { saved, asked } = await run({ pages: [[title("2", "11:41"), title("1", "11:30")], rateLimited], latest: kst("11:00") });
    assert.equal(asked.length, 2);
    assert.deepEqual(saved.map((s) => s.serial), ["2", "1"]);
  });

  it("회차가 아니면 부르지 않는다 · 기동 실행(force)은 부른다", async () => {
    assert.equal((await run({ pages: [], latest: null, at: kst("11:41") })).asked.length, 0);
    assert.equal((await run({ pages: [[]], latest: null, at: kst("11:41"), force: true })).asked.length, 1);
  });

  const page = (from: number, n: number) => Array.from({ length: n }, (_, i) => title(`${from - i}`, `11:${String(from - i).padStart(2, "0")}`));

  it("맥 수면 — 쪽 상한(5)까지 받아도 못 닿으면 [마지막 시각, 받은 가장 오래된 시각] 구멍 한 줄", async () => {
    const pages = [page(59, 2), page(57, 2), page(55, 2), page(53, 2), page(51, 2), page(49, 2)];
    const { asked, gaps } = await run({ pages, latest: kst("10:00", "2026-11-06") });
    assert.equal(asked.length, 5);
    assert.deepEqual(gaps, [{ from: kst("10:00"), to: kst("11:50") }]);
  });

  it("닿으면 구멍 0 · 첫 수집 구멍 0 · 첫 쪽부터 실패면 구멍 0(다음 회차가 같은 자리부터)", async () => {
    assert.deepEqual((await run({ pages: [[title("2", "11:41"), title("1", "11:39")]], latest: kst("11:39") })).gaps, []);
    assert.deepEqual((await run({ pages: [[title("2", "11:41")]], latest: null })).gaps, []);
    assert.deepEqual((await run({ pages: [rateLimited], latest: kst("11:00") })).gaps, []);
  });

  it("한도 초과 · 같은 초 막힘으로 접히면 받은 데까지 저장하고 나머지는 구멍", async () => {
    const limited = await run({ pages: [[title("2", "11:41"), title("1", "11:30")], rateLimited], latest: kst("11:00") });
    assert.deepEqual(limited.gaps, [{ from: kst("11:00"), to: kst("11:30") }]);
    const same = [title("b", "11:40"), title("a", "11:40")];
    assert.deepEqual((await run({ pages: [same, same], latest: kst("11:00") })).gaps, [{ from: kst("11:00"), to: kst("11:40") }]);
  });

  it("자정을 넘겨 거슬러 가면 전날 235959 로 묻는다 — 000000 이면 원천이 그날 저녁을 준다(SRV-REQ-065)", async () => {
    const { asked } = await run({
      pages: [[titleAt("2", "2026-11-07T00:04:00"), titleAt("1", "2026-11-07T00:00:00")], [titleAt("0", "2026-11-06T23:50:00")]],
      latest: kstAt("2026-11-06T23:50:00"),
      at: kstAt("2026-11-07T00:05:00"),
      force: true,
    });
    assert.deepEqual(asked[1], { date: "2026-11-06", hhmmss: "235959" });
  });
});

describe("제목 구멍(SRV-REQ-064) — 받은 마지막 시각과 이번에 받은 가장 오래된 시각 사이가 비면 남는다", () => {
  it("구멍 판정 — 허용 · 거절 경계", () => {
    const latest = kst("11:00");
    const table: Array<[string, Date | null, Date | null, boolean, { from: Date; to: Date } | null]> = [
      ["첫 수집(표 비었음)", null, kst("11:30"), false, null],
      ["쪽을 하나도 못 받음", latest, null, false, null],
      ["받은 시각에 닿음", latest, kst("10:59"), true, null],
      ["원천 끝", latest, kst("11:30"), true, null],
      ["가장 오래된 행 = 받은 시각", latest, kst("11:00"), false, null],
      ["못 닿고 멈춤(쪽 상한 · 같은 초 · 실패)", latest, kst("11:30"), false, { from: latest, to: kst("11:30") }],
    ];
    for (const [name, l, o, reached, out] of table) assert.deepEqual(krNewsGapAfterPoll(l, o, reached), out, name);
  });

});

describe("FillKrNewsTitleGaps — 구멍의 to 에서 뒤로 from 까지 · 최근 구멍 먼저 · 위치를 적어 잇는다", () => {
  const fill = async (opts: { pages: Array<KrNewsTitleFact[] | Error>; gaps: KrNewsTitleGap[]; at?: Date }) => {
    const asked: Array<{ before: { date: string; hhmmss: string } | null; backfill?: boolean }> = [];
    const saved: string[] = [];
    const advanced: Array<[string, Date]> = [];
    const closed: string[] = [];
    const kis = {
      newsTitlesPage: async (before: { date: string; hhmmss: string } | null, o?: { backfill?: boolean }) => {
        const p = opts.pages[asked.length];
        asked.push({ before, backfill: o?.backfill });
        if (p instanceof Error) throw p;
        return p ?? [];
      },
    } as unknown as KrMoveSourcePort;
    const store = {
      newsTitleGaps: async () => opts.gaps,
      saveNewsTitles: async (facts: KrNewsTitleFact[]) => {
        saved.push(...facts.map((f) => f.serial));
        return facts.length;
      },
      advanceNewsTitleGap: async (id: string, to: Date) => void advanced.push([id, to]),
      closeNewsTitleGap: async (id: string) => void closed.push(id),
    } as unknown as KrMoveSourceStore;
    // 기본 시각 = 장 밖(토요일) — 한 회차 30쪽
    const result = await new FillKrNewsTitleGaps(kis, store, [], () => opts.at ?? kst("11:00", "2026-11-07")).execute();
    return { asked, saved, advanced, closed, result };
  };
  const gap = (id: string, from: string, to: string): KrNewsTitleGap => ({ id, from: kst(from), to: kst(to) });

  it("구멍이 없으면 부르지 않는다 · pending 아님(1년 백필이 돈다)", async () => {
    const r = await fill({ pages: [], gaps: [] });
    assert.equal(r.asked.length, 0);
    assert.equal(r.result.pending, false);
  });

  it("to(KST)부터 뒤로 · KIS 한도 맨 뒤 · 관련 종목 있는 것만 · from 에 닿으면 닫는다", async () => {
    const r = await fill({
      pages: [[title("3", "11:50"), title("2", "11:40", [])], [title("1", "11:20"), title("0", "10:59")]],
      gaps: [gap("g", "11:00", "11:55")],
    });
    assert.deepEqual(r.asked.map((a) => a.before), [
      { date: "2026-11-06", hhmmss: "115500" },
      { date: "2026-11-06", hhmmss: "114000" },
    ]);
    assert.ok(r.asked.every((a) => a.backfill === true));
    assert.deepEqual(r.saved, ["3", "1", "0"]);
    assert.deepEqual(r.closed, ["g"]);
    assert.equal(r.result.pending, false);
  });

  it("장 시간 2쪽에서 멈추면 위치를 앞당겨 적고 pending — 다음 회차가 거기서 잇는다", async () => {
    const r = await fill({
      pages: [[title("3", "11:50")], [title("2", "11:40")], [title("1", "11:30")]],
      gaps: [gap("g", "11:00", "11:55")],
      at: kst("11:00", "2026-11-12"),
    });
    assert.equal(r.asked.length, 2);
    assert.deepEqual(r.advanced, [["g", kst("11:40")]]);
    assert.deepEqual(r.closed, []);
    assert.equal(r.result.pending, true);
  });

  it("같은 초에 쪽이 꽉 차면 1초 앞으로 — 멈춰 서지 않는다", async () => {
    const same = [title("b", "11:40"), title("a", "11:40")];
    const r = await fill({ pages: [same, [title("0", "10:00")]], gaps: [gap("g", "11:00", "11:40")] });
    assert.deepEqual(r.asked.map((a) => a.before?.hhmmss), ["114000", "113959"]);
    assert.deepEqual(r.closed, ["g"]);
  });

  it("앞으로 못 가는 쪽(위치보다 새 행만)이 와도 위치는 뒤로만 — 1초씩", async () => {
    const r = await fill({ pages: [[title("x", "11:50")], [title("y", "11:50")], [title("0", "10:00")]], gaps: [gap("g", "11:00", "11:40")] });
    assert.deepEqual(r.asked.map((a) => a.before?.hhmmss), ["114000", "113959", "113958"]);
  });

  it("한도 초과면 받은 데까지 위치를 적고 회차를 접는다 · 원천이 비면 닫는다", async () => {
    const limited = await fill({ pages: [[title("2", "11:50")], rateLimited], gaps: [gap("g", "11:00", "11:55"), gap("h", "09:00", "10:00")] });
    assert.deepEqual(limited.advanced, [["g", kst("11:50")]]);
    assert.equal(limited.asked.length, 2);
    assert.equal(limited.result.pending, true);
    const empty = await fill({ pages: [[]], gaps: [gap("g", "11:00", "11:55")] });
    assert.deepEqual(empty.closed, ["g"]);
  });

  it("구멍 여럿 — 받은 순서(최근 먼저)대로 하나씩 닫는다", async () => {
    const r = await fill({
      pages: [[title("2", "10:59")], [title("1", "09:30")], []],
      gaps: [gap("new", "11:00", "11:55"), gap("old", "09:00", "10:00")],
    });
    assert.deepEqual(r.closed, ["new", "old"]);
    assert.equal(r.asked[1].before?.hhmmss, "100000");
  });

  it("자정에 닿으면 전날 235959 로 잇는다(SRV-REQ-065)", async () => {
    const r = await fill({
      pages: [[titleAt("2", "2026-11-06T00:10:00"), titleAt("1", "2026-11-06T00:00:00")], [titleAt("0", "2026-11-05T22:59:00")]],
      gaps: [{ id: "g", from: kstAt("2026-11-05T23:00:00"), to: kstAt("2026-11-06T00:30:00") }],
    });
    assert.deepEqual(r.asked[1].before, { date: "2026-11-05", hhmmss: "235959" });
    assert.deepEqual(r.closed, ["g"]);
  });
});

describe("BackfillKrNewsTitles — 표의 가장 이른 제목에서 뒤로 · 1년 앞까지(F017 단계 6)", () => {
  const run = async (opts: { pages: Array<KrNewsTitleFact[] | Error>; earliest: Date | null; at?: Date; position?: Date | null; holidays?: string[]; clock?: () => Date }) => {
    const asked: Array<{ before: { date: string; hhmmss: string } | null; backfill?: boolean }> = [];
    const saved: string[] = [];
    const positions: Date[] = [];
    const kis = {
      newsTitlesPage: async (before: { date: string; hhmmss: string } | null, o?: { backfill?: boolean }) => {
        const page = opts.pages[asked.length];
        asked.push({ before, backfill: o?.backfill });
        if (page instanceof Error) throw page;
        return page ?? [];
      },
    } as unknown as KrMoveSourcePort;
    const store = {
      earliestNewsPublishedAt: async () => opts.earliest,
      newsBackfillPosition: async () => opts.position ?? null,
      saveNewsBackfillPosition: async (p: Date) => void positions.push(p),
      saveNewsTitles: async (facts: KrNewsTitleFact[]) => {
        saved.push(...facts.map((f) => f.serial));
        return facts.length;
      },
    } as unknown as KrMoveSourceStore;
    // 기본 시각 = 장 밖(토요일) — 한 회차 30쪽
    const at = opts.at ?? kst("11:00", "2026-11-07");
    const reports: RunProgress[] = [];
    const progress: RunProgress = {};
    const result = await runWithProgress(progress, () =>
      new BackfillKrNewsTitles(kis, store, weekdayCalendar(opts.holidays), [], opts.clock ?? (() => at)).execute()
    );
    reports.push(progress);
    return { asked, saved, result, positions, report: reports[0] };
  };

  it("쪽 수 경계 — 평일 08:30~16:00 KST 만 2쪽, 그 밖(평일 08:29 · 16:00 · 주말)은 30쪽", () => {
    const table: Array<[string, string, number]> = [
      ["2026-11-06", "08:29", 30],
      ["2026-11-06", "08:30", 2],
      ["2026-11-06", "15:59", 2],
      ["2026-11-06", "16:00", 30],
      ["2026-11-07", "11:00", 30],
      ["2026-11-08", "11:00", 30],
    ];
    for (const [d, hm, n] of table) assert.equal(krNewsBackfillPages(kst(hm, d)), n, `${d} ${hm}`);
  });

  it("가장 이른 제목 시각(KST)부터 뒤로 · KIS 한도 맨 뒤 · 관련 종목 있는 제목만", async () => {
    const { asked, saved } = await run({
      pages: [[title("3", "10:59", ["005930"]), title("2", "10:50", [])], [title("1", "10:40")], []],
      earliest: kst("11:00", "2026-11-06"),
    });
    assert.deepEqual(asked.map((a) => a.before), [
      { date: "2026-11-06", hhmmss: "110000" },
      { date: "2026-11-06", hhmmss: "105000" },
      { date: "2026-11-06", hhmmss: "104000" },
    ]);
    assert.ok(asked.every((a) => a.backfill === true));
    assert.deepEqual(saved, ["3", "1"]);
  });

  it("1년 앞에 닿았으면 부르지 않는다 · 표가 비었으면 부르지 않는다(매분 수집이 먼저)", async () => {
    const at = kst("11:00", "2026-11-07");
    const yearAgo = new Date(at.getTime() - 365 * 86_400_000);
    assert.equal((await run({ pages: [], earliest: yearAgo, at })).asked.length, 0);
    assert.equal((await run({ pages: [], earliest: null, at })).asked.length, 0);
    const older = { ...title("1", "10:00"), publishedAt: new Date(yearAgo.getTime() - 60_000) };
    const near = await run({ pages: [[older], [title("0", "09:00")]], earliest: new Date(yearAgo.getTime() + 60_000), at });
    assert.equal(near.asked.length, 1);
    assert.equal(near.result.done, true);
  });

  it("같은 초에 쪽이 꽉 차면 1초 앞으로 — 멈춰 서지 않는다", async () => {
    const page = [title("b", "10:40"), title("a", "10:40")];
    const { asked } = await run({ pages: [page, page, []], earliest: kst("10:40", "2026-11-06") });
    assert.deepEqual(asked.slice(0, 2).map((a) => a.before?.hhmmss), ["104000", "103959"]);
  });

  it("시세 창(개장일 08:30~16:00 · 수능일 ~17:00)엔 KIS 0번 — 밖(08:29 · 16:00 · 주말 · 휴장 평일)은 30쪽까지(SRV-REQ-259)", async () => {
    const pages = Array.from({ length: 40 }, (_, i) => [title(String(i), `10:${String(39 - i).padStart(2, "0")}`)]);
    const table: Array<[string, string, string[], number]> = [
      ["2026-11-06", "08:29", [], 30],
      ["2026-11-06", "08:30", [], 0],
      ["2026-11-06", "11:00", [], 0],
      ["2026-11-06", "15:59", [], 0],
      ["2026-11-06", "16:00", [], 30],
      ["2026-11-07", "11:00", [], 30],
      ["2026-11-06", "11:00", ["2026-11-06"], 30],
      // 수능일(2026-11-19)은 장이 1시간 늦다 — 장후 시간외 종가가 17:00 에 끝난다
      ["2026-11-19", "16:30", [], 0],
      ["2026-11-19", "17:00", [], 30],
    ];
    for (const [d, hm, holidays, n] of table) {
      const r = await run({ pages, earliest: kst("10:40", "2026-11-05"), at: kst(hm, d), holidays });
      assert.equal(r.asked.length, n, `${d} ${hm} ${holidays.join(",")}`);
    }
  });

  it("쉬는 회차도 위치를 그대로 적고 재개 시각을 남긴다 — 모니터가 위치를 잃지 않게 · 위치 저장 0", async () => {
    const position = kst("09:00", "2026-06-15");
    const r = await run({ pages: [[title("1", "10:30")]], earliest: kst("10:40", "2026-11-05"), position, at: kst("11:00", "2026-11-06") });
    assert.equal(r.result.paused, true);
    assert.equal(r.result.done, false);
    assert.deepEqual(r.positions, []);
    assert.equal(r.report?.cursorBefore, position.toISOString());
    assert.equal(r.report?.cursorAfter, position.toISOString());
    assert.match(r.report?.note ?? "", /시세 창 쉼 · 08:30 재개|시세 창 쉼 · 16:00 재개/);
    assert.match(r.report?.note ?? "", /목표 \d{4}-\d{2}-\d{2}/);
  });

  it("창 밖에서 시작한 회차가 08:30 에 닿으면 그 쪽에서 접는다", async () => {
    const pages = Array.from({ length: 40 }, (_, i) => [title(String(i), `10:${String(39 - i).padStart(2, "0")}`)]);
    let calls = 0;
    // 08:29:50 에서 시계를 읽을 때마다 5초 — 08:30 에 닿으면 다음 쪽을 부르지 않는다
    const clock = () => new Date(kst("08:29", "2026-11-06").getTime() + 50_000 + 5_000 * calls++);
    const r = await run({ pages, earliest: kst("10:40", "2026-11-05"), clock });
    assert.ok(r.asked.length > 0 && r.asked.length < 30, `쪽 ${r.asked.length}`);
  });

  it("한도 초과면 받은 쪽만 저장하고 접는다", async () => {
    const limited = await run({ pages: [[title("3", "10:30")], rateLimited], earliest: kst("10:40", "2026-11-06") });
    assert.deepEqual(limited.saved, ["3"]);
    assert.equal(limited.result.done, false);
  });

  it("자정에 닿으면 전날로 넘어간다 — 그날 저녁으로 되돌아가 맴돌지 않는다(2026-10-28 · SRV-REQ-065)", async () => {
    const { asked } = await run({
      pages: [
        [titleAt("3", "2026-10-28T00:10:00"), titleAt("2", "2026-10-28T00:00:00")],
        [titleAt("1", "2026-10-27T23:25:16")],
        [],
      ],
      earliest: kstAt("2026-10-28T00:47:05"),
    });
    assert.deepEqual(asked.map((a) => a.before), [
      { date: "2026-10-28", hhmmss: "004705" },
      { date: "2026-10-27", hhmmss: "235959" },
      { date: "2026-10-27", hhmmss: "232516" },
    ]);
  });

  it("관련 종목 없는 구간도 지난 자리를 적고 다음 회차가 거기서 잇는다 — 같은 자리 헛돌기 0(2026-12-07 · SRV-REQ-254)", async () => {
    // 2026-12-07 장중: 08-06 05:00 KST 앞 새벽 제목은 관련 종목이 없어 저장 0 → 가장 이른 제목이 그대로 → 매 회차 같은 2쪽
    const dawn = (serial: string, t: string) => ({ ...titleAt(serial, `2026-08-06T${t}`), codes: [] as string[] });
    const at = kst("16:12", "2026-12-07"); // 장 마감 뒤(장중은 SRV-REQ-259 로 쉰다)
    const earliest = kstAt("2026-08-06T05:00:00");
    const first = await run({ pages: [[dawn("b", "04:30:00")], [dawn("a", "03:47:36")]], earliest, at });
    assert.deepEqual(first.saved, []);
    assert.deepEqual(first.positions.map((p) => p.getTime()), [kstAt("2026-08-06T03:47:36").getTime()]);
    const second = await run({ pages: [[dawn("z", "03:10:00")], []], earliest, at, position: first.positions[0] });
    assert.deepEqual(second.asked[0]?.before, { date: "2026-08-06", hhmmss: "034736" });
  });

  it("시작 = 가장 이른 제목과 저장된 위치 중 이른 쪽 · 위치가 1년 앞이면 부르지 않는다 · 제자리면 적지 않는다", async () => {
    const at = kst("11:00", "2026-11-07");
    const yearAgo = new Date(at.getTime() - 365 * 86_400_000);
    const later = await run({ pages: [[title("1", "09:00")], []], earliest: kst("10:00", "2026-11-06"), position: kst("10:30", "2026-11-06") });
    assert.deepEqual(later.asked[0]?.before, { date: "2026-11-06", hhmmss: "100000" });
    const reached = await run({ pages: [[title("1", "09:00")]], earliest: kst("10:00", "2026-11-06"), at, position: new Date(yearAgo.getTime() - 1_000) });
    assert.equal(reached.asked.length, 0);
    assert.equal(reached.result.done, true);
    const empty = await run({ pages: [[]], earliest: kst("10:00", "2026-11-06") });
    assert.deepEqual(empty.positions, []);
  });

  it("쪽이 위치보다 새 행만 주면 위치는 앞으로 가지 않고 1초 뒤로(위치는 뒤로만)", async () => {
    const evening = [titleAt("e2", "2026-10-28T23:55:58"), titleAt("e1", "2026-10-28T23:00:00")];
    const { asked } = await run({ pages: [evening, evening, []], earliest: kstAt("2026-10-28T00:47:05") });
    assert.deepEqual(asked.map((a) => a.before?.hhmmss), ["004705", "004704", "004703"]);
    assert.ok(asked.every((a) => a.before?.date === "2026-10-28"));
  });
});

describe("PollKrSectorIndices — 유니버스 업종만 · 지수 TR 그대로", () => {
  const run = async (at: Date, open = true, fail: Record<string, Error> = {}) => {
    const asked: string[] = [];
    const saved: unknown[] = [];
    const kis = {
      indexQuote: async (code: string) => {
        asked.push(code);
        if (fail[code]) throw fail[code];
        return { code, value: 100, change: -1, changeRate: -1, advancers: 1, unchanged: 0, decliners: 2, high: null, low: null, tradeValue: null };
      },
    } as unknown as KrMoveSourcePort;
    const store = {
      sectorIndexCodes: async () => new Map([["005930", "0027"], ["000660", "0027"], ["105560", "0021"]]),
      upsertSectorIndices: async (facts: unknown[]) => void saved.push(...facts),
    } as unknown as KrMoveSourceStore;
    await new PollKrSectorIndices(kis, store, calendar(open), universe(["005930", "000660", "105560"]), () => at, async () => {}).execute();
    return { asked, saved };
  };

  it("장 시간 창 — 업종 중복 없이 한 번씩 · 저장은 값 넷만(종목 수 칸은 안 씀)", async () => {
    const { asked, saved } = await run(kst("10:31"));
    assert.deepEqual(asked, ["0021", "0027"]);
    assert.deepEqual(saved[0], { code: "0021", value: 100, change: -1, changeRate: -1 });
  });

  it("장후 15:40 회차가 장 끝 값을 받는다 · 16:05 · 08:00 · 휴장은 0(박자는 cron)", async () => {
    assert.equal((await run(kst("15:40"))).asked.length, 2);
    assert.equal((await run(kst("16:05"))).asked.length, 0);
    assert.equal((await run(kst("08:00"))).asked.length, 0);
    assert.equal((await run(kst("10:31"), false)).asked.length, 0);
  });

  it("초과 한 건은 그 업종만 건너뛴다 — 2026-11-06 15:40 종가 회차가 첫 업종 초과 하나로 0행이었다(프로그램과 같은 규칙)", async () => {
    const { asked, saved } = await run(kst("15:40"), true, { "0021": rateLimited });
    assert.deepEqual(asked, ["0021", "0027"]);
    assert.deepEqual(saved.map((f) => (f as { code: string }).code), ["0027"]);
  });
});

describe("SupplementFailures — 부가 작업 셋(업종 · 프로그램 · 지수 일별)의 같은 실패 규칙", () => {
  const other = new Error("HTTP 500");
  it("초과는 연달아 셋에 양보 · 다른 실패는 연달아 다섯에 멈춤 · 성공이 끼면 다시 센다", () => {
    const table: Array<[Array<"rate" | "other" | "ok">, boolean, boolean]> = [
      [["rate", "rate"], false, false],
      [["rate", "rate", "rate"], true, true],
      [["rate", "rate", "ok", "rate", "rate"], false, false],
      [["other", "other", "other", "other"], false, false],
      [["other", "other", "other", "other", "other"], true, false],
      [["rate", "other", "rate", "other"], false, false],
    ];
    for (const [steps, stop, yielded] of table) {
      const c = new SupplementFailures();
      let stopped = false;
      for (const step of steps) {
        if (step === "ok") c.ok();
        else stopped = c.fail(step === "rate" ? rateLimited : other, "t");
      }
      assert.deepEqual([stopped, c.yielded], [stop, yielded], steps.join(","));
    }
  });
});

describe("BackfillKrIndexDaily — 지수 · 업종 일별(β 재료)", () => {
  /** 2026-11-06 부터 거슬러 평일만 n 거래일 종가(100 + 날짜 순번) */
  const weekdays = (to: string, n: number) => {
    const out: string[] = [];
    for (let d = new Date(`${to}T00:00:00Z`); out.length < n; d = new Date(d.getTime() - 86_400_000)) {
      if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) out.push(d.toISOString().slice(0, 10));
    }
    return out;
  };
  const all = weekdays("2026-11-06", 400);
  const run = async (have: Record<string, number>, fail: Record<string, Error> = {}, at = kst("16:05", "2026-11-09"), dates = all) => {
    const calls: Array<[string, string, string]> = [];
    const upserts = new Map<string, Array<{ tradeDate: string; changeRate: number }>>();
    const names: Array<{ code: string; name: string }> = [];
    const kis = {
      indexDailyCloses: async (code: string, from: string, to: string) => {
        calls.push([code, from, to]);
        if (fail[code]) throw fail[code];
        return {
          name: code === "0027" ? "제조" : null,
          closes: dates.filter((d) => d >= from && d <= to).slice(0, 50).map((tradeDate) => ({ tradeDate, close: 1000 + dates.length - dates.indexOf(tradeDate) })),
        };
      },
    } as unknown as KrMoveSourcePort;
    const store = {
      sectorIndexCodes: async () => new Map([["005930", "0027"], ["000660", "0027"]]),
      indexDailyCoverage: async (codes: string[]) =>
        new Map(codes.filter((c) => have[c]).map((c) => [c, { count: have[c]!, earliest: { tradeDate: "2025-11-01", close: 1 }, latest: { tradeDate: "2026-11-05", close: 1 } }])),
      upsertIndexDaily: async (code: string, rows: Array<{ tradeDate: string; changeRate: number }>) => void upserts.set(code, rows),
      upsertIndexNames: async (n: Array<{ code: string; name: string }>) => void names.push(...n),
    } as unknown as KrMoveSourceStore;
    const result = await new BackfillKrIndexDaily(kis, store, universe(["005930", "000660"]), () => at, async () => {}).execute();
    return { calls, upserts, result, names };
  };

  it("처음이면 지수 셋 + 업종(중복 없이)을 250 거래일 넘게 거슬러 받는다 — 쪽마다 앞 쪽의 가장 이른 날 하루 전까지", async () => {
    const { calls, upserts, names } = await run({});
    assert.deepEqual([...new Set(calls.map((c) => c[0]))], ["0001", "1001", "2001", "0027"]);
    assert.deepEqual(names, [{ code: "0027", name: "제조" }]); // 원천 이름 — 쪽마다가 아니라 지수마다 한 번
    const kospi = calls.filter((c) => c[0] === "0001");
    assert.equal(kospi.length, 5);
    assert.equal(kospi[0]![2], "2026-11-09");
    assert.equal(kospi[1]![2], "2026-08-30"); // 첫 쪽 가장 이른 날(평일 50일 앞 08-31) 하루 전
    assert.equal(upserts.get("0001")!.length, 249); // 받은 250 중 맨 앞 하나는 앞 종가가 없어 빠진다
  });

  it("이미 250 거래일이 있으면 지수마다 최근 한 쪽만 — 등락률은 바로 앞 거래일 종가 대비", async () => {
    const { calls, upserts } = await run({ "0001": 260, "1001": 260, "2001": 260, "0027": 260 });
    assert.equal(calls.length, 4);
    // 248행(원천 한 해 끝)도 한 쪽만 — 목표(250) 미만이라고 매일 깊게 넘기지 않는다(2026-11-09 95회). 200 미만이면 다시 거슬러
    assert.equal((await run({ "0001": 248, "1001": 248, "2001": 248, "0027": 248 })).calls.length, 4);
    assert.equal((await run({ "0001": 199, "1001": 248, "2001": 248, "0027": 248 })).calls.length, 8);
    const rows = upserts.get("0001")!;
    const last = rows[rows.length - 1]!;
    assert.equal(last.tradeDate, "2026-11-06");
    assert.ok(Math.abs(last.changeRate - (1400 / 1399 - 1) * 100) < 1e-9);
  });

  it("오늘 행은 16:00 KST 뒤에만 — 장 전 · 장중 응답의 오늘 행은 종가가 아니다(2026-11-09 08:43 기동 회차)", async () => {
    const withToday = ["2026-11-09", ...all];
    const have = { "0001": 260, "1001": 260, "2001": 260, "0027": 260 };
    const morning = (await run(have, {}, kst("08:43", "2026-11-09"), withToday)).upserts.get("0001")!;
    assert.equal(morning[morning.length - 1]!.tradeDate, "2026-11-06");
    const evening = (await run(have, {}, kst("16:05", "2026-11-09"), withToday)).upserts.get("0001")!;
    assert.equal(evening[evening.length - 1]!.tradeDate, "2026-11-09");
  });

  it("초과 한 건은 그 지수만 건너뛴다 · 다른 지수는 계속", async () => {
    const { upserts, result } = await run({ "0001": 260, "1001": 260, "2001": 260, "0027": 260 }, { "1001": rateLimited });
    assert.deepEqual([...upserts.keys()].sort(), ["0001", "0027", "1001", "2001"]);
    assert.equal(upserts.get("1001")!.length, 0);
    assert.equal(result.failed, 1);
  });
});

describe("PollKrProgramFlows — 장중만 · 오늘 체결만 · 한도 양보", () => {
  let lastPauses: number[] = [];
  const fact = (code: string, at: Date): KrProgramFlowFact => ({
    code, at, netQuantity: 308365n, netValue: 60_550_831_650, buyValue: 1_058_390_942_900, sellValue: 997_840_111_250,
  });
  const run = async (at: Date, results: Record<string, KrProgramFlowFact | null | Error>) => {
    const asked: string[] = [];
    const saved: KrProgramFlowFact[] = [];
    const kis = {
      programFlow: async (code: string) => {
        asked.push(code);
        const r = results[code];
        if (r instanceof Error) throw r;
        return r ?? null;
      },
    } as unknown as KrMoveSourcePort;
    const store = { appendProgramFlows: async (f: KrProgramFlowFact[]) => void saved.push(...f) } as unknown as KrMoveSourceStore;
    const pauses: number[] = [];
    const result = await new PollKrProgramFlows(kis, store, calendar(true), universe(Object.keys(results)), () => at, async (ms) => void pauses.push(ms)).execute();
    lastPauses = pauses;
    return { asked, saved, result };
  };

  it("어제 체결 행(장 전 응답)은 버린다 · 체결 없음(null)은 건너뛴다", async () => {
    const { saved } = await run(kst("10:30"), {
      "005930": fact("005930", kst("10:29")),
      "000660": fact("000660", kst("15:30", "2026-11-05")),
      "035420": null,
    });
    assert.deepEqual(saved.map((s) => s.code), ["005930"]);
  });

  it("초과 한 건은 그 종목만 건너뛴다 — 장중 초과율이 높아 첫 종목에서 접으면 매 회차 0행이었다(2026-11-06 13:10)", async () => {
    const { asked, saved, result } = await run(kst("10:30"), { a1: rateLimited, b2: fact("b2", kst("10:29")), c3: fact("c3", kst("10:29")) });
    assert.deepEqual(asked, ["a1", "b2", "c3"]);
    assert.deepEqual(saved.map((s) => s.code), ["b2", "c3"]);
    assert.equal(result.skipped === false && result.yielded, false);
  });

  it("종목 사이에 1초 — 부가 호출이 몰려 현재가까지 세우는 감속을 부르지 않게(첫 호출 앞엔 없음)", async () => {
    await run(kst("10:30"), { a1: null, b2: null, c3: null });
    assert.deepEqual(lastPauses, [1000, 1000]);
  });

  it("연달아 셋이 초과면 남은 종목을 부르지 않고 양보한다 · 사이에 성공이 끼면 다시 센다", async () => {
    const r1 = await run(kst("10:30"), { a1: rateLimited, b2: rateLimited, c3: rateLimited, d4: fact("d4", kst("10:29")) });
    assert.deepEqual(r1.asked, ["a1", "b2", "c3"]);
    assert.equal(r1.result.skipped === false && r1.result.yielded, true);
    const r2 = await run(kst("10:30"), { a1: rateLimited, b2: rateLimited, c3: fact("c3", kst("10:29")), d4: rateLimited, e5: fact("e5", kst("10:29")) });
    assert.equal(r2.asked.length, 5);
  });

  it("늦게 시작한 회차(10:31)도 받는다 — 박자는 워커 cron 몫 · 장 밖이면 부르지 않는다", async () => {
    assert.equal((await run(kst("10:31"), { a1: null })).asked.length, 1);
    assert.equal((await run(kst("08:40"), { a1: null })).asked.length, 0);
  });
});

describe("PruneKrMoveSources — 보관 기한", () => {
  it("제목 400일(F017 단계 6 — 태그 표본) · 장중 수급 35일(F017 v4 1b — 원인 근거 '최근 거래일 평균의 n배') · VI 400일(F017 v4 순서 3 — 장중 기저율 K5 표본) 앞을 지운다", async () => {
    let cutoffs: { news: Date; flows: Date; viEvents: Date } | null = null;
    const store = {
      prune: async (c: typeof cutoffs) => {
        cutoffs = c;
        return { news: 0, flows: 0, viEvents: 0 };
      },
    } as unknown as KrMoveSourceStore;
    await new PruneKrMoveSources(store, () => new Date("2026-11-06T06:55:00Z")).execute();
    assert.equal(cutoffs!.news.toISOString(), "2025-10-02T06:55:00.000Z");
    assert.equal(cutoffs!.flows.toISOString(), "2026-10-02T06:55:00.000Z");
    assert.equal(cutoffs!.viEvents.toISOString(), "2025-10-02T06:55:00.000Z");
  });
});

describe("읽기 — 오늘 소식 · 장중 수급(읽는 사람 누구나 · 저장값만)", () => {
  const asked: Array<{ code: string; since: string }> = [];
  const deps = (listed = true) => ({
    store: { findListing: async (code: string) => (listed ? { code, name: "삼성전자", market: "KOSPI" } : null) } as unknown as KrStockStore,
    calendar: calendar(true),
    provider: () => ({ status: "ok" as const, since: null, lastSuccessAt: null, realtime: { state: "idle", subscribed: 0, lastTickAt: null } }),
    supplement: {} as never,
    summaryIndices: [],
    status: {} as never,
    orderbookSource: { orderbook: async () => assert.fail("호가를 부르지 않는다") },
    moveSources: {
      newsTitles: async (code: string, since: Date) => {
        asked.push({ code, since: since.toISOString() });
        return [{ serial: "1", kind: "disclosure" as const, providerName: "코스닥 공시", publishedAt: kst("11:41"), title: "실적", related: [{ code: "005930", name: "삼성전자", changeRate: -1.2 }, { code: "000660", name: "SK하이닉스", changeRate: null }] }];
      },
      newsCollectedAt: async () => kst("11:42"),
      latestProgramFlow: async () => null,
    } as unknown as KrMoveSourceStore,
    now: () => kst("11:45"),
  });

  it("오늘 소식 — KST 00:00 뒤 · 본문 · 링크 칸 없음", async () => {
    const r = await new GetKrStockNews(deps() as never).execute("005930");
    assert.deepEqual(asked.at(-1), { code: "005930", since: "2026-11-05T15:00:00.000Z" });
    assert.deepEqual(Object.keys(r.items[0]!).sort(), ["id", "kind", "provider", "publishedAt", "related", "tag", "title"]);
    assert.equal(r.items[0]!.tag, null); // 조립에 태그가 없으면 null(F017 단계 6)
    // 관련 종목 칩(FE-REQ-065) — 이름 · 등락률 서버 값, 시세 없으면 null(0 으로 채우지 않는다)
    assert.deepEqual(r.items[0]!.related, [{ code: "005930", name: "삼성전자", changeRate: -1.2 }, { code: "000660", name: "SK하이닉스", changeRate: null }]);
    assert.equal(r.collectedAt, "2026-11-06T02:42:00.000Z");
  });

  it("오늘 소식이 있으면 today · 없으면 최근 7일을 recent 로(SRV-REQ-053 FR-2) — 7일 안에도 없으면 빈 recent", async () => {
    assert.equal((await new GetKrStockNews(deps() as never).execute("005930")).scope, "today");
    const sinces: string[] = [];
    const only = (since: Date) => (sinces.push(since.toISOString()), since.getTime() < kst("00:00").getTime());
    const base = deps();
    const old = [{ serial: "9", kind: "news" as const, providerName: "이데일리", publishedAt: new Date("2026-11-04T01:00:00Z"), title: "지난주", related: [] }];
    const withOld = { ...base, moveSources: { ...base.moveSources, newsTitles: async (_c: string, since: Date) => (only(since) ? old : []) } };
    const r = await new GetKrStockNews(withOld as never).execute("005930");
    assert.deepEqual([r.scope, r.items.map((i) => i.id)], ["recent", ["9"]]);
    assert.deepEqual(sinces, ["2026-11-05T15:00:00.000Z", "2026-10-30T02:45:00.000Z"]);
    const none = { ...base, moveSources: { ...base.moveSources, newsTitles: async () => [] } };
    const e = await new GetKrStockNews(none as never).execute("005930");
    assert.deepEqual([e.scope, e.items.length], ["recent", 0]);
  });

  it("기사 본문(SRV-REQ-054) — 그 종목 시황만 news 로 · 공시는 검색 없이 not_found · 남의 일련번호 · 형식 오류 404 · 원천 없음 503", async () => {
    const asks: Array<{ key: string; title: string }> = [];
    const titles: Record<string, { kind: "news" | "disclosure"; title: string; publishedAt: Date }> = {
      "20261109100000000001": { kind: "news", title: "삼성전자, 신규 라인 가동", publishedAt: kst("10:00") },
      "20261109100000000002": { kind: "disclosure", title: "주요사항보고서", publishedAt: kst("10:01") },
    };
    const base = deps();
    const withBody = (articleBody?: unknown) => ({
      ...base,
      moveSources: { ...base.moveSources, newsTitle: async (serial: string, code: string) => (code === "005930" ? titles[serial] ?? null : null) },
      articleBody,
    });
    const port = { read: async (q: { key: string; title: string }) => (asks.push(q), { status: "ok" as const, paragraphs: ["본문"], originalUrl: "https://press.example/1", fetchedAt: "t" }) };
    const run = (d: unknown, code: string, serial: string) => new GetKrNewsBody(d as never).execute(code, serial);

    assert.deepEqual((await run(withBody(port), "005930", "20261109100000000001")).paragraphs, ["본문"]);
    assert.deepEqual(asks.map((a) => a.key), ["kr:20261109100000000001"]);
    assert.equal((await run(withBody(port), "005930", "20261109100000000002")).status, "not_found");
    assert.equal(asks.length, 1, "공시는 검색하지 않는다");
    await assert.rejects(run(withBody(port), "000660", "20261109100000000001"), KrStockNotAvailableError);
    await assert.rejects(run(withBody(port), "005930", "../etc"), KrStockNotAvailableError);
    await assert.rejects(run(withBody(undefined), "005930", "20261109100000000001"), KrArticleBodyUnavailableError);
  });

  it("읽는 사람을 받지 않는다(소유자 판정 없음, ADR-011) — 마스터에 없는 종목만 404", async () => {
    assert.equal(GetKrStockNews.prototype.execute.length, 1);
    assert.equal(GetKrIntradayFlows.prototype.execute.length, 1);
    assert.equal(GetKrNewsBody.prototype.execute.length, 2);
    await assert.rejects(new GetKrStockNews(deps(false) as never).execute("005930"), KrStockNotAvailableError);
    await assert.rejects(new GetKrIntradayFlows(deps(false) as never).execute("005930"), KrStockNotAvailableError);
  });

  it("장중 수급 — 오늘 값이 없으면 program null(0 으로 채우지 않는다)", async () => {
    const r = await new GetKrIntradayFlows(deps() as never).execute("005930");
    assert.equal(r.program, null);
  });
});
