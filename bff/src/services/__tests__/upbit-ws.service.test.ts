import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { WebSocketServer } from "ws";

import { UpbitWebSocketService } from "../upbit-ws.service";

/** 비공개 필드를 읽는다 — 연결을 열었는지는 밖에서 볼 방법이 없다 */
const socketOf = (svc: UpbitWebSocketService) =>
  (svc as unknown as { ws: unknown }).ws;

describe("UpbitWebSocketService", () => {
  it("만들기만 해서는 연결하지 않는다 — import 한 REST · 테스트가 소켓을 열지 않게", () => {
    const svc = new UpbitWebSocketService();
    assert.equal(socketOf(svc), null);
    assert.deepEqual(svc.getSubscribedSymbols(), []);
  });

  it("close() 뒤의 subscribe 는 심볼만 기억하고 연결하지 않는다", () => {
    const svc = new UpbitWebSocketService();
    svc.close();
    svc.subscribe(["btc"]);
    assert.equal(socketOf(svc), null);
    assert.deepEqual(svc.getSubscribedSymbols(), ["BTC"]);
  });
});

describe("조용히 죽은 소켓 감시 (BFF-REQ-155)", () => {
  /** 붙은 소켓 수를 세는 로컬 서버. `mute` 면 받은 핑에 답하지 않는다 — 맥이 자는 동안 끊긴 TCP 처럼 close 도 오지 않는다 */
  const serve = async (mute: (n: number) => boolean) => {
    const wss = new WebSocketServer({ port: 0, autoPong: false });
    let n = 0;
    wss.on("connection", (s) => {
      const quiet = mute(++n);
      s.on("ping", () => !quiet && s.pong());
    });
    await new Promise((r) => wss.once("listening", r));
    return { wss, count: () => n, url: `ws://127.0.0.1:${(wss.address() as { port: number }).port}` };
  };
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  /** 단언이 실패해도 러너가 끝나게 — 남은 소켓까지 끊는다 */
  const stop = (svc: UpbitWebSocketService, wss: WebSocketServer) => {
    svc.close();
    wss.clients.forEach((c) => c.terminate());
    wss.close();
  };
  const FAST = { pingMs: 20, idleMs: 100, reconnectMs: 10 };

  it("시세도 퐁도 없으면 close 없이도 끊고 한 벌만 다시 붙는다", async () => {
    const s = await serve((n) => n === 1);
    const svc = new UpbitWebSocketService({ url: s.url, ...FAST });
    svc.subscribe(["BTC"]);
    try {
      await wait(500);
      assert.equal(s.count(), 2);
      assert.equal(s.wss.clients.size, 1);
    } finally {
      stop(svc, s.wss);
    }
  });

  it("퐁이 오면 시세가 뜸해도 끊지 않는다", async () => {
    const s = await serve(() => false);
    const svc = new UpbitWebSocketService({ url: s.url, ...FAST });
    svc.subscribe(["BTC"]);
    try {
      await wait(400);
      assert.equal(s.count(), 1);
    } finally {
      stop(svc, s.wss);
    }
  });
});
