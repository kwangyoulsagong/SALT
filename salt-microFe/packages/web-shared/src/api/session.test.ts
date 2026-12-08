import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearSession, subscribeSession, writeSession } from "./session";

/**
 * 같은 탭의 세션 쓰기 · 비우기가 `useHasSession` 구독자를 깨우는가(`FE-REQ-432`). 쿠키는 바뀌어도 이벤트가 없어,
 * 세션이 죽은 뒤 먼저 그려진 칸(유리막 가르개)은 "로그인함", 나중 칸(패널)은 "로그아웃"을 읽어 휴대폰 패널 자리가 비었다.
 */
describe("subscribeSession — 같은 탭 알림", () => {
  beforeEach(() => {
    const target = new EventTarget();
    vi.stubGlobal("window", Object.assign(target, { localStorage: { removeItem: () => undefined, getItem: () => null } }));
    vi.stubGlobal("navigator", {});
  });
  afterEach(() => vi.unstubAllGlobals());

  it("세션을 비우면 구독자가 깬다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    const onChange = vi.fn();
    subscribeSession(onChange);
    await clearSession();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("세션 쓰기가 성공하면 깨고, 실패하면 깨지 않는다", async () => {
    const onChange = vi.fn();
    subscribeSession(onChange);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 400 })));
    expect(await writeSession({ refreshToken: "r" })).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    expect(await writeSession({ refreshToken: "r" })).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("탭으로 돌아오면 깨고, 구독을 풀면 더는 안 깬다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    const onChange = vi.fn();
    const unsubscribe = subscribeSession(onChange);
    window.dispatchEvent(new Event("focus"));
    expect(onChange).toHaveBeenCalledTimes(1);
    unsubscribe();
    window.dispatchEvent(new Event("focus"));
    await clearSession();
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
