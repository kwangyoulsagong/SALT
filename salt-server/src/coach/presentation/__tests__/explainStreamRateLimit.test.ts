import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import express, { type NextFunction, type Request, type Response } from "express";

import type { CoachUseCases } from "../../application/api";
import { EXPLAIN_STREAM_RATE_LIMIT, createCoachReportRouter } from "../coachReport.routes";
import { errorMiddleware } from "../../../shared/presentation/errorMiddleware";
import { rateLimit } from "../../../shared/presentation/rateLimit";

/**
 * 해설 스트림 호출 제한(`SRV-REQ-247`). 한도 · 순서 · 응답을 실제 Express 와 오류 미들웨어로 잰다 —
 * 토큰 검증은 고정 사용자로 바꾸고, 스트림은 SSE 머리만 여는 대역이다.
 */

describe("해설 스트림 호출 제한", () => {
  it("경로에 제한이 컨트롤러 앞에 붙어 있다 — 1분에 30번 · Retry-After", () => {
    assert.deepEqual(EXPLAIN_STREAM_RATE_LIMIT, { windowMs: 60_000, max: 30, retryAfter: true });
    const router = createCoachReportRouter({} as CoachUseCases);
    const layer = (router.stack as Array<{ route?: { path: string; stack: unknown[] } }>).find(
      (l) => l.route?.path === "/explain/stream",
    );
    assert.ok(layer?.route, "/explain/stream 경로가 없다");
    assert.equal(layer.route.stack.length, 2, "제한 · 컨트롤러 두 단이어야 한다");
  });

  it("30번까지 열고 31번째는 스트림을 열기 전에 429 + Retry-After", async () => {
    let opened = 0;
    const app = express();
    app.use((req: Request, _res: Response, next: NextFunction) => {
      req.user = { userId: String(req.headers["x-user"] ?? "u1") } as Request["user"];
      next();
    });
    app.get("/explain/stream", rateLimit(EXPLAIN_STREAM_RATE_LIMIT), (_req, res) => {
      opened += 1;
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.end("event: snapshot\ndata: {}\n\n");
    });
    app.use(errorMiddleware);
    const server = app.listen(0);
    try {
      const { port } = server.address() as AddressInfo;
      const call = (user = "u1") => fetch(`http://127.0.0.1:${port}/explain/stream`, { headers: { "x-user": user } });

      for (let i = 0; i < 30; i += 1) {
        const ok = await call();
        assert.equal(ok.status, 200, `${i + 1}번째`);
        await ok.text();
      }
      const blocked = await call();
      assert.equal(blocked.status, 429);
      assert.match(blocked.headers.get("content-type") ?? "", /application\/json/);
      const seconds = Number(blocked.headers.get("retry-after"));
      assert.ok(seconds >= 1 && seconds <= 60, `Retry-After ${blocked.headers.get("retry-after")}`);
      const body = (await blocked.json()) as { success: boolean };
      assert.equal(body.success, false);
      assert.equal(opened, 30, "막힌 요청은 스트림을 열지 않는다");

      const other = await call("u2");
      assert.equal(other.status, 200, "다른 사람은 막히지 않는다");
      await other.text();
    } finally {
      server.close();
    }
  });
});
