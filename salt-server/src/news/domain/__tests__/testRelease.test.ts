import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { OFFICIAL_SOURCES, isTestRelease, officialBodies } from "../OfficialSources";

/** SRV-REQ-273 — 2026-12-21 운영 DB 에 있던 공식 릴리스 제목 */
describe("isTestRelease", () => {
  for (const title of ["v2.10.2-beta5", "Polygon Heimdall v0.10.0-beta3", "v1.2.0-rc.1", "v3.0.0rc2", "4.0.0-alpha", "Story v1.8.1 (Aeneid Testnet ONLY)", "Seneca (Story v1.7.0)(Aeneid Testnet ONLY)", "v1.0.0-dev.3"])
    it(`시험판 — ${title}`, () => assert.equal(isTestRelease(title), true));
  for (const title of ["v2.13.0", "Story v1.6.0", "The State of Sia, March 2026", "v1.4.0 Alphanet support", "v2.0.0 development notes", "v1.1.0 — testnet and mainnet", "core-geth v1.12.20", "v5 archive"])
    it(`정식 — ${title}`, () => assert.equal(isTestRelease(title), false));

  it("GitHub 원천만 이름으로 거른다 — 블로그 글은 그대로", () => {
    const now = new Date("2026-12-21T00:00:00Z");
    const item = { url: "https://x.example/1", title: "v2.0.0-beta1", publishedAt: new Date("2026-12-20T00:00:00Z"), body: "Upgrade notes ".repeat(20), prerelease: false };
    const of = (kind: string) => officialBodies(OFFICIAL_SOURCES.find((s) => s.kind === kind)!, [item], now).length;
    assert.deepEqual([of("github_releases"), of("rss")], [0, 1]);
  });
});
