import {
  toMarketSummaryViewModel,
  type MarketSummaryVM,
  type ServerMarketSummary,
} from "./market-summary.viewmodel";
import { backendApi } from "./backend-api.service";

class MarketOverviewService {
  /**
   * 서버 응답을 **그대로** 넘긴다.
   *
   * 원래는 `upbitWSService.getPriceCache()` 로 현재가·변동률을 덧씌웠다. 그 캐시는 **이
   * 프로세스(REST)에서 늘 비어 있었다** — Upbit 구독은 워커 프로세스만 하고, REST 는
   * 연결만 열고 구독하지 않는다. 2026-09-21 실측: 100행 중 덧씌워진 행 0 (히트율 0%).
   * 화면은 첫 WS 틱에 어차피 값을 덮어쓰므로 살리지 않고 걷어냈다
   * (`BFF-REQ-010` FR-4 · FR-40 — 새 캐시를 만들지 않는다).
   *
   * 덧씌우기가 남아 있었으면 `periodChange`(기간 변동률)와 `change24h` 가 서로 다른
   * 시점의 값이 됐을 것이다.
   */
  async getOverview(query: Record<string, unknown>) {
    return backendApi.getMarketOverview(query);
  }

  /** 시장 요약 띠 뷰모델 (`BFF-REQ-035`) */
  async getSummary(): Promise<MarketSummaryVM> {
    const summary: ServerMarketSummary = await backendApi.getMarketSummary();
    return toMarketSummaryViewModel(summary);
  }

  /** 로그인 시장 개요 — 서버 응답 그대로(`GET /api/app/market`) */
  async getAuthOverview(token: string) {
    const response = await backendApi.proxyAuthRequest("GET", "/investment/market/overview", token);
    return response.data;
  }

  /** 코인 한 종목 화면 — 시세와 시장 정보 대시보드를 같이 읽는다(`GET /api/app/market/:symbol`) */
  async getSymbolScreen(token: string, symbol: string) {
    const [price, intelligence] = await Promise.all([
      backendApi.proxyAuthRequest("GET", `/investment/crypto/${symbol}/price`, token),
      backendApi.proxyAuthRequest("GET", `/market-intelligence/${symbol}/dashboard`, token),
    ]);
    return { price: price.data, intelligence: intelligence.data };
  }

  async getSymbols() {
    const response = await backendApi.getMarketSymbols(); // BFF → Backend 요청
    return response;
  }
}

export const marketOverviewService = new MarketOverviewService();
