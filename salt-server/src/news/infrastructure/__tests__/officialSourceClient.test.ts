import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { githubReleaseItem } from "../OfficialSourceClient";

/** SRV-REQ-264 — GitHub 릴리스 응답 한 건 → 항목. 외부 모양을 믿지 않는다 */
describe("githubReleaseItem", () => {
  const base = { html_url: "https://github.com/0xPolygon/bor/releases/tag/v2.13.0", name: "v2.13.0", tag_name: "v2.13.0", published_at: "2026-12-07T16:26:09Z", body: "notes", draft: false, prerelease: false };
  const cases: Array<[string, Record<string, unknown>, string | null]> = [
    ["정상", {}, "v2.13.0"],
    ["이름이 비면 태그", { name: "  " }, "v2.13.0"],
    ["초안은 버림", { draft: true }, null],
    ["게시 시각 없음(초안 모양)은 버림", { published_at: null }, null],
    ["github.com 밖 주소는 버림", { html_url: "https://evil.example/x" }, null],
    ["이름 · 태그 둘 다 없으면 버림", { name: null, tag_name: null }, null],
  ];
  for (const [name, over, want] of cases) it(name, () => assert.equal(githubReleaseItem({ ...base, ...over })?.title ?? null, want));
  it("본문이 null 이면 빈 글자(짧은 본문 규칙이 버린다) · 시험판 표식은 그대로", () => {
    const got = githubReleaseItem({ ...base, body: null, prerelease: true });
    assert.equal(got?.body, "");
    assert.equal(got?.prerelease, true);
  });
});
