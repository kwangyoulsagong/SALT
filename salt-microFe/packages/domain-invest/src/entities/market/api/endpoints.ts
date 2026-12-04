import type { ChartTimeframeSpec } from "../model/chartTimeframes";
import { ChartPeriod, MarketOrder, MarketPeriod, MarketSort } from "../model/types";

/** 국내 주식 시세 목록 조회 조건 — 코인 `MarketOverviewParams` 의 필터를 그대로 쓴다 */
export interface KrOverviewQuery {
  limit: number;
  offset: number;
  sort?: MarketSort;
  order?: MarketOrder;
  period?: MarketPeriod;
}

/**
 * 시세 upstream 의 엔드포인트 경로.
 *
 * origin 은 `shared/config` 에 있고 **경로는 부르는 슬라이스가 갖는다** (FR-16).
 */
export const MARKET_ENDPOINTS = {
  overview: ({
    page,
    limit,
    sort,
    order,
    period,
    search,
  }: {
    page: number;
    limit: number;
    sort?: MarketSort | null;
    order?: MarketOrder | null;
    period?: MarketPeriod | null;
    search?: string | null;
  }) =>
    `/api/investment/market/overview?page=${page}&limit=${limit}` +
    `&sort=${sort ?? ""}` +
    `&order=${order ?? ""}` +
    `&period=${period ?? ""}` +
    `&search=${encodeURIComponent(search ?? "")}`,
  /**
   * 프리뷰 차트 — 5분봉 30개.
   *
   * `period` 가 **`miniute`(오타)였다** (`FE-REQ-010` FR-8). 서버가 `day` 가 아닌 값을
   * 전부 분봉으로 받아 줘서 **오타가 동작했고**, 그래서 아무도 고치지 않았다. 지금은
   * BFF 와 서버가 모르는 값을 422 로 거부한다 — **프론트가 먼저 배포되어야 한다.**
   */
  chartPreview: (symbol: string) =>
    `/api/investment/crypto/${symbol}/chart?period=${ChartPeriod.Minute}&unit=5&count=30`,
  /** 상세 분석 차트 — 기간 탭이 `period` · `unit` 을 고른다(`model/chartTimeframes.ts`) */
  chart: (symbol: string, spec: ChartTimeframeSpec, count: number) =>
    `/api/investment/crypto/${encodeURIComponent(symbol)}/chart` +
    `?period=${spec.period}&unit=${spec.unit}&count=${count}`,
  /**
   * 관심 목록은 **`/api/app/*` 뷰모델 경로**다 (`FE-REQ-012` 호출 배치).
   *
   * 다른 셋은 아직 서버 계약을 그대로 보는 프록시 경로(`/api/investment/*`)를 쓴다.
   * 같은 origin 이지만 뜻이 다르다 — `/api/app` 은 BFF 가 소유한 화면 계약이고
   * 프록시는 서버 도메인 계약이다. 남은 셋의 이관은 `FE-REQ-012` 의 일이다.
   */
  watchlist: () => `/api/app/watchlist`,
  /** 종목 뉴스도 `/api/app/*` 뷰모델 경로다. 카드가 쓰는 필드만 온다 */
  symbolNews: (symbol: string, limit: number) =>
    `/api/app/news?symbol=${encodeURIComponent(symbol)}&limit=${limit}`,
  /** 저장한 뉴스 목록 — 로그인 필요 · 최근 저장 순(`BFF-REQ-148`) */
  newsBookmarks: (page: number, limit: number) => `/api/app/news/bookmarks?page=${page}&limit=${limit}`,
  /** 기사 저장(POST) · 해제(DELETE) — 코인 기사 id(uuid)만(`BFF-REQ-148`) */
  newsBookmark: (id: string) => `/api/app/news/${encodeURIComponent(id)}/bookmark`,
  /** 시장 요약 띠 — BFF 뷰모델(`BFF-REQ-035`). 공개 경로다 */
  summary: () => `/api/app/market/summary`,
  /**
   * 종목 검색 — 코인 + 국내 한 검색(`FE-REQ-010` FR-71). 인증 필수(사용자별 `isTracked`). 검색어가 비면 추적 목록이 온다
   */
  search: (q: string, limit: number, assetType?: string) =>
    `/api/app/search?q=${encodeURIComponent(q)}&limit=${limit}` +
    (assetType ? `&assetType=${encodeURIComponent(assetType)}` : ""),
  /** 검색 모달 2단계(`FE-REQ-066` FR-8 · `BFF-REQ-054`) — 업종 · 지수 · 뉴스 묶음. 인증 필수(국내 칸은 소유자만 채워 온다) */
  searchGroups: (q: string) => `/api/app/search/groups?q=${encodeURIComponent(q)}`,
  /** 첫 화면 "지금 뜨는 업종" — 비소유자는 빈 목록(404 아님) */
  risingSectors: (limit: number) => `/api/app/search/rising-sectors?limit=${limit}`,
  /** 곁 칸 — 종목(같은 업종 · 함께 태그) 또는 업종(구성 종목) */
  searchRelated: (target: { assetType: string; symbol: string } | { sector: string }) =>
    `/api/app/search/related?${new URLSearchParams("sector" in target ? { sector: target.sector } : target).toString()}`,
  watchlistItem: (id: string) => `/api/app/watchlist/${encodeURIComponent(id)}`,
  /**
   * 국내 주식(F011 `FE-REQ-041`) — BFF 뷰모델 `BFF-REQ-040`. **전부 인증 필수 · 소유자 전용**(KRX 재배포 약관 —
   * 비회원 · 공개 응답에 국내 주식 시세 0건). 코드는 호출 전에 `isKrStockCode` 로 거른다
   */
  krSession: () => `/api/app/market/kr/session`,
  /** 정렬 · 순서 · 기간은 코인과 **같은 값**을 보낸다(`MarketSort` · `MarketOrder` · `MarketPeriod`) — 같은 필터 줄이 두 자산군을 고른다 */
  krOverview: ({ limit, offset, sort, order, period }: KrOverviewQuery) =>
    `/api/app/market/kr/overview?limit=${limit}&offset=${offset}` +
    `&sort=${sort ?? ""}&order=${order ?? ""}&period=${period ?? ""}`,
  krDetail: (code: string) => `/api/app/market/kr/${encodeURIComponent(code)}`,
  krChart: (code: string, period: string, count: number) =>
    `/api/app/market/kr/${encodeURIComponent(code)}/chart?period=${period}&count=${count}`,
  /** 국내 요약 띠 — 코인 요약과 같은 칸(`BFF-REQ-044`) */
  krSummary: () => `/api/app/market/kr/summary`,
  /** 상세 투자자 순매수 — 최근 `days` 거래일(최대 30) */
  krInvestors: (code: string, days: number) => `/api/app/market/kr/${encodeURIComponent(code)}/investors?days=${days}`,
  /** 상세 호가 10단계(슬라이스 6b) — 서버가 요청 시점에 받는다(10초 캐시) */
  krOrderbook: (code: string) => `/api/app/market/kr/${encodeURIComponent(code)}/orderbook`,
  /** 상세 오늘 소식 — 시황 · 공시 제목(F016 단계 B) */
  krNews: (code: string) => `/api/app/market/kr/${encodeURIComponent(code)}/news`,
  /** 상세 장중 수급 — 오늘 프로그램 매매 누적(F016 단계 B) */
  krIntradayFlows: (code: string) => `/api/app/market/kr/${encodeURIComponent(code)}/flows/intraday`,
  /** 오늘 왜 움직였나 — ① 분해 · ② 같은 날 사실(F016 단계 C) */
  krWhyMoved: (code: string) => `/api/app/market/kr/${encodeURIComponent(code)}/why-moved`,
  cryptoWhyMoved: (symbol: string) => `/api/app/market/${encodeURIComponent(symbol)}/why-moved`,
  /** 기사 본문 — 코인 원장 id · 국내 코드 + 일련번호(`BFF-REQ-053`) */
  coinNewsBody: (id: string) => `/api/app/news/${encodeURIComponent(id)}/body`,
  krNewsBody: (code: string, serial: string) =>
    `/api/app/market/kr/${encodeURIComponent(code)}/news/${encodeURIComponent(serial)}/body`,
} as const;
