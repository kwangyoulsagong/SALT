import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ArticleDraft, CoinName } from "../../domain";
import { TagCoinArticles } from "../TagCoinArticles";

/**
 * 저장 전 종목 태그(`SRV-REQ-072`) — 사전은 코인 마스터, 한 시간마다 다시 읽고, 못 읽으면 지난 사전 · 처음부터 못 읽으면 던진다
 * (태그 없이 저장된 기사는 다시 태그되지 않는다).
 */

const draft = (title: string, summary?: string): ArticleDraft => ({
  title,
  content: summary ?? title,
  summary,
  url: title,
  source: "GoogleNews(코인)",
  symbols: ["ETF"],
  publishedAt: new Date("2026-12-01T00:00:00Z"),
});

const BTC: CoinName = { symbol: "BTC", koreanName: "비트코인", englishName: "Bitcoin" };
const PENGU: CoinName = { symbol: "PENGU", koreanName: "펏지펭귄", englishName: "Pudgy Penguins" };

describe("TagCoinArticles", () => {
  it("제목 + 요약으로 단다 · 수집기가 준 태그는 버린다", async () => {
    const tagger = new TagCoinArticles({ coinNames: async () => [BTC, PENGU] });
    const got = await tagger.execute([draft("주간 시황", "펏지펭귄(PENGU) 12% 하락"), draft("ETF 자금 유입")]);
    assert.deepEqual(got.map((d) => d.symbols), [["PENGU"], []]);
  });

  it("한 시간 안에는 사전을 다시 읽지 않고, 지나면 새 상장을 읽는다", async () => {
    let t = 0;
    let reads = 0;
    let names = [BTC];
    const tagger = new TagCoinArticles({ coinNames: async () => (reads++, names) }, () => t);
    await tagger.execute([draft("x")]);
    names = [BTC, PENGU];
    t = 59 * 60_000;
    assert.deepEqual((await tagger.execute([draft("펏지펭귄 반등")]))[0].symbols, []);
    t = 60 * 60_000;
    assert.deepEqual((await tagger.execute([draft("펏지펭귄 반등")]))[0].symbols, ["PENGU"]);
    assert.equal(reads, 2);
  });

  it("사전을 못 읽으면 지난 사전으로 단다", async () => {
    let t = 0;
    let fail = false;
    const tagger = new TagCoinArticles({ coinNames: async () => { if (fail) throw new Error("db"); return [BTC]; } }, () => t);
    await tagger.execute([]);
    fail = true;
    t = 2 * 60 * 60_000;
    assert.deepEqual((await tagger.execute([draft("비트코인 반등")]))[0].symbols, ["BTC"]);
  });

  it("한 번도 못 읽었으면(빈 마스터 포함) 던진다 — 태그 없는 저장을 만들지 않는다", async () => {
    await assert.rejects(() => new TagCoinArticles({ coinNames: async () => { throw new Error("db"); } }).execute([draft("비트코인")]));
    await assert.rejects(() => new TagCoinArticles({ coinNames: async () => [] }).execute([draft("비트코인")]));
  });
});
