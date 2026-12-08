import { logger } from "../../shared/config/logger";
import {
  change24hAmountOf,
  pickHeadlines,
  SUMMARY_HEADLINE_COUNT,
  SUMMARY_SPARKLINE,
  SUMMARY_SPARKLINE_WINDOW_MINUTES,
  storedSparkline,
  summaryTagsOf,
  type ExchangeQuotePort,
  type MarketAssetRepository,
  type MarketAssetView,
  type MarketBreadth,
  type MarketSummaryPolicy,
  type MarketSummaryTag,
  type PriceHistoryRepository,
  type SummaryHeadline,
  type SymbolNewsPort,
} from "../domain";

/**
 * 스파크라인 캐시 수명. 5분봉이라 1분 안에 모양이 바뀌는 것은 마지막 봉 하나다 —
 * 화면이 열릴 때마다 종목 수만큼 거래소를 부르지 않는다(거래소 초당 호출 제한).
 */
const SPARKLINE_TTL_MS = 60 * 1000;

export interface MarketSummaryItem {
  symbol: string;
  koreanName: string | null;
  logoUrl: string;
  currentPrice: number;
  change24h: number;
  /** 전일 대비 등락 금액. 반올림 전 값이다 — 원 단위 반올림은 `presentation` 이 한다. */
  change24hAmount: number | null;
  tags: MarketSummaryTag[];
  /** 종가(시간순). 거래소 조회가 실패하면 `null` — 항목은 남는다(부분 실패). */
  sparkline: number[] | null;
  /** 당일 고가 · 저가(업비트 하루 — 오전 9시부터) · 24시간 거래대금 — 저장 시세 그대로. 대표 칸 아래 줄이 쓴다 */
  high24h: number;
  low24h: number;
  tradeValue24h: number;
  priceUpdatedAt: Date | null;
}

export interface MarketSummaryView {
  /** 큰 차트의 대표. 설정 첫 심볼이 목록에 없으면 `null`. */
  featured: MarketSummaryItem | null;
  items: MarketSummaryItem[];
  sparklineWindowMinutes: number;
  /** 시장 분위기. 세지 못하면 `null` — 요약 전체를 실패시키지 않는다 */
  breadth: MarketBreadth | null;
  /** 대표 종목의 최근 뉴스(중복 제목 합침). 못 받으면 빈 배열 */
  headlines: SummaryHeadline[];
  /** 스파크라인 · 분위기 중 못 받은 것이 있으면 `true` (`ddd-presentation.md` §5 `degraded`). */
  degraded: boolean;
}

/**
 * 시장 요약 띠 (`SRV-REQ-036`).
 *
 * **종목은 설정이 정하고, 값은 저장 시세다.** 스파크라인은 **저장된 5분봉 + 끝점 현재가**로 그리고, 창에 빈칸이 있을 때만
 * 거래소에서 받는다(1분 캐시) — 거래소 한도를 예측과 나눈 뒤(초당 5건) 찬 요청이 9건 × 200ms 를 기다렸다(`SRV-REQ-256` FR-5).
 * 맥이 잔 뒤 · 수집이 밀린 뒤에는 저장 봉에 빈칸이 있어 거래소로 간다 — 틀린 선을 그리지 않는다(`storedSparkline`).
 * 등락 금액 · 태그 판정은 도메인(`MarketSummary.ts`)이 한다 — 이 클래스는 조합만 한다.
 */
export class GetMarketSummary {
  private readonly sparklineCache = new Map<
    string,
    { at: number; closes: number[] }
  >();

  constructor(
    private readonly assets: MarketAssetRepository,
    private readonly exchange: ExchangeQuotePort,
    private readonly prices: Pick<PriceHistoryRepository, "timeframeClosesSince">,
    private readonly news: SymbolNewsPort,
    private readonly policy: MarketSummaryPolicy,
    private readonly now: () => number = () => Date.now()
  ) {}

  async execute(): Promise<MarketSummaryView> {
    const views = await this.assets.findViews(this.policy.symbols);
    const bySymbol = new Map(views.map((view) => [view.symbol.toUpperCase(), view]));
    // 설정 순서가 화면 순서다. 목록에 없는(상장 폐지 · 미수집) 심볼은 빠진다
    const ordered = this.policy.symbols
      .map((symbol) => bySymbol.get(symbol))
      .filter((view): view is MarketAssetView => view !== undefined);

    const [sparklines, breadth, headlines] = await Promise.all([
      this.sparklines(ordered),
      this.breadth(),
      this.headlines(this.policy.symbols[0]),
    ]);
    const items = ordered.map((view, index) =>
      this.toItem(view, sparklines[index] ?? null)
    );

    const featured =
      items[0] && items[0].symbol === this.policy.symbols[0] ? items[0] : null;
    return {
      featured,
      items: featured ? items.slice(1) : items,
      sparklineWindowMinutes: SUMMARY_SPARKLINE_WINDOW_MINUTES,
      breadth,
      headlines: headlines ?? [],
      degraded:
        breadth === null ||
        headlines === null ||
        sparklines.some((closes) => closes === null),
    };
  }

  private toItem(view: MarketAssetView, sparkline: number[] | null): MarketSummaryItem {
    return {
      symbol: view.symbol,
      koreanName: view.koreanName,
      logoUrl: view.logoUrl,
      currentPrice: view.currentPrice,
      change24h: view.change24h,
      change24hAmount: change24hAmountOf(view.currentPrice, view.change24h),
      tags: summaryTagsOf(view.change24h, this.policy),
      sparkline,
      high24h: view.high24h,
      low24h: view.low24h,
      tradeValue24h: view.tradeValue24h,
      priceUpdatedAt: view.priceUpdatedAt,
    };
  }

  /** 뉴스 조회는 DB 다. 중복을 합치려고 넉넉히 받아 자른다. 실패는 `null`(→ 빈 목록 + degraded) */
  private async headlines(symbol: string | undefined): Promise<SummaryHeadline[] | null> {
    if (!symbol) return [];
    try {
      const articles = await this.news.recent(symbol, SUMMARY_HEADLINE_COUNT * 3);
      return pickHeadlines(articles, SUMMARY_HEADLINE_COUNT).map((article) => ({
        id: article.id,
        title: article.title,
        url: article.url,
        source: article.source,
        publishedAt: article.publishedAt,
      }));
    } catch (error: any) {
      logger.warn("시장 요약 뉴스 조회 실패:", error?.message);
      return null;
    }
  }

  private async breadth(): Promise<MarketBreadth | null> {
    try {
      return await this.assets.breadth();
    } catch (error: any) {
      logger.warn("시장 요약 분위기 집계 실패:", error?.message);
      return null;
    }
  }

  /** 저장 봉이 빠짐없는 종목은 DB 로, 나머지만 거래소로. 저장 봉 조회가 실패하면 전부 거래소(예전 길) */
  private async sparklines(views: MarketAssetView[]): Promise<Array<number[] | null>> {
    const nowMs = this.now();
    const stepMs = SUMMARY_SPARKLINE.unit * 60 * 1000;
    const since = new Date(Math.floor(nowMs / stepMs) * stepMs - (SUMMARY_SPARKLINE.count - 1) * stepMs);
    const symbols = views.map((view) => view.symbol.toUpperCase());
    let bars = new Map<string, Array<{ timestamp: Date; close: number }>>();
    try {
      const rows = await this.prices.timeframeClosesSince(symbols, "crypto", "5m", since);
      bars = rows.reduce((acc, row) => {
        const list = acc.get(row.symbol) ?? [];
        list.push(row);
        return acc.set(row.symbol, list);
      }, new Map<string, Array<{ timestamp: Date; close: number }>>());
    } catch (error: any) {
      logger.warn("시장 요약 저장 봉 조회 실패 — 거래소로:", error?.message);
    }
    return Promise.all(
      views.map((view, index) => {
        const stored = storedSparkline(bars.get(symbols[index]!) ?? [], nowMs, {
          price: view.currentPrice,
          updatedAt: view.priceUpdatedAt,
        });
        return stored ?? this.sparkline(view.symbol);
      })
    );
  }

  /** 트랜잭션 밖에서 부른다(거래소 I/O). 실패는 `null` 로 — 요약 전체를 실패시키지 않는다. */
  private async sparkline(symbol: string): Promise<number[] | null> {
    const cached = this.sparklineCache.get(symbol);
    if (cached && this.now() - cached.at < SPARKLINE_TTL_MS) return cached.closes;

    try {
      const candles = await this.exchange.minuteCandles(
        symbol,
        SUMMARY_SPARKLINE.unit,
        SUMMARY_SPARKLINE.count
      );
      // 거래소는 최신이 앞이다 — 시간순으로 뒤집는다
      const closes = candles.map((candle) => candle.close).reverse();
      this.sparklineCache.set(symbol, { at: this.now(), closes });
      return closes;
    } catch (error: any) {
      logger.warn(`시장 요약 스파크라인 실패 ${symbol}:`, error?.message);
      // 오래된 캐시라도 있으면 그것을 쓴다 — 빈 차트보다 몇 분 전 모양이 낫다
      return cached?.closes ?? null;
    }
  }
}
