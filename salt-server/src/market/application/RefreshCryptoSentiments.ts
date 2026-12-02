import { logger } from "../../shared/config/logger";
import {
  SENTIMENT_AVG_VOLUME_DAYS,
  sentimentFreshSince,
  sentimentInputsUsable,
  sentimentRecordOf,
  type ExchangeQuotePort,
  type FearGreedPort,
  type MarketAssetRepository,
  type SentimentRecord,
  type SentimentRepository,
  type WatchlistRepository,
} from "../domain";

export interface SentimentRefreshResult {
  targets: number;
  saved: number;
  /** 시세가 없거나 오래됨 · 점수를 낼 수 없는 입력(체결 전 · 일봉 없음) */
  skipped: string[];
  /** 일봉 거래대금 조회 실패 — 그 종목만 이 회차에서 빠진다 */
  failed: string[];
  fearGreed: number | null;
}

export interface RefreshCryptoSentimentsDeps {
  universe: () => Promise<string[]>;
  heldCrypto: () => Promise<string[]>;
  watchlist: Pick<WatchlistRepository, "distinctSymbols">;
  assets: Pick<MarketAssetRepository, "findSentimentQuotes">;
  exchange: Pick<ExchangeQuotePort, "dailyTradeValues">;
  fearGreed: FearGreedPort;
  sentiments: Pick<SentimentRepository, "saveMany">;
  /** 늘 계산할 종목 — 국면 기준(BTC). 유니버스가 실패해도 국면 재료는 남게 */
  pinned: readonly string[];
  /** 판단이 쓰는 최대 나이와 같은 값 — 이보다 오래된 저장 시세로는 계산하지 않는다 */
  maxAgeMs: number;
  now?: () => Date;
}

/**
 * 코인 시장 심리 정기 계산(`SRV-REQ-069`) — 판단 대상(유니버스 ∪ 관심 ∪ 보유 ∪ 국면 기준)마다 한 행.
 *
 * 심리를 쓰는 곳(단타 판단 · 원장 재료 · 국면 · 해설 사실)은 저장된 값만 읽는데, 쓰는 곳은 화면이 더 부르지 않는 대시보드 요청
 * 하나뿐이라 2026-11-16 XRP 한 행에서 멈춰 있었다. 그래서 단타 판단은 늘 `missing: sentiment` 였고 국면 · 해설은 보름 지난 값을 썼다.
 *
 * - 시세는 저장 값(`market_assets` — 매분 거래소 시세 그대로)을 쓴다. 거래소는 종목마다 **일봉 거래대금 한 번**(7개)만 — 저장 일봉에는
 *   거래대금 열이 없고, 종가 × 수량으로 대신하면 원문 점수와 달라진다. 페이서 안에서 **차례로**(프로세스 한도를 다른 수집과 나눈다)
 * - 공포탐욕은 회차에 한 번. 실패하면 나머지 셋으로(요청 시 계산과 같다)
 * - 점수는 요청 시 계산과 **같은 함수**(`sentimentRecordOf`). 저장은 회차 끝에 한 문장
 * - 오래된 시세 · 점수를 낼 수 없는 입력(체결 전 0 가격 · 일봉 없음)은 건너뛴다 — 0 나누기 · NaN 을 저장하지 않는다
 */
export class RefreshCryptoSentiments {
  constructor(private readonly deps: RefreshCryptoSentimentsDeps) {}

  async execute(): Promise<SentimentRefreshResult> {
    const now = this.deps.now?.() ?? new Date();
    const [universe, held, watched] = await Promise.all([
      this.deps.universe().catch((error: unknown) => {
        logger.warn(`심리 정기 계산 — 유니버스 조회 실패, 관심 · 보유 · 고정만: ${(error as Error).message}`);
        return [] as string[];
      }),
      this.deps.heldCrypto().catch(() => [] as string[]),
      this.deps.watchlist.distinctSymbols("crypto").catch(() => [] as string[]),
    ]);
    const targets = [...new Set([...this.deps.pinned, ...universe, ...watched, ...held].map((s) => s.toUpperCase()))];
    const result: SentimentRefreshResult = { targets: targets.length, saved: 0, skipped: [], failed: [], fearGreed: null };
    if (targets.length === 0) return result;

    const [quotes, fearGreed] = await Promise.all([
      this.deps.assets.findSentimentQuotes(targets),
      this.deps.fearGreed.current(),
    ]);
    result.fearGreed = fearGreed?.value ?? null;
    const freshSince = sentimentFreshSince(now, this.deps.maxAgeMs).getTime();
    const bySymbol = new Map(quotes.map((q) => [q.symbol.toUpperCase(), q]));

    const records: SentimentRecord[] = [];
    for (const symbol of targets) {
      const quote = bySymbol.get(symbol);
      if (!quote?.priceUpdatedAt || quote.priceUpdatedAt.getTime() < freshSince || !quote.currentPrice) {
        result.skipped.push(symbol);
        continue;
      }
      let dailyTradeValues: number[];
      try {
        dailyTradeValues = await this.deps.exchange.dailyTradeValues(symbol, SENTIMENT_AVG_VOLUME_DAYS);
      } catch (error) {
        logger.warn(`심리 정기 계산 — ${symbol} 일봉 거래대금 실패: ${(error as Error).message}`);
        result.failed.push(symbol);
        continue;
      }
      const input = {
        currentPrice: quote.currentPrice,
        change24h: quote.change24h ?? Number.NaN,
        high24h: quote.high24h ?? Number.NaN,
        low24h: quote.low24h ?? Number.NaN,
        tradeValue24h: quote.tradeValue24h ?? Number.NaN,
        dailyTradeValues,
        fearGreed: fearGreed?.value,
      };
      if (!sentimentInputsUsable(input)) {
        result.skipped.push(symbol);
        continue;
      }
      records.push(sentimentRecordOf(symbol, input).record);
    }

    result.saved = await this.deps.sentiments.saveMany(records);
    return result;
  }
}
