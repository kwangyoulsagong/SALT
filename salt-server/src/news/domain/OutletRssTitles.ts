import type { AiTitle } from "./AiBody";
import { type CoinAlias, tagCoinSymbols } from "./CoinTags";
import type { OutletDef } from "./Outlets";

/**
 * 코인 매체 RSS 항목을 그대로 AI 경로 제목으로(`SRV-REQ-072`).
 *
 * ## 왜
 *
 * AI 경로 본문은 우리 원장 제목(구글 뉴스 검색 결과)이 들어와야 잇기를 시작했다. 그런데 켜진 코인 매체 RSS 는 우리가 이미 5분마다 받고
 * 있고(약관 · robots 판정 끝), 같은 기사가 구글 뉴스에 늦게 나타난다 — 2026-11-25 ~ 12-02 실측 토큰포스트: 우리 RSS 가 본 시각 중앙
 * 게시 뒤 11분 · 구글 뉴스 제목이 들어온 시각 중앙 611분. 그리고 넓은 검색어 10개 × 30건에는 작은 코인 기사가 거의 오지 않는다
 * (추적 100종목 중 회사 사정 결함 75종목 중 33종목이 14일 매체 RSS 에는 제목이 있었다).
 *
 * ## 규칙
 *
 * - 대상 = 코인 시장 · 약관 판정 `ok` 매체의 RSS 항목만. 켜짐(robots)은 잇기(`linkTitle`)가 다시 본다
 * - 종목은 원장 제목과 같은 규칙(`tagCoinSymbols`)으로 — 1~2종목 제목만(원장 제목 경로와 같은 문턱)
 * - 원문 주소가 곧 항목 주소(`directUrl`) — 포털을 거치지 않는다
 * - 키 `coin:rss:<주소 해시>` — 부르는 쪽이 주소로 만든다(같은 항목은 늘 같은 키)
 */
/** 매체 RSS 항목 제목의 키 머리 — 뒤는 주소 해시. 사실 추출은 이 행을 원장 제목 뒤에 세운다(하루 LLM 상한) */
export const COIN_RSS_KEY_PREFIX = "coin:rss:";

export interface OutletRssItem {
  key: string;
  url: string;
  outletId: string;
  title: string;
  publishedAt: Date;
}

/** RSS 항목 제목으로 AI 경로 제목을 만들 매체 — 코인 · 약관 `ok` */
export const coinRssOutlets = (outlets: readonly OutletDef[]): OutletDef[] =>
  outlets.filter((o) => o.market === "coin" && o.terms.verdict === "ok" && o.feeds.length > 0);

/** 1~2종목에 걸린 항목만 제목으로 */
export const outletRssTitles = (items: readonly OutletRssItem[], aliases: readonly CoinAlias[], outlets: readonly OutletDef[]): AiTitle[] => {
  const byId = new Map(coinRssOutlets(outlets).map((o) => [o.id, o]));
  const out: AiTitle[] = [];
  for (const item of items) {
    const outlet = byId.get(item.outletId);
    if (!outlet) continue;
    const symbols = tagCoinSymbols(item.title, aliases);
    if (symbols.length < 1 || symbols.length > 2) continue;
    out.push({ key: item.key, market: "coin", title: item.title, publishedAt: item.publishedAt, outletName: outlet.name, directUrl: item.url, symbols });
  }
  return out;
};
