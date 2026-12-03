import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  toNewsPreviewViewModels,
  type ServerNewsArticle,
} from "../news.viewmodel";

const article = (overrides: Partial<ServerNewsArticle> = {}): ServerNewsArticle => ({
  id: "n1",
  title: "비트코인 급등",
  summary: "요약",
  imageUrl: "https://example.test/a.jpg",
  source: "coindesk",
  url: "https://example.test/a",
  publishedAt: "2026-09-18T00:00:00.000Z",
  ...overrides,
});

describe("toNewsPreviewViewModels", () => {
  it("카드가 쓰는 필드만 옮긴다", () => {
    const [vm] = toNewsPreviewViewModels([article()]);

    assert.equal(vm.title, "비트코인 급등");
    assert.equal(vm.source, "coindesk");
    assert.equal(vm.url, "https://example.test/a");
  });

  /** 목록 응답에 전문이 실려 와도 카드로 넘기지 않는다 (FR-31). */
  it("content 를 담지 않는다", () => {
    const [vm] = toNewsPreviewViewModels([
      article({ content: "아주 긴 본문".repeat(1000) }),
    ]);

    assert.equal("content" in vm, false);
  });

  it("이미지가 없으면 null 이다 — 플레이스홀더를 만들지 않는다", () => {
    const [vm] = toNewsPreviewViewModels([article({ imageUrl: undefined })]);

    assert.equal(vm.imageUrl, null);
  });

  it("요약이 없으면 null 이다", () => {
    const [vm] = toNewsPreviewViewModels([article({ summary: undefined })]);

    assert.equal(vm.summary, null);
  });

  /** 서버가 주면 전달하고 없으면 **키 자체를 만들지 않는다** (FR-34). */
  it("viewCount 는 서버가 줄 때만 있다", () => {
    const [withCount] = toNewsPreviewViewModels([article({ viewCount: 12 })]);
    const [without] = toNewsPreviewViewModels([article()]);

    assert.equal(withCount.viewCount, 12);
    assert.equal("viewCount" in without, false);
  });

  it("Date 로 온 발행시각을 ISO 문자열로 준다", () => {
    const [vm] = toNewsPreviewViewModels([
      article({ publishedAt: new Date("2026-09-18T01:02:03.000Z") }),
    ]);

    assert.equal(vm.publishedAt, "2026-09-18T01:02:03.000Z");
  });

  it("0건이면 빈 배열이다 — 더미를 만들지 않는다", () => {
    assert.deepEqual(toNewsPreviewViewModels([]), []);
  });
});

import { BOOKMARK_MAX_LIMIT, toBookmarkPaging, toNewsBookmarksVM } from "../news.viewmodel";

/** 북마크 목록(`BFF-REQ-148`) — 쪽 번호 · 크기 경계와 응답 모양 */
describe("toBookmarkPaging", () => {
  const cases: Array<[unknown, unknown, { page: number; limit: number }]> = [
    [undefined, undefined, { page: 1, limit: 20 }],
    ["2", "10", { page: 2, limit: 10 }],
    ["0", "0", { page: 1, limit: 20 }],
    ["-1", "-5", { page: 1, limit: 20 }],
    ["1.5", "abc", { page: 1, limit: 20 }],
    ["3", "51", { page: 3, limit: BOOKMARK_MAX_LIMIT }],
    ["1", "50", { page: 1, limit: 50 }],
  ];
  for (const [page, limit, want] of cases) {
    it(`page=${String(page)} limit=${String(limit)}`, () => assert.deepEqual(toBookmarkPaging(page, limit), want));
  }
});

describe("toNewsBookmarksVM", () => {
  it("항목은 미리보기 모양 — 전문 없음 · 태그 null · 쪽 정보는 보낸 값", () => {
    const vm = toNewsBookmarksVM(
      { bookmarks: [article({ content: "전문" } as Partial<ServerNewsArticle>)], pagination: { page: 9, limit: 99, total: 41 } },
      { page: 2, limit: 20 },
    );
    assert.equal(vm.items.length, 1);
    assert.equal("content" in vm.items[0]!, false);
    assert.equal(vm.items[0]!.tag, null);
    assert.deepEqual(vm.pagination, { page: 2, limit: 20, total: 41, totalPages: 3 });
  });

  it("목록이 없거나 틀린 모양이면 빈 목록 · 총수 0 (모르는 총수는 받은 수로 센다)", () => {
    assert.deepEqual(toNewsBookmarksVM(undefined, { page: 1, limit: 20 }), {
      items: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
    const vm = toNewsBookmarksVM({ bookmarks: [null, { title: "id 없음" }, article()] }, { page: 2, limit: 20 });
    assert.equal(vm.items.length, 1);
    assert.equal(vm.pagination.total, 21);
  });
});
