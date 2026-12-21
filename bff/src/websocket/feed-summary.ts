/**
 * 화면 시세 10분 요약(`BFF-REQ-157`) — 수집 모니터 W2 의 신호. 이 프로세스는 시세 나이를 어디에도 남기지 않아 업비트 소켓이
 * 조용히 죽어도 모니터는 "프로세스 살아 있음"만 봤다. 줄 모양을 바꾸면 `ops/collect-monitor/src/logtail.mjs` 의 `BFF 화면 시세 10분` 파서도 고친다
 */
export const SCREEN_SUMMARY_MS = 10 * 60_000;

export const screenSummaryLine = (feed: { clients: number; subscribed: number; lastPriceAt: number | null }, now: number): string => {
  const ago = feed.lastPriceAt == null ? "-" : `${Math.max(0, Math.round((now - feed.lastPriceAt) / 1000))}초 전`;
  return `📊 BFF 화면 시세 10분: 접속 ${feed.clients} · 구독 ${feed.subscribed} · 마지막 시세 ${ago}`;
};
