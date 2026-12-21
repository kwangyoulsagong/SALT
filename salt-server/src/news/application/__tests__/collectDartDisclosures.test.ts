import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { AiBodyStore, AiBodyStatus, DartFiling, DartPort } from "../../domain";
import { CollectDartDisclosures } from "../CollectDartDisclosures";

/** F017 v4 2b — 공시 한 회차: 유니버스만 · 처음 본 것만 · 원문 실패는 그 공시만 · 키 없으면 꺼짐 */

const NOW = new Date("2026-11-14T03:00:00Z");
const filing = (rceptNo: string, stockCode: string, over: Partial<DartFiling> = {}): DartFiling => ({
  rceptNo, stockCode, corpName: `회사${stockCode}`, reportName: "단일판매ㆍ공급계약체결", rceptDate: "20261114", filer: "x", ...over,
});

const harness = (opts: { b?: DartFiling[]; i?: DartFiling[]; known?: string[]; fail?: string[]; missingDocs?: Record<string, string>; pages?: number; backfilled?: string[]; past?: DartFiling[]; corpLists?: Record<string, DartFiling[]>; clock?: () => Date }) => {
  const saved: Array<{ key: string; symbols: string[]; url: string; publishedAt: Date }> = [];
  const missing: string[] = [];
  const docs: string[] = [];
  const listed: string[] = [];
  const dart: DartPort = {
    list: async (type, bgn, end, page) => {
      listed.push(`${type}:${bgn}-${end}:${page}`);
      const all = (type === "B" ? opts.b : opts.i) ?? [];
      const pages = opts.pages ?? 1;
      return { items: all.filter((_, k) => k % pages === page - 1), totalPage: pages };
    },
    corpCodes: async () => new Map([["005930", "00126380"], ["000660", "00164779"]]),
    listByCorp: async (corp, type) => ({ items: type === "I" ? (opts.corpLists?.[corp] ?? []) : [], totalPage: 1 }),
    document: async (no) => {
      docs.push(no);
      if (opts.missingDocs?.[no]) throw Object.assign(new Error(`DART document ${opts.missingDocs[no]}`), { code: `DART_${opts.missingDocs[no]}` });
      if (opts.fail?.includes(no)) throw new Error("down");
      return ["1. 계약금액 | 120억원"];
    },
  };
  const bodies = {
    statuses: async (keys: string[]) => new Map(keys.filter((k) => opts.known?.includes(k)).map((k) => [k, "ok" as AiBodyStatus])),
    saveDisclosures: async (rows: typeof saved) => (saved.push(...rows), rows.length),
    markDisclosureMissing: async (row: { key: string }) => void missing.push(row.key),
  } as unknown as AiBodyStore;
  const filingsSaved: string[] = [];
  const backfilledMarks: string[] = [];
  const filings = {
    save: async (rows: DartFiling[]) => (filingsSaved.push(...rows.map((r) => r.rceptNo)), rows.length),
    backfilled: async () => new Set(opts.backfilled ?? ["005930", "000660"]),
    markBackfilled: async (code: string) => void backfilledMarks.push(code),
    withoutBody: async () => opts.past ?? [],
    recent: async () => [],
  };
  const uc = (withDart = true) =>
    new CollectDartDisclosures({ dart: withDart ? dart : null, universe: { codes: async () => ["005930", "000660"] }, bodies, filings }, opts.clock ?? (() => NOW), async () => {});
  return { uc, saved, docs, listed, filingsSaved, backfilledMarks, missing };
};

describe("CollectDartDisclosures", () => {
  it("어제 · 오늘 · 주요사항(B) · 거래소(I) 목록 — 유니버스 종목 · 처음 본 것만 원문", async () => {
    const h = harness({ b: [filing("1", "005930")], i: [filing("2", "000660"), filing("3", "999999"), filing("4", "005930")], known: ["dart:4"] });
    const r = await h.uc().execute();
    assert.deepEqual(h.listed, ["B:20261113-20261114:1", "I:20261113-20261114:1"]);
    assert.deepEqual(h.docs, ["1", "2"]);
    assert.deepEqual([r.listed, r.universe, r.fresh, r.saved], [4, 3, 2, 2]);
    assert.deepEqual(h.saved[0]?.symbols, ["005930"]);
    assert.equal(h.saved[0]?.url, "https://dart.fss.or.kr/dsaf001/main.do?rcpNo=1");
    assert.equal(h.saved[0]?.publishedAt.toISOString(), "2026-11-13T15:00:00.000Z");
  });
  it("쪽을 끝까지 넘긴다", async () => {
    const h = harness({ i: [filing("1", "005930"), filing("2", "005930"), filing("3", "005930")], pages: 3 });
    assert.equal((await h.uc().execute()).listed, 3);
    assert.deepEqual(h.listed.filter((l) => l.startsWith("I")).length, 3);
  });
  it("원문 실패는 그 공시만 · 세 번 실패면 그 프로세스에선 그만", async () => {
    const h = harness({ i: [filing("1", "005930"), filing("2", "000660")], fail: ["1"] });
    const uc = h.uc();
    const r = await uc.execute();
    assert.deepEqual([r.saved, r.failed], [1, 1]);
    await uc.execute();
    await uc.execute();
    const last = await uc.execute();
    assert.equal(h.docs.filter((d) => d === "1").length, 3);
    assert.equal(last.fresh, 1); // "2" 는 저장 대신 알려진 키가 아니라(가짜 저장소) 다시 후보 — "1" 만 빠졌다
  });
  it("회차 상한을 넘으면 다음 회차", async () => {
    const many = Array.from({ length: 25 }, (_, k) => filing(String(k), "005930"));
    const r = await harness({ i: many }).uc().execute();
    assert.deepEqual([r.saved, r.deferred], [20, 5]);
  });
  it("키가 없으면 목록도 부르지 않는다", async () => {
    const h = harness({ i: [filing("1", "005930")] });
    const r = await h.uc(false).execute();
    assert.deepEqual([r.enabled, h.listed.length], [false, 0]);
  });
});

describe("1년 백필 · 과거 원문(2b+)", () => {
  it("백필 안 한 종목만 1년 목록을 받고 표시한다 · 고유번호 없는 종목도 표시(다시 묻지 않게)", async () => {
    const h = harness({ backfilled: ["005930"], corpLists: { "00164779": [filing("9", "000660", { rceptDate: "20260301" })] } });
    const r = await h.uc().execute();
    assert.deepEqual(h.backfilledMarks, ["000660"]);
    assert.ok(h.filingsSaved.includes("9"));
    assert.deepEqual([r.backfilledStocks, r.backfilledFilings], [1, 1]);
  });
  it("과거 원문은 중요 공시만 · 종목마다 2건 · 새 공시가 먼저", async () => {
    const past = [
      filing("p1", "005930", { reportName: "기업설명회(IR)개최" }),
      filing("p2", "005930", { reportName: "영업(잠정)실적(공정공시)" }),
      filing("p3", "005930", { reportName: "현금ㆍ현물배당결정" }),
      filing("p4", "005930", { reportName: "단일판매ㆍ공급계약체결" }),
    ];
    const h = harness({ i: [filing("n1", "000660")], past });
    await h.uc().execute();
    assert.deepEqual(h.docs, ["n1", "p2", "p3"]);
  });

  it("원문이 영구히 없으면(013 · 014) 본문 없음으로 남긴다 — 재기동 뒤에도 다시 묻지 않게. 지나가는 실패(020 · 응답 없음)는 남기지 않는다", async () => {
    const h = harness({
      // 접수 이틀 뒤 — 이제는 믿는다
      i: ["1", "2", "3", "4"].map((n, k) => filing(n, k % 2 ? "000660" : "005930", { rceptDate: "20261112" })),
      missingDocs: { "1": "014", "2": "013", "3": "020" },
      fail: ["4"],
    });
    const r = await h.uc().execute();
    assert.deepEqual(h.missing, ["dart:1", "dart:2"]);
    assert.deepEqual([r.missing, r.failed, r.saved], [2, 4, 0]);
  });

  it("갓 접수된 공시의 014 는 준비 전이다 — 없음으로 적지 않고 다음 회차에 받는다(11-18 ~ 12-21 본문 228건을 버렸다)", async () => {
    const missingDocs: Record<string, string> = { "1": "014" };
    const h = harness({ i: [filing("1", "005930")], missingDocs });
    const uc = h.uc();
    const first = await uc.execute();
    assert.deepEqual([first.waiting, first.missing, first.failed, h.missing.length], [1, 0, 0, 0]);
    delete missingDocs["1"];
    const second = await uc.execute();
    assert.deepEqual([second.saved, second.waiting, h.saved.map((x) => x.key)], [1, 0, ["dart:1"]]);
  });

  it("준비를 기다리는 동안 처음 여섯 번은 회차마다 · 그 뒤 한 시간에 한 번", async () => {
    let now = NOW.getTime();
    const h = harness({ i: [filing("1", "005930")], missingDocs: { "1": "014" }, clock: () => new Date(now) });
    const uc = h.uc();
    for (let i = 0; i < 24; i++, now += 5 * 60_000) await uc.execute();
    assert.equal(h.docs.length, 7); // 0 ~ 25분 여섯 번 + 85분에 한 번
  });
});
