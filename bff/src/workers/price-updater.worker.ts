import { upbitWSService } from "../services/upbit-ws.service";
import { backendApi } from "../services/backend-api.service";
import { connectionManager } from "../websocket/managers/connection.manager";
import { logger } from "../config/logger";
import { isSendablePrice } from "../services/upbit-ticker";
import { emptyTally, isFreshFeed, summaryLine } from "./price-summary";

const SUMMARY_MS = 10 * 60 * 1000;

class PriceUpdaterWorker {
  private updateInterval: NodeJS.Timeout | null = null;
  private subscriptionCheckInterval: NodeJS.Timeout | null = null;
  private summaryInterval: NodeJS.Timeout | null = null;
  private tally = emptyTally();

  async start() {
    logger.info("🔄 Price Updater Worker started");

    // 1. 초기 심볼 구독
    await this.updateSubscriptions();

    // 2. 10초마다 구독 심볼 업데이트
    this.subscriptionCheckInterval = setInterval(() => {
      this.updateSubscriptions();
    }, 10000);

    // 3. 5초마다 DB에 가격 업데이트
    this.updateInterval = setInterval(() => {
      this.updateDatabase();
    }, 5000);

    // 4. 10분마다 요약 한 줄 — 수집 모니터 W1 의 정상 신호(OPS-008)
    this.summaryInterval = setInterval(() => this.logSummary(), SUMMARY_MS);

    logger.info("✅ Price Updater Worker running");
  }

  /**
   * 구독 심볼 업데이트
   *
   * **화면이 요청한 심볼은 서버 상태와 무관하게 구독한다.** 원래는 서버 조회 둘
   * (관심 목록 · 마켓 전체)을 같은 `try` 안에서 기다려서, 서버가 꺼져 있거나 느리면
   * 화면이 명시적으로 요청한 심볼까지 Upbit 에 구독되지 않았다 — 시세 WS 가 **에러
   * 없이 0건**을 보냈다. 서버 목록은 합집합을 넓히는 보조이고, 실패하면 빠진다.
   */
  public async updateSubscriptions() {
    // 1) 화면(프론트)에서 실시간 구독 중인 심볼
    const clientSymbols = connectionManager.getAllSubscribedSymbols();

    // 2) 관심 목록 · 3) 마켓 전체 — 서버 조회. 하나가 실패해도 나머지로 간다
    const [watchlist, market] = await Promise.allSettled([
      backendApi.getWatchlistSymbols(),
      backendApi.getMarketSymbols(),
    ]);
    const fromServer = (result: PromiseSettledResult<string[]>, label: string) => {
      if (result.status === "fulfilled") return result.value;
      logger.warn(`구독 목록 조회 실패 (${label}) — 화면 요청 심볼만 구독한다`, result.reason?.message);
      return [];
    };

    // 4) 합집합 (중복 제거)
    const allSymbols = Array.from(
      new Set([
        ...clientSymbols,
        ...fromServer(watchlist, "관심 목록"),
        ...fromServer(market, "마켓 전체"),
      ])
    );

    if (allSymbols.length === 0) {
      logger.debug("No symbols to subscribe");
      return;
    }

    // 5) 이미 구독 중인 것 제외하고 새로운 것만 Upbit subscribe
    const currentlySubscribed = new Set(upbitWSService.getSubscribedSymbols());
    const newSymbols = allSymbols.filter((s) => !currentlySubscribed.has(s));

    if (newSymbols.length > 0) {
      upbitWSService.subscribe(newSymbols);
      logger.info(`Added ${newSymbols.length} new symbols to subscription`);
    }
  }

  /**
   * DB에 가격 업데이트
   */
  private async updateDatabase() {
    try {
      const priceCache = upbitWSService.getPriceCache();

      if (priceCache.size === 0) {
        return;
      }
      // 묵은 캐시는 보내지 않는다 — 지난 가격을 "지금"으로 덮는다. 반영 0 이 요약에 남아 모니터 W1 이 멈춤으로 본다(BFF-REQ-155)
      if (!isFreshFeed(upbitWSService.getLastPriceAt(), Date.now())) return;

      // 캐시에서 가격 데이터 추출
      // 보내기 전에 한 번 더 — 유한한 가격만(한 건이 서버 묶음 전체를 500 으로 만들었다, BFF-REQ-058)
      const priceData = Array.from(priceCache.values()).filter(isSendablePrice).map((data) => ({
        symbol: data.symbol,
        currentPrice: data.currentPrice,
        priceChange24h: data.change24h,
      }));
      if (priceData.length === 0) return;

      /**
       * 관심 목록과 **보유 평가** 둘 다에 보낸다.
       *
       * 보유 쪽은 원래 아무도 부르지 않아서 평가금액이 생성 이후 0 으로 굳어 있었다.
       * 하나가 실패해도 다른 하나는 반영되어야 하므로 `allSettled` 다 — 둘은 서로
       * 독립이고, 관심 목록 갱신이 막혔다고 보유 평가까지 멈출 이유가 없다.
       */
      const results = await Promise.allSettled([
        backendApi.updateWatchlistPrices(priceData),
        backendApi.updateHoldingPrices(priceData),
      ]);

      this.tally.flushes += 1;
      results.forEach((result, index) => {
        if (result.status === "rejected") {
          if (index === 0) this.tally.watchlistFailures += 1;
          else this.tally.holdingFailures += 1;
          logger.error(
            `${index === 0 ? "관심 목록" : "보유 평가"} 시세 반영 실패`,
            result.reason?.message
          );
        }
      });

      logger.debug(`Updated ${priceData.length} prices in database`);
    } catch (error) {
      logger.error("Failed to update database:", error);
    }
  }

  private logSummary() {
    logger.info(
      summaryLine(
        this.tally,
        {
          subscribed: upbitWSService.getSubscribedSymbols().length,
          cached: upbitWSService.getPriceCache().size,
          lastPriceAt: upbitWSService.getLastPriceAt(),
        },
        Date.now(),
      ),
    );
    this.tally = emptyTally();
  }

  /**
   * Worker 중지
   */
  stop() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }
    if (this.subscriptionCheckInterval) {
      clearInterval(this.subscriptionCheckInterval);
    }
    if (this.summaryInterval) {
      clearInterval(this.summaryInterval);
    }
    upbitWSService.close();
    logger.info("Price Updater Worker stopped");
  }
}

const worker = new PriceUpdaterWorker();

if (require.main === module) {
  worker.start();

  process.on("SIGTERM", () => {
    logger.info("SIGTERM: Stopping worker");
    worker.stop();
    process.exit(0);
  });

  process.on("SIGINT", () => {
    logger.info("SIGINT: Stopping worker");
    worker.stop();
    process.exit(0);
  });
}

export { worker };
