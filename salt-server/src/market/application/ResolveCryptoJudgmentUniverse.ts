import { logger } from "../../shared/config/logger";
import {
  CRYPTO_UNIVERSE_CANDIDATE_FACTOR,
  selectCryptoJudgmentUniverse,
  utcDayKey,
  type CryptoJudgmentUniversePolicy,
  type MarketAssetRepository,
  type PriceHistoryRepository,
} from "../domain";

/**
 * 코인 판단 대상 고정 유니버스(`SRV-REQ-068`) — 거래대금 상위 N(일봉 문턱 이상). 규칙은 `domain/policy/cryptoJudgmentUniverse`.
 *
 * **그날(UTC) 처음 고른 목록을 그날 내내 준다**(프로세스 메모리). 판단 원장 · 스냅샷 · 심리 · 대형 체결이 10분 ~ 1시간마다 부르는데
 * 부를 때마다 다시 고르면 장중 순위가 바뀐 종목이 그날 표본에 섞인다. 재기동하면 그 자리에서 다시 고른다(같은 날 원장 행은
 * 유일 키라 겹치지 않는다). 빈 선택은 굳히지 않는다. 고르기가 실패하면 빈 목록 대신 **전날 목록**을 준다 — 없으면 던져 부르는 쪽 회차가 그 단계만 건너뛴다
 */
export class ResolveCryptoJudgmentUniverse {
  private cached: { day: string; symbols: string[] } | null = null;

  constructor(
    private readonly assets: Pick<MarketAssetRepository, "topByTradeValue">,
    private readonly prices: Pick<PriceHistoryRepository, "candleCounts">,
    private readonly policy: CryptoJudgmentUniversePolicy,
    private readonly now: () => Date = () => new Date()
  ) {}

  async execute(): Promise<string[]> {
    if (this.policy.topN <= 0) return [];
    const day = utcDayKey(this.now());
    if (this.cached?.day === day) return this.cached.symbols;
    try {
      const candidates = await this.assets.topByTradeValue("crypto", this.policy.topN * CRYPTO_UNIVERSE_CANDIDATE_FACTOR);
      const bars = await this.prices.candleCounts(candidates, "1d");
      const symbols = selectCryptoJudgmentUniverse(candidates, bars, this.policy);
      // 빈 선택(기동 직후 시세 · 일봉이 아직 없음)은 그날로 굳히지 않는다 — 다음 호출이 다시 고른다
      if (symbols.length > 0) this.cached = { day, symbols };
      logger.info(`🪙 코인 판단 유니버스 ${day}: ${symbols.length}종목 (후보 ${candidates.length})`);
      return symbols;
    } catch (error) {
      if (this.cached) {
        logger.warn(`코인 판단 유니버스 — 고르기 실패, ${this.cached.day} 목록을 쓴다: ${(error as Error).message}`);
        return this.cached.symbols;
      }
      throw error;
    }
  }
}
