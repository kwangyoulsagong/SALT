import { NextFunction, Request, Response } from "express";

import { TooManyRequestsError } from "./httpErrors";

/**
 * 인프로세스 요청 제한.
 *
 * ## 왜 라이브러리를 넣지 않았나
 *
 * 이 서버는 **단일 프로세스 · 사용자 ≤10명**이다(`performance-server.md` §0).
 * 분산 저장소도 프로세스 간 공유도 필요 없고, 필요한 것은 "인증 없이 열린 경로가
 * 무한정 불리지 않게 하는 것" 하나다. 의존성을 하나 늘리는 것보다 30줄이 싸다.
 *
 * > 프로세스가 둘이 되면 이 구현은 **창마다 프로세스 수만큼** 허용하게 된다.
 * > 그때 Redis 기반으로 바꾼다 — 그 전에는 이 한계가 실제 위험이 아니다.
 *
 * ## 고정 창(fixed window)이다
 *
 * 창 경계에서 최대 2배가 몰릴 수 있다. 목적이 **비용이 드는 외부 호출**(LLM)을
 * 무한정 부르지 못하게 막는 것이라 그 정도 오차는 받아들인다.
 */

export interface RateLimitOptions {
  /** 창 길이. */
  windowMs: number;
  /** 창 하나에서 한 클라이언트가 보낼 수 있는 요청 수. */
  max: number;
  /**
   * 막을 때 `Retry-After`(창이 열리기까지 남은 초)를 적는다. 기본은 적지 않는다 — 인증 없이 열린 경로는
   * 창이 열리는 시각을 알려 주면 그때 맞춰 다시 때리기 쉽다(`TooManyRequestsError`).
   * **로그인한 사람마다 세는 경로에서만 켠다** — 그 사람의 화면이 언제 다시 불러도 되는지 아는 편이 낫다(`SRV-REQ-247`).
   */
  retryAfter?: boolean;
}

interface Window {
  count: number;
  resetAt: number;
}

const clientKeyOf = (req: Request): string =>
  req.user?.userId ?? req.ip ?? "unknown";

export const rateLimit = ({ windowMs, max, retryAfter = false }: RateLimitOptions) => {
  const windows = new Map<string, Window>();

  return (req: Request, res: Response, next: NextFunction) => {
    const key = clientKeyOf(req);
    const now = Date.now();
    const current = windows.get(key);

    if (!current || current.resetAt <= now) {
      windows.set(key, { count: 1, resetAt: now + windowMs });
      // 지난 창은 그때 지운다 — 창이 짧아 맵이 무한정 커지지 않는다.
      for (const [otherKey, window] of windows) {
        if (window.resetAt <= now) windows.delete(otherKey);
      }
      return next();
    }

    if (current.count >= max) {
      if (retryAfter) res.set("Retry-After", String(Math.max(1, Math.ceil((current.resetAt - now) / 1000))));
      return next(new TooManyRequestsError());
    }

    current.count += 1;
    return next();
  };
};
