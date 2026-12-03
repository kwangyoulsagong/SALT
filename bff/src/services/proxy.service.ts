import { backendApi } from "./backend-api.service";

/**
 * 화면 계약을 따로 만들지 않은 경로를 서버로 그대로 넘긴다(`proxy.routes.ts`).
 * 서버 호출은 서비스에만 둔다 — 라우터 · 컨트롤러는 `backend-api.service` 를 부르지 않는다(`BFF-REQ-150`).
 */
class ProxyService {
  forward(method: string, url: string, token: string, data: unknown, options: { timeout?: number } = {}) {
    return backendApi.proxyAuthRequest(method, url, token, data, options);
  }
}

export const proxyService = new ProxyService();
