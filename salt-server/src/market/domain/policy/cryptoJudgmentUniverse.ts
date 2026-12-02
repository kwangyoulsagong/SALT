/**
 * 코인 판단 대상 고정 유니버스(`SRV-REQ-068`) — 순수 규칙.
 *
 * 판단 원장(`judgment_ledger`)의 코인 표본이 관심 · 보유에만 걸려 있어 둘 다 비자 2026-11-20 뒤로 코인 행이 0 이었다.
 * 국내 주식이 시세 유니버스(`ResolveKrStockUniverse`)를 쓰듯 코인도 **사람의 목록과 무관한 고정 규칙**으로 고른다:
 *
 * - 후보 = 거래대금 상위(활성 · 거래대금 있음) 순서 그대로
 * - 일봉이 `minDailyBars` 미만인 종목은 뺀다 — `rule-ic@1` 의 "상장 60일이 지난 종목"과 같은 문턱(신규 상장 · 체결 전 종목이 표본을 흔들지 않게)
 * - 스테이블코인(`exclude` — 서버 설정 `CRYPTO_JUDGMENT_EXCLUDE`)은 뺀다 — 가격이 1달러에 묶여 단타 · 장기 판단 · 심리가 뜻이 없고
 *   (USDS 심리 15 "극단 공포", 2026-12-02) 라이브 IC 표본에 수익률 0 근처 잡음만 더한다. `rule-ic@1` 은 라이브 표본 유니버스를 정하지 않아 어긋나지 않는다.
 *   사람이 관심 · 보유로 넣은 종목은 부르는 쪽이 합치므로 그대로 판단된다
 * - 앞에서 `topN` 개
 *
 * 하루(UTC — 원장 `as_of_date` 와 같은 날짜) 안에서는 처음 고른 목록을 그대로 쓴다(`ResolveCryptoJudgmentUniverse`). 10분마다
 * 다시 고르면 장중 거래대금이 튄 종목이 그날 표본에 끼어든다 — 그날의 표본은 그날 첫 선택이다
 */
export interface CryptoJudgmentUniversePolicy {
  /** 0 이면 끔 — 관심 · 보유만 */
  topN: number;
  minDailyBars: number;
  /** 빼는 종목(대문자) — 스테이블코인 */
  exclude?: readonly string[];
}

/** 후보를 몇 배까지 더 읽나 — 일봉이 짧은 종목(신규 상장)이 상위에 몰려도 N 을 채우게 */
export const CRYPTO_UNIVERSE_CANDIDATE_FACTOR = 3;

export const selectCryptoJudgmentUniverse = (
  candidatesByTradeValue: readonly string[],
  dailyBars: ReadonlyMap<string, number>,
  policy: CryptoJudgmentUniversePolicy
): string[] => {
  if (policy.topN <= 0) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  const excluded = new Set((policy.exclude ?? []).map((s) => s.toUpperCase()));
  for (const raw of candidatesByTradeValue) {
    const symbol = raw.toUpperCase();
    if (seen.has(symbol)) continue;
    seen.add(symbol);
    if (excluded.has(symbol)) continue;
    if ((dailyBars.get(raw) ?? dailyBars.get(symbol) ?? 0) < policy.minDailyBars) continue;
    out.push(symbol);
    if (out.length >= policy.topN) break;
  }
  return out;
};

/** 원장 날짜와 같은 UTC 날짜 키 */
export const utcDayKey = (at: Date): string => at.toISOString().slice(0, 10);
