import type { MarketApi } from "../../market/application/api";
import { logger } from "../../shared/config/logger";
import prisma from "../../shared/infrastructure/prisma";
import {
  COIN_RSS_KEY_PREFIX,
  type AiTitle,
  type AiTitleSource,
  type CoinNameSource,
  type OutletDef,
  buildCoinAliases,
  coinRssOutlets,
  outletRssTitles,
  titleOutletSuffix,
} from "../domain";

/** 한 회차 제목 상한 — 국내 하루 약 1,200 · 코인 약 300(2026-11-14 7일 실측 평균) */
const KR_LIMIT = 3_000;
const COIN_LIMIT = 2_000;
/** 코인 매체 RSS 항목 상한 — 켜진 코인 매체 넷 하루 약 600 ~ 900건(2026-11-18 ~ 12-02 실측) */
const COIN_RSS_LIMIT = 2_000;

/**
 * AI 경로 본문을 찾을 제목(`SRV-REQ-058` FR-3) — 국내 시황 제목은 `market` 공개 API(ACL), 코인은 우리 원장 + 코인 매체 RSS 항목.
 * `market` 이 `news` 뒤에 조립되므로 부를 때 찾는다(워커 회차 — 조립이 끝난 뒤).
 *
 * 매체 이름: 국내 = 제공처 이름 · 구글 뉴스 제목 = 꼬리(" - 매체") · 그 밖 코인 원장 = `source`(영문 RSS — 주소가 곧 원문)
 *
 * 코인 매체 RSS 항목(`SRV-REQ-072` — 규칙 `domain/OutletRssTitles.ts`): 이미 다른 제목이 이 주소로 이어졌으면 빼고
 * (`news_ai_body.item_url` — 같은 원문을 두 번 받지 않는다) · 키는 주소 해시 `coin:rss:<md5>`(`COIN_RSS_KEY_PREFIX`).
 * 원장 제목이 나중에 같은 주소로 이어지면 원문은 두 번 받지만 사실 추출은 주소당 한 번이다(`PrismaAiBodyStore.pendingExtraction`)
 */
export class AiTitleAdapter implements AiTitleSource {
  constructor(
    private readonly market: () => MarketApi,
    private readonly names: CoinNameSource,
    private readonly outlets: readonly OutletDef[],
  ) {}

  async recentTitles(since: Date): Promise<AiTitle[]> {
    const [kr, coin, rss] = await Promise.all([
      this.market().krNewsTitlesForAiBody(since, KR_LIMIT),
      prisma.newsArticle.findMany({
        where: { publishedAt: { gte: since } },
        select: { id: true, title: true, url: true, source: true, symbols: true, publishedAt: true },
        orderBy: { publishedAt: "asc" },
        take: COIN_LIMIT,
      }),
      this.coinRssTitles(since),
    ]);
    return [
      ...kr.map((t): AiTitle => ({
        key: `kr:${t.serial}`, market: "kr", title: t.title, publishedAt: t.publishedAt, outletName: t.providerName, directUrl: null,
        symbols: t.codes,
      })),
      ...coin
        .filter((a) => a.symbols.length >= 1 && a.symbols.length <= 2)
        .map((a): AiTitle => {
          const portal = a.source.startsWith("GoogleNews");
          return {
            key: `coin:${a.id}`,
            market: "coin",
            title: a.title,
            publishedAt: a.publishedAt,
            outletName: portal ? titleOutletSuffix(a.title) : a.source,
            // 구글 뉴스 주소는 중계 주소다 — 원문은 매체 RSS 로 잇는다(포털을 거치지 않는다)
            directUrl: portal ? null : a.url,
            symbols: a.symbols.map((s) => s.toUpperCase()),
          };
        }),
      ...rss,
    ];
  }

  /** 코인 매체 RSS 항목 → 제목. 이름 사전을 못 읽으면 이 몫만 빈다(원장 제목은 그대로) */
  private async coinRssTitles(since: Date): Promise<AiTitle[]> {
    const outletIds = coinRssOutlets(this.outlets).map((o) => o.id);
    if (outletIds.length === 0) return [];
    try {
      const [names, items] = await Promise.all([
        this.names.coinNames(),
        prisma.$queryRaw<Array<{ key: string; url: string; outlet_id: string; title: string; published_at: Date }>>`
          SELECT ${COIN_RSS_KEY_PREFIX} || md5(r.url) AS key, r.url, r.outlet_id, r.title, r.published_at
          FROM news_rss_item r
          WHERE r.outlet_id = ANY(${outletIds}::text[]) AND r.published_at >= ${since}
            AND NOT EXISTS (SELECT 1 FROM news_ai_body b WHERE b.item_url = r.url AND b.key <> ${COIN_RSS_KEY_PREFIX} || md5(r.url))
          ORDER BY r.published_at ASC
          LIMIT ${COIN_RSS_LIMIT}`,
      ]);
      return outletRssTitles(
        items.map((r) => ({ key: r.key, url: r.url, outletId: r.outlet_id, title: r.title, publishedAt: r.published_at })),
        buildCoinAliases(names),
        this.outlets,
      );
    } catch (error) {
      logger.warn("[news] 코인 매체 RSS 제목 실패 — 이번 회차는 원장 제목만", { message: String((error as Error).message ?? "").slice(0, 120) });
      return [];
    }
  }
}
