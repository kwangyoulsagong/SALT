import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { after, afterEach, before, describe, it, mock } from "node:test";

import app from "../../app";
import { appNewsService } from "../../../services/app-news.service";

/**
 * 뉴스 북마크 경로(`BFF-REQ-148`). 실제 Express 앱에 붙여 본다 — `/bookmarks` 가 `/:id/body` 와 갈리고,
 * 서버 4xx 가 status · code 그대로 나가는지가 계약이다
 */
let server: Server;
let base: string;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

const ID = "0b6f7a52-3c1d-4e8f-9a2b-5c6d7e8f9a0b";
const call = async (method: string, path: string, auth = true) => {
  const res = await fetch(`${base}${path}`, { method, headers: auth ? { Authorization: "Bearer t" } : {} });
  const text = await res.text();
  return { status: res.status, cache: res.headers.get("cache-control"), body: text ? (JSON.parse(text) as Record<string, unknown>) : null };
};
const upstream = (status: number, code: string) =>
  Object.assign(new Error("upstream"), { response: { status, data: { success: false, code, message: code } } });

describe("/api/app/news 북마크", () => {
  afterEach(() => mock.restoreAll());

  it("셋 다 로그인 없으면 401 이고 서버를 부르지 않는다", async () => {
    const add = mock.method(appNewsService, "addBookmark", async () => undefined);
    const remove = mock.method(appNewsService, "removeBookmark", async () => undefined);
    const list = mock.method(appNewsService, "listBookmarks", async () => ({}) as never);
    assert.equal((await call("POST", `/api/app/news/${ID}/bookmark`, false)).status, 401);
    assert.equal((await call("DELETE", `/api/app/news/${ID}/bookmark`, false)).status, 401);
    assert.equal((await call("GET", "/api/app/news/bookmarks", false)).status, 401);
    assert.equal(add.mock.callCount() + remove.mock.callCount() + list.mock.callCount(), 0);
  });

  it("저장 · 해제 성공은 204 본문 없음 · 토큰과 id 를 그대로 넘긴다", async () => {
    const add = mock.method(appNewsService, "addBookmark", async () => undefined);
    const remove = mock.method(appNewsService, "removeBookmark", async () => undefined);
    assert.deepEqual(await call("POST", `/api/app/news/${ID}/bookmark`), { status: 204, cache: null, body: null });
    assert.deepEqual(await call("DELETE", `/api/app/news/${ID}/bookmark`), { status: 204, cache: null, body: null });
    assert.deepEqual(add.mock.calls[0]!.arguments, ["t", ID]);
    assert.deepEqual(remove.mock.calls[0]!.arguments, ["t", ID]);
  });

  it("uuid 가 아닌 id 는 400 이고 서버를 부르지 않는다", async () => {
    const add = mock.method(appNewsService, "addBookmark", async () => undefined);
    const remove = mock.method(appNewsService, "removeBookmark", async () => undefined);
    assert.equal((await call("POST", "/api/app/news/abc/bookmark")).status, 400);
    assert.equal((await call("DELETE", "/api/app/news/abc/bookmark")).status, 400);
    assert.equal(add.mock.callCount() + remove.mock.callCount(), 0);
  });

  it("서버 404(없는 기사 · 저장 안 한 기사)는 code 와 함께 그대로", async () => {
    mock.method(appNewsService, "addBookmark", async () => {
      throw upstream(404, "NEWS_ARTICLE_NOT_FOUND");
    });
    mock.method(appNewsService, "removeBookmark", async () => {
      throw upstream(404, "NEWS_BOOKMARK_NOT_FOUND");
    });
    const a = await call("POST", `/api/app/news/${ID}/bookmark`);
    const r = await call("DELETE", `/api/app/news/${ID}/bookmark`);
    assert.equal(a.status, 404);
    assert.equal(a.body?.code, "NEWS_ARTICLE_NOT_FOUND");
    assert.equal(r.status, 404);
    assert.equal(r.body?.code, "NEWS_BOOKMARK_NOT_FOUND");
  });

  it("목록은 /:id 로 새지 않고 no-store · 쪽 번호는 고쳐서 넘긴다", async () => {
    const vm = { items: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } };
    const list = mock.method(appNewsService, "listBookmarks", async () => vm);
    const r = await call("GET", "/api/app/news/bookmarks?page=0&limit=500");
    assert.equal(r.status, 200);
    assert.equal(r.cache, "no-store");
    assert.deepEqual(r.body, vm);
    assert.deepEqual(list.mock.calls[0]!.arguments, ["t", { page: 1, limit: 50 }]);
  });
});
