import type { MarketApi } from "../../market/application/api";
import type { PortfolioApi } from "../../portfolio/application/api";
import type { TrackedAssetProbe } from "../domain";

/**
 * `market` + `portfolio` → `coach` ACL. 추적 자산 = 관심 종목 ∪ 보유 (감사 문서 D8 · B25) ∪ 코인 판단 유니버스 ∪ 국내 주식 유니버스.
 *
 * 국내 주식은 **시세를 모으는 유니버스 전체**(보유 → 관심 → 시총 상위, F011 슬라이스 4) — 재료(시세 · 일봉 · 지표)가 그 종목들에만
 * 있고, 장기 판단은 종목당 30일에 1표본이라 관심 · 보유만 보면 판단 유형별 표본 20 이 몇 년 걸린다. 국내 주식이 꺼져 있으면 빈 목록이다.
 *
 * 코인도 같은 이유로 **고정 유니버스**(거래대금 상위 N · 일봉 문턱, `SRV-REQ-068`)를 더한다. 관심 · 보유만 보던 때 둘이 비자
 * 판단 원장 코인 행이 2026-11-20 뒤로 0 이었다(라이브 IC 표본 끊김). 유니버스 조회가 실패하면 관심 · 보유 · 국내로 이어 간다 —
 * 원장 · 스냅샷 회차 전체를 세우지 않는다
 */
export class TrackedAssetAdapter implements TrackedAssetProbe {
  constructor(
    private readonly market: MarketApi,
    private readonly portfolio: PortfolioApi
  ) {}

  async listTrackedSymbols(): Promise<string[]> {
    const [watched, held, crypto, kr] = await Promise.all([
      this.market.watchedSymbols(),
      this.portfolio.heldSymbols("crypto"),
      this.market.cryptoJudgmentUniverse().catch(() => [] as string[]),
      this.market.krJudgmentUniverse(),
    ]);

    return Array.from(
      new Set([...watched, ...held, ...crypto, ...kr].map((symbol) => symbol.toUpperCase()))
    ).sort();
  }
}
