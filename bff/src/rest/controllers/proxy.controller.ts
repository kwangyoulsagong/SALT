import { Request, Response, NextFunction } from "express";
import { proxyService } from "../../services/proxy.service";

/**
 * 프록시 핸들러 - Backend로 요청 전달. 기본 타임아웃은 클라이언트 기본값(10s)이고,
 * 경로별 예산이 있으면(`BFF-REQ-025` 호출 맵) `createProxyHandler({ timeout })` 로 준다.
 */
export const createProxyHandler =
  (options: { timeout?: number } = {}) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = req.token!;
      const method = req.method;
      const url = req.originalUrl.replace("/api", "");
      const data = req.body;

      const response = await proxyService.forward(method, url, token, data, options);

      res.status(response.status).json(response.data);
    } catch (error) {
      // 4xx(쿨다운 429 의 `Retry-After` 포함 — `BFF-REQ-023` FR-60)는 error middleware 가 보존한다
      next(error);
    }
  };
