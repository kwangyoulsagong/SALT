import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createWakeDetector, createWakeQueue, describeSleep, dispatchWake, onWake, type WakeEvent } from "../wake";

/** 잠 감지(`SRV-REQ-057` FR-6) — 벽시계 점프 > 90초 = 깸. 구독은 등록 순서 · 하나의 실패가 다음을 막지 않는다 */
describe("잠 감지", () => {
  it("박동 사이 90초 넘게 뛰면 깸, 아니면 null — 경계 90초는 깸 아님", () => {
    let t = 0;
    const d = createWakeDetector(() => t);
    t = 30_000;
    assert.equal(d.tick(), null);
    t += 90_000;
    assert.equal(d.tick(), null);
    t += 90_001;
    const event = d.tick();
    assert.ok(event);
    assert.equal(event.sleptMs, 90_001);
    assert.equal(d.tick(), null, "한 번만");
  });

  it("로그 한 줄 — KST 시각 · 시간", () => {
    const line = describeSleep({
      from: new Date("2026-11-10T19:27:00Z"),
      to: new Date("2026-11-10T23:27:00Z"),
      sleptMs: 4 * 3600_000,
    });
    assert.equal(line, "💤→☀️ 수면 04:27~08:27(4.0시간) — 따라잡기 시작");
    assert.match(describeSleep({ from: new Date(0), to: new Date(100_000), sleptMs: 100_000 }), /\(2분\)/);
  });

  it("구독 넷이 등록 순서로 한 번씩 — 실패해도 다음이 돈다", async () => {
    const ran: string[] = [];
    onWake("a", () => void ran.push("a"));
    onWake("b", () => {
      ran.push("b");
      throw new Error("boom");
    });
    onWake("c", async () => void ran.push("c"));
    onWake("d", () => void ran.push("d"));
    await dispatchWake({ from: new Date(0), to: new Date(200_000), sleptMs: 200_000 });
    assert.deepEqual(ran, ["a", "b", "c", "d"]);
  });
});

/** 따라잡는 동안 또 잔 깸(`SRV-REQ-252`) — 12-04 16:09 따라잡기가 17:13 까지 걸린 사이 16:16~ 수면이 버려져 16:30 회차가 사라졌다 */
describe("깸 줄", () => {
  const ev = (from: string, to: string): WakeEvent => ({ from: new Date(from), to: new Date(to), sleptMs: Date.parse(to) - Date.parse(from) });

  it("따라잡는 동안 온 깸은 버리지 않고 하나로 모아 끝난 뒤 한 번 더 돈다", async () => {
    const seen: WakeEvent[] = [];
    let release!: () => void;
    const first = new Promise<void>((r) => (release = r));
    const queue = createWakeQueue(async (e) => {
      seen.push(e);
      if (seen.length === 1) await first;
    });
    const done = queue.push(ev("2026-12-04T07:06:00Z", "2026-12-04T07:09:00Z"));
    assert.equal(queue.push(ev("2026-12-04T07:16:00Z", "2026-12-04T07:34:00Z")), null);
    assert.equal(queue.push(ev("2026-12-04T07:35:00Z", "2026-12-04T08:13:00Z")), null);
    assert.equal(seen.length, 1);
    release();
    await done;
    assert.equal(seen.length, 2);
    assert.equal(seen[1].from.toISOString(), "2026-12-04T07:16:00.000Z");
    assert.equal(seen[1].to.toISOString(), "2026-12-04T08:13:00.000Z");
    assert.equal(seen[1].sleptMs, 18 * 60_000 + 38 * 60_000);
  });

  it("쉬는 줄에 온 깸은 바로 돈다 · 한 구독의 실패가 줄을 멈추지 않는다", async () => {
    const seen: WakeEvent[] = [];
    const queue = createWakeQueue(async (e) => {
      seen.push(e);
      throw new Error("boom");
    });
    await queue.push(ev("2026-12-04T03:22:00Z", "2026-12-04T03:37:00Z"));
    await queue.push(ev("2026-12-04T03:37:00Z", "2026-12-04T03:50:00Z"));
    assert.equal(seen.length, 2);
  });
});
