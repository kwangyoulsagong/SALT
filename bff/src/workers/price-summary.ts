/**
 * 시세 워커 10분 요약(`BFF-REQ-153`) — 수집 모니터 W1 의 정상 신호(`OPS-008`, 2026-12-18).
 *
 * 워커는 실패 줄만 남겼다. 그래서 모니터는 "실패 없음"과 "워커가 죽어 아무 줄도 없음"을 가를 수 없어 늘 `?` 였다.
 * 10분마다 한 줄을 남기고, 모니터는 이 줄이 20분 넘게 없으면 묵음으로 본다. 줄 모양을 바꾸면
 * `ops/collect-monitor/src/logtail.mjs` 의 `BFF 시세 10분` 파서도 같이 고친다.
 */
export interface PriceTally {
  flushes: number;
  watchlistFailures: number;
  holdingFailures: number;
}

export const emptyTally = (): PriceTally => ({ flushes: 0, watchlistFailures: 0, holdingFailures: 0 });

export interface PriceFeedState {
  subscribed: number;
  cached: number;
  /** 업비트 시세를 마지막으로 받은 시각(ms) — 아직 없으면 null */
  lastPriceAt: number | null;
}

/** 이보다 오래된 시세는 "지금 가격"이 아니다 — 307종목이면 초마다 온다 */
export const FEED_STALE_MS = 60_000;
export const isFreshFeed = (lastPriceAt: number | null, now: number): boolean => lastPriceAt != null && now - lastPriceAt <= FEED_STALE_MS;

export const SUMMARY_TAG = "📊 BFF 시세 10분";

export const summaryLine = (tally: PriceTally, feed: PriceFeedState, now: number): string => {
  const ago = feed.lastPriceAt == null ? "-" : `${Math.max(0, Math.round((now - feed.lastPriceAt) / 1000))}초 전`;
  return (
    `${SUMMARY_TAG}: 반영 ${tally.flushes} · 관심 실패 ${tally.watchlistFailures} · 보유 실패 ${tally.holdingFailures}` +
    ` · 구독 ${feed.subscribed} · 캐시 ${feed.cached} · 마지막 시세 ${ago}`
  );
};
