import { WebSocketServer } from "ws";
import { parse } from "url";
import { randomUUID } from "crypto";
import { ExtendedWebSocket, WSMessage } from "../types/websocket.types";
import { upbitWSService } from "../services/upbit-ws.service";
import { SCREEN_SUMMARY_MS, screenSummaryLine } from "./feed-summary";
import { connectionManager } from "./managers/connection.manager";
import { cryptoHandler } from "./handlers/crypto.handler";
import { krStockHandler } from "./handlers/kr-stock.handler";
import { krStreamManager } from "./managers/kr-stream.manager";
import { env } from "../config/env";
import { logger } from "../config/logger";
import { isAllowedSocketOrigin, sessionTokenFromCookie, webOrigins, type SessionTokenKind } from "../utils/session-cookie.util";

const SOCKET_ORIGINS = webOrigins();

const PORT = env.WS_PORT;

const wss = new WebSocketServer({ port: PORT });

/**
 * WebSocket 연결
 *
 * **토큰을 해석하지 않는다**(`bff-architecture.md` §6). 시세는 공개 데이터라 게스트도
 * 받는다 — 토큰은 "들고 왔는가"만 기록한다. 원래는 토큰 원문을 `userId` 로 써서
 * 연결 로그와 환영 메시지에 그대로 찍었다.
 *
 * 국내 주식(F011)은 토큰을 **해석하지 않고 서버로 넘겨** 서버가 판정한다 — 사람 또는 게스트 토큰(`ADR-011`, 전에는 소유자 전용).
 * 웹은 사람 쿠키가 없으면 게스트 쿠키(`salt_gt`) — 게스트 중계는 따로 센다(`BFF-REQ-055` FR-4).
 * 토큰은 이 연결의 클로저와 `krStreamManager` 안에만 둔다(소켓 객체 · 로그에 없다).
 */
wss.on("connection", (ws: ExtendedWebSocket, req) => {
  const { query } = parse(req.url || "", true);

  ws.connectionId = randomUUID();
  // 앱은 URL `?token=`(기존 계약), 웹은 연결 요청의 세션 쿠키(`BFF-REQ-009` FR-54) — 허용 origin 에서 온 연결만(웹소켓 가로채기)
  const queryToken = typeof query.token === "string" && query.token.length > 0 ? query.token : undefined;
  const cookieSession = isAllowedSocketOrigin(req.headers, SOCKET_ORIGINS) ? sessionTokenFromCookie(req.headers.cookie) : undefined;
  const connectionToken = queryToken ?? cookieSession?.token;
  // 앱의 `?token=` 은 늘 사람이다(앱은 로그인 뒤에만 연다)
  const connectionKind: SessionTokenKind = queryToken ? "user" : (cookieSession?.kind ?? "user");
  ws.authenticated = connectionToken !== undefined;
  ws.isAlive = true;
  ws.subscribedSymbols = new Set();
  ws.subscribedCandles = new Map();

  const connectionId = ws.connectionId;
  connectionManager.addConnection(ws);

  // 환영 메시지
  ws.send(
    JSON.stringify({
      type: "connected",
      message: "WebSocket connection established",
    })
  );

  /**
   * 메시지 수신
   */
  ws.on("message", (data: Buffer) => {
    try {
      const message: WSMessage = JSON.parse(data.toString());

      logger.debug(`Message from ${connectionId}:`, message);

      switch (message.type) {
        // `assetType` 이 없으면 코인이다 — 기존 화면은 그대로 동작한다
        case "subscribe":
          if (message.assetType === "kr_stock") krStockHandler.handleSubscribe(ws, message, connectionToken, connectionKind);
          else cryptoHandler.handleSubscribe(ws, message);
          break;

        case "unsubscribe":
          if (message.assetType === "kr_stock") krStockHandler.handleUnsubscribe(ws, message);
          else cryptoHandler.handleUnsubscribe(ws, message);
          break;

        case "ping":
          cryptoHandler.handlePing(ws);
          break;
        case "subscribe_candle":
          cryptoHandler.handleSubscribeCandle(ws, message);
          break;

        case "unsubscribe_candle":
          cryptoHandler.handleUnsubscribeCandle(ws, message);
          break;
        default:
          ws.send(
            JSON.stringify({
              type: "error",
              message: "Unknown message type",
            })
          );
      }
    } catch (error: any) {
      logger.error("Message parse error:", error);
      ws.send(
        JSON.stringify({
          type: "error",
          message: "Invalid message format",
        })
      );
    }
  });

  /**
   * Pong 응답
   */
  ws.on("pong", () => {
    ws.isAlive = true;
  });

  /**
   * 연결 종료
   */
  ws.on("close", () => {
    connectionManager.removeConnection(connectionId);
    krStreamManager.release(connectionId);
  });

  /**
   * 에러
   */
  ws.on("error", (error) => {
    logger.error(`WebSocket error for ${connectionId}:`, error);
  });
});

/**
 * Heartbeat - 30초마다 살아있는지 확인
 */
const heartbeatInterval = setInterval(() => {
  wss.clients.forEach((ws: any) => {
    const extWs = ws as ExtendedWebSocket;

    if (extWs.isAlive === false) {
      logger.warn(`Terminating inactive connection: ${extWs.connectionId}`);
      connectionManager.removeConnection(extWs.connectionId);
      krStreamManager.release(extWs.connectionId);
      extWs.terminate();
      return;
    }

    extWs.isAlive = false;
    extWs.ping();
  });
}, env.WS_HEARTBEAT_INTERVAL);

/** 화면 시세 10분 요약 — 모니터가 이 줄로 시세 나이를 본다 */
const summaryInterval = setInterval(() => {
  logger.info(
    screenSummaryLine(
      {
        clients: connectionManager.getConnectionCount(),
        subscribed: upbitWSService.getSubscribedSymbols().length,
        lastPriceAt: upbitWSService.getLastPriceAt(),
      },
      Date.now()
    )
  );
}, SCREEN_SUMMARY_MS);

/**
 * 서버 종료 시 정리
 */
wss.on("close", () => {
  clearInterval(heartbeatInterval);
  clearInterval(summaryInterval);
});

logger.info(`🔌 BFF WebSocket Server is running on port ${PORT}`);
logger.info(`📡 Clients can connect: ws://localhost:${PORT}`);

/**
 * 종료.
 *
 * **열린 연결을 먼저 끊는다.** `wss.close()` 는 새 연결만 막고 기존 연결을 닫지 않으며,
 * 콜백은 연결이 전부 끝나야 불린다. 원래는 그 콜백에서 `exit` 해서 SIGTERM 을 받은
 * 프로세스가 **포트만 놓고 기존 클라이언트에 시세를 계속 보냈다**(2026-09-21 실측:
 * 40초 뒤에도 살아서 175건 전송). 재배포나 `tsx watch` 재시작 뒤에도 브라우저는 옛
 * 프로세스에 붙어 있었고, 화면은 "연결 끊김"을 알 방법이 없었다.
 */
const shutdown = (signal: string) => {
  logger.info(`${signal}: Closing WebSocket server`);
  clearInterval(heartbeatInterval);
  krStreamManager.releaseAll();
  wss.clients.forEach((client) => client.terminate());
  wss.close(() => process.exit(0));
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

export { wss, connectionManager };
