import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { after, describe, it } from "node:test";
import { WebSocketServer } from "ws";

import { KisRealtimeClient } from "../KisRealtimeClient";

/**
 * 가짜 KIS WS 서버로 장애 경로를 본다(F011 FR-93) — 실제 KIS 는 끊을 수 없다.
 * 시간은 주입한다(무응답 150ms · 백오프 20ms).
 */
const servers: WebSocketServer[] = [];
after(() =>
  servers.forEach((s) => {
    // 시험이 중간에 실패하면 접속이 남아 프로세스가 끝나지 않는다 — 접속까지 끊는다
    s.clients.forEach((socket) => socket.terminate());
    s.close();
  })
);

const startServer = (onConnection: (socket: import("ws").WebSocket, index: number) => void) =>
  new Promise<{ url: string; connections: () => number }>((resolve) => {
    let count = 0;
    const wss = new WebSocketServer({ port: 0 }, () => {
      const port = (wss.address() as { port: number }).port;
      resolve({ url: `ws://127.0.0.1:${port}`, connections: () => count });
    });
    wss.on("connection", (socket) => onConnection(socket, count++));
    servers.push(wss);
  });

const client = (url: string) =>
  new KisRealtimeClient({
    url,
    approvalKey: async () => "approval-test",
    secrets: [],
    idleTimeoutMs: 150,
    backoffBaseMs: 20,
    watchdogIntervalMs: 30,
    subscribeGapMs: 1,
  });

const until = async (check: () => boolean, ms = 3_000) => {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error("시간 안에 조건이 안 됐다");
    await delay(10);
  }
};

describe("KisRealtimeClient 장애 경로 (FR-93)", () => {
  it("아무 메시지도 없이 무응답 시간이 지나면 끊고 다시 붙는다", async () => {
    const server = await startServer(() => {});
    const c = client(server.url);
    await c.connect(() => {});
    await until(() => server.connections() >= 2);
    await c.disconnect();
  });

  it("연속 3회 접속 실패면 degraded — 그동안 폴링이 받는다", async () => {
    const server = await startServer((socket) => socket.terminate());
    const c = client(server.url);
    await c.connect(() => {});
    await until(() => c.state() === "degraded");
    assert.ok(server.connections() >= 3);
    await c.disconnect();
    assert.equal(c.state(), "idle");
  });

  it("PINGPONG 은 같은 프레임으로 돌려준다", async () => {
    const ping = JSON.stringify({ header: { tr_id: "PINGPONG", datetime: "20261007153000" } });
    let echoed = "";
    const server = await startServer((socket) => {
      socket.on("message", (data) => (echoed = data.toString()));
      socket.send(ping);
    });
    const c = client(server.url);
    await c.connect(() => {});
    await until(() => echoed === ping);
    await c.disconnect();
    assert.equal(server.connections(), 1);
  });

  it("구독은 집합 차이만 보낸다 — 빠진 것 해제(tr_type 2) · 새것 등록(1)", async () => {
    const sent: Array<{ trType: string; code: string }> = [];
    const server = await startServer((socket) => {
      socket.on("message", (data) => {
        const m = JSON.parse(data.toString());
        sent.push({ trType: m.header.tr_type, code: m.body.input.tr_key });
      });
    });
    const c = client(server.url);
    await c.connect(() => {});
    await until(() => c.state() === "open");
    await c.subscribe(["005930", "000660"]);
    await until(() => sent.length === 2);
    await c.subscribe(["000660", "035720"]);
    await until(() => sent.length === 4);
    assert.deepEqual(sent.slice(2), [
      { trType: "2", code: "005930" },
      { trType: "1", code: "035720" },
    ]);
    assert.deepEqual(c.subscribed().sort(), ["000660", "035720"]);
    await c.disconnect();
  });

  it("등록 거부(OPSP0008 MAX SUBSCRIBE OVER — 42번째, 2026-10-07 실측)면 그 종목을 구독에서 뺀다 — 폴링이 받는다", async () => {
    const server = await startServer((socket) => {
      socket.on("message", (data) => {
        const m = JSON.parse(data.toString());
        const code = m.body.input.tr_key;
        const rejected = code === "000002";
        socket.send(
          JSON.stringify({
            header: { tr_id: "H0STCNT0", tr_key: code },
            body: { rt_cd: rejected ? "1" : "0", msg_cd: rejected ? "OPSP0008" : "OPSP0000", msg1: rejected ? "MAX SUBSCRIBE OVER" : "SUBSCRIBE SUCCESS" },
          })
        );
      });
    });
    const c = client(server.url);
    await c.connect(() => {});
    await until(() => c.state() === "open");
    await c.subscribe(["000001", "000002"]);
    await until(() => c.subscribed().length === 1);
    assert.deepEqual(c.subscribed(), ["000001"]);
    await c.disconnect();
  });
});

/**
 * 접속 시도 · 소켓 · 타이머는 언제나 한 벌(`SRV-REQ-260`). 워커가 매분 `connect` 를 부르므로 **어느 상태에서 불려도** 새 접속을 열지 않는다.
 * 두 벌이 되면 KIS 가 앱 키 중복(`OPSP8996`)으로 새 접속을 끊고, 주인 없는 감시 타이머가 종료 뒤에도 영원히 돈다(2026-12-08 · 12-14)
 */
describe("KisRealtimeClient 접속은 한 벌 (SRV-REQ-260)", () => {
  /** 동시에 열린 접속 수를 세는 서버 */
  const countingServer = async (onConnection: (socket: import("ws").WebSocket, index: number) => void = () => {}) => {
    const live = new Set<import("ws").WebSocket>();
    let max = 0;
    const server = await startServer((socket, index) => {
      live.add(socket);
      max = Math.max(max, live.size);
      socket.on("close", () => live.delete(socket));
      onConnection(socket, index);
    });
    return { ...server, live, max: () => max };
  };
  const slow = (url: string, over: Partial<ConstructorParameters<typeof KisRealtimeClient>[0]> = {}) =>
    new KisRealtimeClient({ url, approvalKey: async () => "approval-test", secrets: [], idleTimeoutMs: 60_000, backoffBaseMs: 100, watchdogIntervalMs: 20, subscribeGapMs: 1, ...over });

  it("백오프 중 connect 가 불려도 예약된 재시도 하나만 붙는다 · 종료하면 남는 접속 0", async () => {
    const server = await countingServer();
    const c = slow(server.url);
    await c.connect(() => {});
    await until(() => c.state() === "open");
    server.live.forEach((s) => s.terminate());
    await until(() => c.state() === "backoff");
    await c.connect(() => {});
    await c.connect(() => {});
    assert.equal(c.state(), "backoff");
    await until(() => c.state() === "open");
    await delay(250);
    assert.equal(server.connections(), 2);
    assert.equal(server.max(), 1);
    await c.disconnect();
    await until(() => server.live.size === 0);
  });

  it("승인키를 기다리는 동안 connect 가 또 불려도 한 번만 붙는다", async () => {
    const server = await countingServer();
    const c = slow(server.url, { approvalKey: () => delay(50, "approval-test") });
    await Promise.all([c.connect(() => {}), c.connect(() => {})]);
    await until(() => c.state() === "open");
    await delay(100);
    assert.equal(server.connections(), 1);
    await c.disconnect();
  });

  it("승인키를 기다리는 동안 종료하면 뒤늦게 붙지 않는다", async () => {
    const server = await countingServer();
    const c = slow(server.url, { approvalKey: () => delay(50, "approval-test") });
    const connecting = c.connect(() => {});
    await c.disconnect();
    await connecting;
    await delay(100);
    assert.equal(server.connections(), 0);
    assert.equal(c.state(), "idle");
  });

  it("승인키를 기다리는 동안 종료하고 다시 붙으면 새 접속 하나만 남는다", async () => {
    const server = await countingServer();
    const c = slow(server.url, { approvalKey: () => delay(50, "approval-test") });
    const first = c.connect(() => {});
    await c.disconnect();
    await Promise.all([first, c.connect(() => {})]);
    await until(() => c.state() === "open");
    await delay(100);
    assert.equal(server.connections(), 1);
    await c.disconnect();
    await until(() => server.live.size === 0);
  });

  it("앱 키 중복(OPSP8996)으로 끊기면 실패로 센다 — 간격이 늘고 3회면 degraded", async () => {
    const server = await countingServer((socket) => {
      socket.send(JSON.stringify({ header: { tr_id: "(null)", tr_key: "" }, body: { rt_cd: "9", msg_cd: "OPSP8996", msg1: "ALREADY IN USE appkey" } }));
      setTimeout(() => socket.terminate(), 5);
    });
    const c = slow(server.url, { backoffBaseMs: 20 });
    await c.connect(() => {});
    await until(() => c.state() === "degraded");
    assert.equal(server.connections(), 3);
    await c.disconnect();
  });

  it("주소가 틀려 접속을 못 만들어도 멈춰 서지 않고 재시도한다", async () => {
    const c = slow("not-a-url");
    await c.connect(() => {});
    assert.equal(c.state(), "backoff");
    await c.disconnect();
    assert.equal(c.state(), "idle");
  });

  /** 등록 메시지를 세고 KIS 처럼 이미 등록된 종목이면 `OPSP0002` 로 거부하는 서버 */
  const registryServer = async () => {
    const sent: string[] = [];
    const server = await startServer((socket) => {
      const registered = new Set<string>();
      socket.on("message", (data) => {
        const m = JSON.parse(data.toString());
        const code = m.body.input.tr_key;
        const type = m.header.tr_type;
        sent.push(`${type}:${code}`);
        const again = type === "1" && registered.has(code);
        if (type === "1") registered.add(code);
        else registered.delete(code);
        socket.send(JSON.stringify({ header: { tr_id: "H0STCNT0", tr_key: code }, body: { rt_cd: again ? "1" : "0", msg_cd: again ? "OPSP0002" : "OPSP0000", msg1: "" } }));
      });
    });
    return { ...server, sent };
  };

  it("등록을 보내는 중에 subscribe 가 또 불려도 종목마다 한 번만 등록하고 마지막 집합으로 끝난다", async () => {
    const server = await registryServer();
    const c = slow(server.url, { subscribeGapMs: 5 });
    await c.connect(() => {});
    await until(() => c.state() === "open");
    const all = ["000001", "000002", "000003", "000004"];
    await Promise.all([c.subscribe(all), c.subscribe(all), c.subscribe(["000002", "000003", "000005"])]);
    await until(() => c.subscribed().sort().join() === "000002,000003,000005");
    await delay(50);
    const registrations = server.sent.filter((s) => s.startsWith("1:"));
    assert.equal(registrations.length, new Set(registrations).size);
    await c.disconnect();
  });

  it("이미 등록됐다는 거부(OPSP0002)는 구독에서 빼지 않는다 — 매분 다시 등록하지 않는다", async () => {
    let sent = 0;
    const server = await startServer((socket) => {
      socket.on("message", (data) => {
        sent++;
        const m = JSON.parse(data.toString());
        socket.send(JSON.stringify({ header: { tr_id: "H0STCNT0", tr_key: m.body.input.tr_key }, body: { rt_cd: "1", msg_cd: "OPSP0002", msg1: "ALREADY IN SUBSCRIBE" } }));
      });
    });
    const c = slow(server.url);
    await c.connect(() => {});
    await until(() => c.state() === "open");
    await c.subscribe(["005930"]);
    await delay(30);
    await c.subscribe(["005930"]);
    await delay(30);
    assert.deepEqual(c.subscribed(), ["005930"]);
    assert.equal(sent, 1);
    await c.disconnect();
  });
});
