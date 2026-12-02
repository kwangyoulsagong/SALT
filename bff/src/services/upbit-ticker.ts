/**
 * 업비트 티커 → 화면 · 캐시 · DB 갱신용 시세 한 건(`BFF-REQ-058`). 순수 함수.
 *
 * 거래 시작 전 신규 상장 종목은 티커의 가격 칸이 비어(`null`) 온다. 그대로 캐시에 넣으면 5초마다 서버
 * `/investment/internal/update-prices` 묶음 전체가 `Decimal(null)` 로 500 이 났다(2026-12-02 15:06 RITUAL 상장).
 * 불변식: **가격 · 등락률이 유한한 수이고 가격 > 0 인 티커만 시세가 된다.** 아니면 null — 캐시 · 송신 · 봉 갱신을 모두 건너뛴다.
 * 금액은 계산하지 않는다 — 거래소 값을 옮기기만 한다(등락률은 비율 → 퍼센트 단위만 바꾼다).
 */
export interface TickerInput {
  code: string;
  trade_price: unknown;
  signed_change_rate: unknown;
  signed_change_price: unknown;
  timestamp: unknown;
}

export interface CryptoPrice {
  assetType: "crypto";
  symbol: string;
  currentPrice: number;
  change24h: number;
  change24hAmount: number | null;
  timestamp: Date;
}

const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export const toCryptoPrice = (t: TickerInput): CryptoPrice | null => {
  if (!finite(t.trade_price) || t.trade_price <= 0 || !finite(t.signed_change_rate)) return null;
  const ts = finite(t.timestamp) ? new Date(t.timestamp) : new Date(NaN);
  if (Number.isNaN(ts.getTime())) return null;
  return {
    assetType: "crypto",
    symbol: t.code.replace("KRW-", ""),
    currentPrice: t.trade_price,
    change24h: t.signed_change_rate * 100,
    change24hAmount: finite(t.signed_change_price) ? t.signed_change_price : null,
    timestamp: ts,
  };
};

/** 캐시에 이미 들어간 값도 보내기 전에 한 번 더 거른다(옛 프로세스가 넣은 값 · 다른 경로) */
export const isSendablePrice = (p: { currentPrice?: unknown; change24h?: unknown }): boolean =>
  finite(p.currentPrice) && (p.currentPrice as number) > 0 && finite(p.change24h);
