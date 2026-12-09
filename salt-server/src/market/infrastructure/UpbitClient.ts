import { logger } from "../../shared/config/logger";
import {
  createHttpClient,
  createRatePacer,
  isRetryableHttpError,
  withRetry,
} from "../../shared/infrastructure";
import { UnknownMarketSymbolError } from "../domain";
import type {
  Candle,
  DailyCandleView,
  ExchangeQuotePort,
  MarketListing,
  MinuteCandleView,
  OrderbookPressure,
  PriceTimeframe,
  Quote,
  Trade,
  TradeHistoryPort,
} from "../domain";

const UPBIT_API_URL = "https://api.upbit.com/v1";

const marketOf = (symbol: string) => `KRW-${symbol.toUpperCase()}`;

/**
 * 거래소 호출은 **타임아웃과 재시도 상한**을 갖는다 (`ddd-infrastructure.md` §6).
 *
 * 원문은 `axios.get` 을 직접 불렀다 — 타임아웃이 없어 거래소가 느려지면 요청이
 * 무한정 매달리고, 재시도가 없어 **부팅 직후 레이트리밋 한 번이 그 회차의 수집을
 * 통째로 날렸다**(`SRV-REQ-006` 체크리스트 §9-8 에 기록된 실제 증상이다).
 *
 * 재시도는 429·5xx·응답 없음(타임아웃)에만 건다. 4xx 는 몇 번을 걸어도 같은 답이다.
 * **전부 조회 전용 GET 이라** 두 번 도착해도 안전하다 — 이 클라이언트에는 주문·출금이 없다.
 */
const http = createHttpClient({ baseURL: UPBIT_API_URL, timeoutMs: 10_000 });

/**
 * 거래소 시세 API 는 **그룹별 초당 10건**을 IP 단위로 센다(캔들 그룹 · 그 외 조회).
 * 그 한도를 보내기 전에 지킨다 — 재시도는 이미 맞은 429 를 줍는 것이지 막는 것이 아니다.
 *
 * **한도를 같은 IP 의 예측 배치와 반씩 나눈다 — 서버 5 + 예측 5 = 10**(`SRV-REQ-256`). 한도는 IP 단위인데 둘 다 8건으로
 * 잡혀 5분 경계(서버 5분봉 수집 · 예측 장중 수집)에 합 16건이 몰렸고 장중 하루 수백 ~ 2천 번 429 재시도를 냈다(12-04 2,632번).
 * 남은 수 헤더(`Remaining-Req`)를 보고 쉬거나 간격을 넓히는 방식은 실측에서 429 를 거의 못 줄이고 3 ~ 4배 느려졌다 —
 * 쉰 뒤 제 속도로 나가 다시 부딪힌다. 합이 한도 이하면 겹쳐도 부딪히지 않는다. 짝 `salt-forecast` `upbit_requests_per_second`.
 * 5분 회차 정기 수집(종목 약 300 × 2건)은 약 2분.
 *
 * > **이 페이서가 없을 때** 캔들 수집은 심볼 10개를 동시에 던졌고(`CollectPriceHistory`)
 * > 기동 직후 1분 동안 429 가 985건 쌓였다. 수집 쪽 동시성을 줄이는 대신 여기서 막는
 * > 이유: 거래소를 부르는 유스케이스가 넷이고, 한도는 **프로세스 전체**의 것이다.
 */
const UPBIT_REQUESTS_PER_SECOND = 5;
const pacers = {
  candle: createRatePacer({ perSecond: UPBIT_REQUESTS_PER_SECOND }),
  default: createRatePacer({ perSecond: UPBIT_REQUESTS_PER_SECOND }),
};
const pacerFor = (path: string) =>
  path.startsWith("/candles/") ? pacers.candle : pacers.default;

/**
 * 줄 순서(작을수록 먼저) — **화면이 기다리는 조회가 수집보다 먼저 나간다**(`SRV-REQ-256`).
 * 초당 5건으로 나눈 뒤 수집이 도는 동안(5분 중 약 2분) 차트가 수집 요청 뒤에 서서 최대 약 1초를 기다렸다(실측).
 * 화면 요청은 드물어 수집을 굶기지 않는다 — 굶김 상한은 페이서의 `agingMs`(`pacer.ts`).
 * 화면 몫은 차트용 세 메서드(`dailyCandles` · `weeklyCandles` · `minuteCandles`)뿐 — 수집 · 백필은 `candlesByTimeframe`.
 * 그 경계는 `__tests__/upbitViewerPriority.test.ts` 가 호출처로 본다.
 */
export const UPBIT_PRIORITY = { viewer: 0, background: 1 } as const;
type UpbitPriority = (typeof UPBIT_PRIORITY)[keyof typeof UPBIT_PRIORITY];

const get = <T = any>(
  path: string,
  params?: Record<string, unknown>,
  priority: UpbitPriority = UPBIT_PRIORITY.background
): Promise<T> =>
  withRetry(
    // 재시도도 거래소에는 한 건이다 — 그래서 페이서가 재시도 **안쪽**에 있다
    () =>
      pacerFor(path).run(async () => {
        const response = await http.get(path, { params });
        return response.data as T;
      }, priority),
    {
      isRetryable: isRetryableHttpError,
      onRetry: (error, attempt, waitMs) =>
        logger.warn(
          `Upbit 재시도 ${attempt}회 — ${path} (${waitMs}ms 후): ${(error as Error).message}`
        ),
    }
  );

/** 여러 종목 티커 실패. `unknownMarket` — 거래소가 404(요청에 모르는 종목이 섞였다) */
export class UpbitTickerError extends Error {
  constructor(readonly unknownMarket: boolean) {
    super("Failed to fetch price from Upbit");
  }
}

/**
 * 여러 종목 티커 — **거래소가 내린 종목 하나가 묶음 전체를 막지 않는다**(`SRV-REQ-258`).
 *
 * 거래소는 요청에 모르는 종목이 하나만 섞여도 묶음 전체를 404 로 답한다. 상장 폐지는 6시간마다 도는 상장 목록 동기화
 * (`market-sync`)가 반영하는데, 그 사이 매분 시세 갱신이 첫 묶음에서 던져 활성 코인 전부의 시세가 멈췄다
 * (12-09 14:02 CPOOL — 305종목 · 다음 동기화까지 4시간). 404 면 상장 목록을 한 번 받아 모르는 종목을 빼고 한 번 더 부른다.
 * 모르는 종목이 없으면(404 의 다른 이유) 원래 오류 그대로 — 조용히 삼키지 않는다
 */
export const tickersSkippingUnknown = async <T>(
  symbols: string[],
  fetchTickers: (symbols: string[]) => Promise<T[]>,
  listedSymbols: () => Promise<string[]>
): Promise<T[]> => {
  try {
    return await fetchTickers(symbols);
  } catch (error) {
    if (!(error instanceof UpbitTickerError) || !error.unknownMarket || symbols.length < 2) throw error;
    const listed = new Set((await listedSymbols()).map((s) => s.toUpperCase()));
    const known = symbols.filter((s) => listed.has(s.toUpperCase()));
    if (known.length === symbols.length) throw error;
    logger.warn(
      `Upbit 티커 — 거래소가 모르는 종목을 빼고 다시 부른다: ${symbols.filter((s) => !listed.has(s.toUpperCase())).join(", ")}`
    );
    return known.length === 0 ? [] : fetchTickers(known);
  }
};

/** 체결 조회 한 페이지 — 거래소 상한. */
const TRADE_PAGE = 500;

const toTrade = (trade: any): Trade => ({
  side: trade.ask_bid === "bid" ? "buy" : "sell",
  price: trade.trade_price,
  volume: trade.trade_volume,
  tradedAt: new Date(trade.timestamp),
  sequentialId: Number(trade.sequential_id),
});

/** 분봉 단위 매핑. `ExchangeQuotePort` 의 타임프레임을 거래소 단위로 옮긴다. */
const MINUTE_UNIT: Record<Exclude<PriceTimeframe, "1d">, number> = {
  "5m": 5,
  "15m": 15,
  "1h": 60,
};

/**
 * Upbit 조회 클라이언트 — `ExchangeQuotePort` 구현.
 *
 * ## 거래소 필드 이름이 여기서 끝난다
 *
 * `trade_price` · `signed_change_rate` · `acc_trade_price_24h` 같은 이름은 이 파일 밖으로
 * 나가지 않는다. 원문에서는 `market-intelligence.service` 가 axios 를 직접 불러 같은 번역을
 * 한 벌 더 갖고 있었고, 그래서 **`volume24h` 가 한쪽은 체결 수량, 한쪽은 체결 대금**이었다.
 * 번역이 한 곳이면 그 어긋남이 성립하지 않는다.
 *
 * **조회 메서드만 있다.** 주문·출금 엔드포인트를 부르는 코드를 만들지 않는다
 * (`ddd-infrastructure.md` §6 · 전 영역 공통 수용 기준).
 *
 * > 이관하면서 **사용처가 0건인 메서드 넷을 옮기지 않았다** — `getAllMarkets`,
 * > `getBatchCandles`, `getCachedDailyCandles`, 그 캐시. 죽은 코드를 옮기면 다음 사람이
 * > 그것도 계약이라고 읽는다.
 */
export class UpbitClient implements ExchangeQuotePort, TradeHistoryPort {
  async currentPrice(symbol: string): Promise<Quote> {
    const tickers = await this.tickers([symbol], "Upbit API error:");

    // 거래소가 모르는 종목 — 요청이 틀린 것이라 404 다(서버 오류로 남기지 않는다)
    if (tickers.length === 0) throw new UnknownMarketSymbolError(symbol);

    return this.toQuote(tickers[0], symbol);
  }

  async currentPrices(symbols: string[]): Promise<Quote[]> {
    const tickers = await tickersSkippingUnknown(
      symbols,
      (batch) => this.tickers(batch, "Upbit ticker API error:"),
      async () => (await this.krwMarkets()).map((m) => m.symbol)
    );
    return tickers.map((ticker: any) => this.toQuote(ticker));
  }

  async dailyCandles(
    symbol: string,
    count: number
  ): Promise<DailyCandleView[]> {
    const candles = await this.rawDailyCandles(symbol, count, undefined, UPBIT_PRIORITY.viewer);
    return candles.map((candle: any) => ({
      date: candle.candle_date_time_kst,
      open: candle.opening_price,
      high: candle.high_price,
      low: candle.low_price,
      close: candle.trade_price,
      volume: candle.candle_acc_trade_volume,
    }));
  }

  async weeklyCandles(
    symbol: string,
    count: number
  ): Promise<DailyCandleView[]> {
    const candles = await this.rawWeeklyCandles(symbol, count, UPBIT_PRIORITY.viewer);
    return candles.map((candle: any) => ({
      date: candle.candle_date_time_kst,
      open: candle.opening_price,
      high: candle.high_price,
      low: candle.low_price,
      close: candle.trade_price,
      volume: candle.candle_acc_trade_volume,
    }));
  }

  async minuteCandles(
    symbol: string,
    unit: number,
    count: number
  ): Promise<MinuteCandleView[]> {
    const candles = await this.rawMinuteCandles(symbol, unit, count, undefined, UPBIT_PRIORITY.viewer);
    return candles.map((candle: any) => ({
      timestamp: candle.candle_date_time_kst,
      open: candle.opening_price,
      high: candle.high_price,
      low: candle.low_price,
      close: candle.trade_price,
      volume: candle.candle_acc_trade_volume,
    }));
  }

  async dailyTradeValues(symbol: string, count: number): Promise<number[]> {
    const candles = await this.rawDailyCandles(symbol, count);
    return candles.map((candle: any) => candle.candle_acc_trade_price);
  }

  /**
   * 저장용 캔들.
   *
   * 거래소는 일봉에 `candle_date_time_kst`(KST 문자열)를, 분봉에 같은 필드를 준다.
   * **`+09:00` 을 붙여 파싱하는 규칙이 여기 한 곳**이다 — 원문에서는 워커가 들고 있었고
   * `timestamp ?? date` 로 두 모양을 런타임에 구분했다.
   */
  async candlesByTimeframe(
    symbol: string,
    timeframe: PriceTimeframe,
    count: number,
    before?: Date
  ): Promise<Candle[]> {
    const raw =
      timeframe === "1d"
        ? await this.rawDailyCandles(symbol, count, before)
        : await this.rawMinuteCandles(
            symbol,
            MINUTE_UNIT[timeframe],
            count,
            before
          );

    return raw
      .map((candle: any): Candle | null => {
        const kst = candle.candle_date_time_kst;
        if (!kst) return null;
        return {
          open: candle.opening_price,
          high: candle.high_price,
          low: candle.low_price,
          close: candle.trade_price,
          volume: candle.candle_acc_trade_volume ?? null,
          timestamp: new Date(`${kst}+09:00`),
        };
      })
      .filter((candle: Candle | null): candle is Candle => candle !== null);
  }

  async krwMarkets(): Promise<MarketListing[]> {
    try {
      const markets = await get<any[]>("/market/all");
      return markets
        .filter((m: any) => m.market.startsWith("KRW-"))
        .map((m: any) => ({
          market: m.market,
          symbol: m.market.replace("KRW-", ""),
          koreanName: m.korean_name,
          englishName: m.english_name,
        }));
    } catch (error: any) {
      logger.error("Upbit markets API error:", error.message);
      throw new Error("Failed to fetch markets from Upbit");
    }
  }

  async recentTrades(symbol: string, count: number): Promise<Trade[]> {
    const trades = await get<any[]>("/trades/ticks", {
      market: marketOf(symbol),
      count,
    });

    return trades.map(toTrade);
  }

  /**
   * `since` 이후 체결을 최신부터 거꾸로 — `cursor`(sequential_id)로 페이지를 넘긴다(한 번 500건).
   * 거래소 문서상 한 호출은 **하루 안**만 본다(`days_ago` 없이 오늘). 자정 직후 어제 체결은 다음 회차가
   * 잇지 못한다 — 5분 주기라 그 틈은 자정 전후 5분이다.
   */
  async tradesSince(
    symbol: string,
    since: Date,
    maxPages: number
  ): Promise<{ trades: Trade[]; truncated: boolean }> {
    const out: Trade[] = [];
    let cursor: number | undefined;
    for (let page = 0; page < maxPages; page++) {
      const rows = await get<any[]>("/trades/ticks", {
        market: marketOf(symbol),
        count: TRADE_PAGE,
        ...(cursor === undefined ? {} : { cursor }),
      });
      if (!rows.length) return { trades: out, truncated: false };
      const trades = rows.map(toTrade);
      for (const trade of trades) {
        if (trade.tradedAt > since) out.push(trade);
      }
      const oldest = trades[trades.length - 1];
      if (oldest.tradedAt <= since || rows.length < TRADE_PAGE) {
        return { trades: out, truncated: false };
      }
      cursor = oldest.sequentialId;
    }
    return { trades: out, truncated: true };
  }

  async orderbookPressure(symbol: string): Promise<OrderbookPressure> {
    const orderbooks = await get<any[]>("/orderbook", {
      markets: marketOf(symbol),
    });

    const units = orderbooks[0].orderbook_units;

    return {
      bids: units.reduce((sum: number, u: any) => sum + u.bid_size, 0),
      asks: units.reduce((sum: number, u: any) => sum + u.ask_size, 0),
    };
  }

  private async tickers(symbols: string[], logPrefix: string) {
    try {
      return (await get("/ticker", {
        markets: symbols.map(marketOf).join(","),
      })) ?? [];
    } catch (error: any) {
      // 단건 조회의 404(`Code not found`)는 모르는 종목이다 — 빈 목록으로 돌려 부르는 쪽이 404 로 옮긴다.
      // 여러 종목 조회는 하나만 틀려도 전체가 404 라 어느 종목인지 여기선 모른다 — `UpbitTickerError(true)` 로 올려
      // `tickersSkippingUnknown` 이 상장 목록으로 가려 다시 부른다(`SRV-REQ-258`)
      if (error.response?.status === 404 && symbols.length === 1) return [];
      logger.error(logPrefix, error.message);
      throw new UpbitTickerError(error.response?.status === 404);
    }
  }

  /**
   * `symbol` 을 주면 그 값을 그대로 돌려준다.
   *
   * 단건 조회(`currentPrice`)의 원문 응답이 **요청에 쓴 심볼 문자열 그대로**였고
   * (대문자 정규화를 하지 않았다) 목록 조회는 `market` 에서 잘라 썼다. 두 응답이
   * 달랐던 것을 그대로 유지한다 — 정규화는 계약 변경이다.
   */
  /*
   * 필드 이름의 `24h` 는 창이 아니다(이름은 계약이라 그대로, `SRV-REQ-061`): 업비트 시세는
   * `signed_change_rate` · `high_price` · `low_price` = **당일**(한국 시각 오전 9시에 넘어감) — 전일 종가 대비 · 당일 고저,
   * `acc_trade_volume_24h` · `acc_trade_price_24h` 만 진짜 24시간 누적이다. 화면 · 프롬프트 이름표는 이 표를 따른다
   */
  private toQuote(ticker: any, symbol?: string): Quote {
    return {
      symbol: symbol ?? ticker.market.replace("KRW-", ""),
      market: ticker.market,
      currentPrice: ticker.trade_price,
      change24h: ticker.signed_change_rate * 100,
      high24h: ticker.high_price,
      low24h: ticker.low_price,
      volume24h: ticker.acc_trade_volume_24h,
      tradeValue24h: ticker.acc_trade_price_24h,
      timestamp: new Date(ticker.timestamp),
    };
  }

  /** `before` 는 거래소의 `to`(그 시각 **미만**, UTC ISO)다. */
  private async rawDailyCandles(
    symbol: string,
    count: number,
    before?: Date,
    priority: UpbitPriority = UPBIT_PRIORITY.background
  ) {
    try {
      return await get(
        "/candles/days",
        { market: marketOf(symbol), count, ...(before ? { to: before.toISOString() } : {}) },
        priority
      );
    } catch (error: any) {
      // 거래소가 모르는 종목(`404 Code not found`) — 캔들은 언제나 한 종목이라 그대로 404 로 옮긴다(현재가와 같다)
      if (error.response?.status === 404) throw new UnknownMarketSymbolError(symbol);
      logger.error("Upbit candles API error:", error.message);
      throw new Error("Failed to fetch chart data from Upbit");
    }
  }

  private async rawWeeklyCandles(symbol: string, count: number, priority: UpbitPriority) {
    try {
      return await get("/candles/weeks", { market: marketOf(symbol), count }, priority);
    } catch (error: any) {
      if (error.response?.status === 404) throw new UnknownMarketSymbolError(symbol);
      logger.error("Upbit week candles API error:", error.message);
      throw new Error("Failed to fetch week chart data from Upbit");
    }
  }

  private async rawMinuteCandles(
    symbol: string,
    unit: number,
    count: number,
    before?: Date,
    priority: UpbitPriority = UPBIT_PRIORITY.background
  ) {
    try {
      return await get(
        `/candles/minutes/${unit}`,
        { market: marketOf(symbol), count, ...(before ? { to: before.toISOString() } : {}) },
        priority
      );
    } catch (error: any) {
      if (error.response?.status === 404) throw new UnknownMarketSymbolError(symbol);
      logger.error("Upbit minute candles API error:", error.message);
      throw new Error("Failed to fetch minute chart data from Upbit");
    }
  }
}
