import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  OFFICIAL_ITEMS_PER_POLL,
  OFFICIAL_LOOKBACK_MS,
  OFFICIAL_POLL_MS,
  OFFICIAL_RETRY_MS,
  OFFICIAL_SOURCES,
  type OfficialItem,
  type OfficialSourceDef,
  markdownParagraphs,
  officialBodies,
  officialPollDue,
  officialTitle,
} from "../OfficialSources";
import { OUTLETS, isAiReadable } from "../Outlets";

/** SRV-REQ-264 — 프로젝트 공식 원천: 종목이 원천으로 정해지고, 항목 → 본문 행 규칙은 순수 */

const NOW = new Date("2026-12-18T03:00:00Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms);
const H = 60 * 60 * 1000;
const D = 24 * H;

describe("officialPollDue — 처음 · 간격 · 실패 뒤", () => {
  const cases: Array<[string, Parameters<typeof officialPollDue>[0], Parameters<typeof officialPollDue>[1], boolean]> = [
    ["처음(상태 없음)", "github_releases", null, true],
    ["GitHub 6시간 - 1ms — 아직", "github_releases", { status: "ok", polledAt: ago(OFFICIAL_POLL_MS.github_releases - 1) }, false],
    ["GitHub 정확히 6시간 — 부른다", "github_releases", { status: "ok", polledAt: ago(OFFICIAL_POLL_MS.github_releases) }, true],
    ["304 도 간격을 지킨다", "github_releases", { status: "not_modified", polledAt: ago(H) }, false],
    ["피드 1시간 — 부른다", "rss", { status: "ok", polledAt: ago(OFFICIAL_POLL_MS.rss) }, true],
    ["피드 59분 — 아직", "rss", { status: "ok", polledAt: ago(OFFICIAL_POLL_MS.rss - 60_000) }, false],
    ["실패 뒤 29분 — 아직(5분마다 두드리지 않는다)", "github_releases", { status: "failed", polledAt: ago(OFFICIAL_RETRY_MS - 60_000) }, false],
    ["실패 뒤 30분 — 다시(6시간을 기다리지 않는다)", "github_releases", { status: "failed", polledAt: ago(OFFICIAL_RETRY_MS) }, true],
  ];
  for (const [name, kind, last, want] of cases) it(name, () => assert.equal(officialPollDue(kind, last, NOW), want));
});

describe("officialTitle — 프로젝트 이름이 없으면 머리에", () => {
  const cases: Array<[string, string, string]> = [
    ["Polygon Bor", "v2.13.0", "Polygon Bor v2.13.0"],
    ["Livepeer", "Breaking protocol change live", "Livepeer Breaking protocol change live"],
    ["Sia", "Sia Storage for macOS is now available", "Sia Storage for macOS is now available"],
    ["ENS", "@ensdomains/ensjs@6.0.0", "@ensdomains/ensjs@6.0.0"], // 대소문자 무시
    ["Story(Data Network)", "Story v1.8.1", "Story v1.8.1"], // 괄호 설명은 빼고 본다
    ["Kite", "  Release   2026-12-17 ", "Kite Release 2026-12-17"],
    ["Kite", "", "Kite"],
  ];
  for (const [project, raw, want] of cases) it(`${project} · "${raw}"`, () => assert.equal(officialTitle(project, raw), want));
});

describe("markdownParagraphs — 글자만 · 사실이 있는 표는 남긴다", () => {
  it("머리 · 목록 · 링크 · 강조 · 코드 따옴표 · 그림 · HTML · 코드 울타리 · 구분선", () => {
    const md = [
      "## Salvador hardfork",
      "",
      "**All mainnet nodes must upgrade before block `99034200`.**",
      "- [#469](https://github.com/x/y/pull/469) Thanks [@v1rtl](https://github.com/v1rtl)! - Remove exports",
      "![logo](https://x/y.png)",
      "<details><summary>More</summary>",
      "```bash",
      "make build",
      "```",
      "---",
      "> Note: testnet first",
      "1. [x] Upgrade done",
    ].join("\n");
    assert.deepEqual(markdownParagraphs(md), [
      "Salvador hardfork",
      "All mainnet nodes must upgrade before block 99034200.",
      "#469 Thanks @v1rtl! - Remove exports",
      "More",
      "Note: testnet first",
      "Upgrade done",
    ]);
  });
  it("표 — 구분 줄은 버리고 칸을 ' · ' 로", () => {
    assert.deepEqual(markdownParagraphs("| Network | Fork block |\n| --- | :---: |\n| Mainnet | `99034200` |"), [
      "Network · Fork block",
      "Mainnet · 99034200",
    ]);
  });
  it("빈 본문 → 빈 배열", () => assert.deepEqual(markdownParagraphs(""), []));
});

describe("officialBodies — 창 · 시험판 · 상한 · 짧은 본문", () => {
  const def: OfficialSourceDef = {
    id: "official_gh_x", name: "X GitHub 릴리스", project: "X", symbol: "XX", kind: "github_releases",
    url: "https://api.github.com/repos/x/x/releases", terms: { verdict: "ok", note: "테스트 원천", checkedOn: "2026-12-18" },
  };
  const body = "This release upgrades the mainnet node to protocol 7 and moves the fork block to 1200.";
  const item = (n: number, over: Partial<OfficialItem> = {}): OfficialItem => ({
    url: `https://github.com/x/x/releases/tag/v${n}`, title: `v${n}`, publishedAt: ago(n * D), body, prerelease: false, ...over,
  });

  it("종목은 원천이 정한다 · 제목 머리 · 받은 채 문단", () => {
    const [row] = officialBodies(def, [item(1)], NOW);
    assert.deepEqual(row?.symbols, ["XX"]);
    assert.equal(row?.title, "X v1");
    assert.equal(row?.outletId, "official_gh_x");
    assert.deepEqual(row?.paragraphs, [body]);
  });
  it("시험판 · 365일 밖은 뺀다 — 경계 365일 정각은 든다", () => {
    const rows = officialBodies(def, [
      item(1, { prerelease: true }),
      item(2, { publishedAt: new Date(NOW.getTime() - OFFICIAL_LOOKBACK_MS) }),
      item(3, { publishedAt: new Date(NOW.getTime() - OFFICIAL_LOOKBACK_MS - 1) }),
    ], NOW);
    assert.deepEqual(rows.map((r) => r.url), ["https://github.com/x/x/releases/tag/v2"]);
  });
  it("최신순 상한 · 같은 주소 한 번", () => {
    const items = [...Array.from({ length: OFFICIAL_ITEMS_PER_POLL + 5 }, (_, i) => item(i + 1)), item(1)];
    const rows = officialBodies(def, items, NOW);
    assert.equal(rows.length, OFFICIAL_ITEMS_PER_POLL);
    assert.equal(rows[0]?.url, "https://github.com/x/x/releases/tag/v1");
    assert.equal(new Set(rows.map((r) => r.url)).size, rows.length);
  });
  it("본문 79자는 버리고 80자는 든다(버전 한 줄 · 링크뿐인 릴리스)", () => {
    const rows = officialBodies(def, [item(1, { body: "a".repeat(79) }), item(2, { body: "b".repeat(80) })], NOW);
    assert.deepEqual(rows.map((r) => r.url), ["https://github.com/x/x/releases/tag/v2"]);
  });
  it("피드 항목(본문 없음) → 문단 null = 원문을 받는다", () => {
    const [row] = officialBodies({ ...def, kind: "rss" }, [item(1, { body: null })], NOW);
    assert.equal(row?.paragraphs, null);
  });
  it("미래 게시 시각은 지금으로", () => {
    const [row] = officialBodies(def, [item(1, { publishedAt: new Date(NOW.getTime() + H) })], NOW);
    assert.equal(row?.publishedAt.getTime(), NOW.getTime());
  });
});

describe("원천 목록", () => {
  it("id 는 official_ 로 시작 · 겹치지 않음 · 매체 id 와도 겹치지 않음", () => {
    const ids = OFFICIAL_SOURCES.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const id of ids) assert.ok(id.startsWith("official_"), id);
    for (const o of OUTLETS) assert.equal(ids.includes(o.id), false, o.id);
  });
  it("켜는 원천은 약관을 읽은 날짜 · 메모가 있고 심볼은 대문자", () => {
    for (const s of OFFICIAL_SOURCES) {
      assert.equal(s.terms.verdict, "ok", s.id);
      assert.ok(s.terms.checkedOn && s.terms.note.length > 10, s.id);
      assert.equal(s.symbol, s.symbol.toUpperCase(), s.id);
    }
  });
  it("GitHub 는 REST API 만 — github.com 의 releases.atom 은 robots 가 막는다", () => {
    for (const s of OFFICIAL_SOURCES.filter((x) => x.kind === "github_releases")) {
      assert.match(s.url, /^https:\/\/api\.github\.com\/repos\/[\w.-]+\/[\w.-]+\/releases$/, s.id);
    }
    assert.equal(OFFICIAL_SOURCES.some((s) => /github\.com\/.*\.atom/.test(s.url)), false);
  });
  it("인증 없는 한도(시간당 60) 안 — GitHub 원천 수 × (1시간 / 간격) ≤ 60", () => {
    const n = OFFICIAL_SOURCES.filter((s) => s.kind === "github_releases").length;
    assert.ok(n <= 60, `원천 ${n} — 첫 회차가 한 시간 한도를 넘는다`);
    assert.ok((n * H) / OFFICIAL_POLL_MS.github_releases <= 60);
  });
  it("공식 원천 본문은 AI 가 읽는다(official)", () => assert.equal(isAiReadable("official"), true));
});
