/** 시세 슬라이스가 소유하는 쿼리 키. 슬라이스 밖에서 만들지 않는다. */
export const marketQueryKeys = {
  overview: ["MarketOverview"] as const,
  chartPreview: ["MarketChartPreview"] as const,
  /** 상세 분석 차트. 프리뷰와 캔들 수 · 기간이 달라 캐시를 나눈다 */
  chart: ["MarketChart"] as const,
  /**
   * 관심 목록. **실시간 탭의 별과 관심 종목 탭이 이 키 하나를 같이 본다** —
   * 그래서 한쪽에서 추가/제거하면 다른 쪽이 따라 바뀐다 (`FE-REQ-010` FR-34).
   * 동기화 코드를 따로 쓰지 않는 것이 목적이다.
   */
  watchlist: ["MarketWatchlist"] as const,
  symbolNews: ["MarketSymbolNews"] as const,
  /**
   * 저장한 뉴스 — 목록 쪽들과 저장한 기사 id 모음이 이 뿌리 아래에 있다. 저장 · 해제 뒤 뿌리 하나를 무효화하면 둘이 같이 바뀐다(`FE-REQ-428`).
   * 사용자별이라 로그아웃 때 `queryClient.clear()` 가 지운다
   */
  newsBookmarks: ["MarketNewsBookmarks"] as const,
  /**
   * 종목 검색. 별을 누르면 관심 목록과 **함께** 무효화한다 — 결과의 `isTracked` 가 같이 바뀐다(`FE-REQ-011` FR-6).
   * 사용자별 판정이라 로그아웃 때 `queryClient.clear()` 가 지운다
   */
  search: ["MarketAssetSearch"] as const,
  searchGroups: ["MarketSearchGroups"] as const,
  risingSectors: ["MarketRisingSectors"] as const,
  searchRelated: ["MarketSearchRelated"] as const,
  /** 시장 요약 띠. 서버가 종목을 정하므로 파라미터가 없다 */
  summary: ["MarketSummary"] as const,
  /** 국내 주식(F011). 응답이 사용자(소유자 판정)에 걸려 있다 — 로그아웃 때 `queryClient.clear()` 가 지운다 */
  krSession: ["KrStockSession"] as const,
  krOverview: ["KrStockOverview"] as const,
  krDetail: ["KrStockDetail"] as const,
  krChart: ["KrStockChart"] as const,
  krSummary: ["KrMarketSummary"] as const,
  krInvestors: ["KrStockInvestors"] as const,
  krOrderbook: ["KrStockOrderbook"] as const,
  krNews: ["KrStockNews"] as const,
  krIntradayFlows: ["KrStockIntradayFlows"] as const,
  krWhyMoved: ["KrStockWhyMoved"] as const,
  cryptoWhyMoved: ["CryptoWhyMoved"] as const,
  /** 기사 본문 — 기사 하나에 한 번(서버가 캐시) */
  articleBody: ["ArticleBody"] as const,
} as const;
