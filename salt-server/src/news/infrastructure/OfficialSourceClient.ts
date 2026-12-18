import { isAxiosError } from "axios";

import { createHttpClient } from "../../shared/infrastructure/httpClient";
import { withRetry } from "../../shared/infrastructure/retry";
import type { OfficialFetchResult, OfficialItem, OfficialSourceDef, OfficialSourcePort, OutletFeedPort } from "../domain";
import { guardRedirect, isAllowedTarget, publicAgents } from "./ArticlePageFetcher";

/** GitHub 릴리스 응답 상한 — 한 쪽(30건) 본문 합이 커도 수백 KB */
const MAX_BYTES = 4 * 1024 * 1024;
const USER_AGENT = "Mozilla/5.0 (compatible; SaltReader/1.0)";

interface GithubRelease {
  html_url?: unknown;
  name?: unknown;
  tag_name?: unknown;
  published_at?: unknown;
  body?: unknown;
  draft?: unknown;
  prerelease?: unknown;
}

/** 응답 한 건 → 항목. 모양이 틀리면 버린다(외부 원문을 믿지 않는다) */
export const githubReleaseItem = (r: GithubRelease): OfficialItem | null => {
  if (r.draft === true) return null;
  const url = typeof r.html_url === "string" ? r.html_url : "";
  const title = (typeof r.name === "string" && r.name.trim()) || (typeof r.tag_name === "string" ? r.tag_name : "");
  const publishedAt = new Date(typeof r.published_at === "string" ? r.published_at : "");
  if (!url.startsWith("https://github.com/") || !title || Number.isNaN(publishedAt.getTime())) return null;
  return { url, title, publishedAt, body: typeof r.body === "string" ? r.body : "", prerelease: r.prerelease === true };
};

/** 5xx · 응답 없음만 다시 — 403 · 429(한도)는 한 시간 창이라 곧바로 다시 불러도 소용없다(30분 뒤 다음 회차, `OFFICIAL_RETRY_MS`) */
const retryable = (error: unknown) => isAxiosError(error) && (!error.response || error.response.status >= 500);

/**
 * 프로젝트 공식 원천 받기(`SRV-REQ-264`) — 피드는 매체 RSS 클라이언트 그대로(조건부 GET · 2MB · 공인 주소만 · 항목 제목 · 주소 · 시각만),
 * GitHub 는 REST API 릴리스 목록 한 쪽(30건). 8초 · 조회 GET 이라 5xx · 응답 없음만 2번 다시(`withRetry`). 토큰은 선택 — 있으면 한도 시간당 5,000
 */
export class OfficialSourceClient implements OfficialSourcePort {
  private readonly http = createHttpClient({ timeoutMs: 8_000, headers: { "User-Agent": USER_AGENT } });
  private readonly agents = publicAgents();

  constructor(
    private readonly feeds: Pick<OutletFeedPort, "fetchFeed">,
    private readonly githubToken: string | null = null,
  ) {}

  async fetch(def: OfficialSourceDef, state: { etag: string | null; lastModified: string | null } | null): Promise<OfficialFetchResult> {
    if (def.kind === "rss") {
      const res = await this.feeds.fetchFeed(def.url, state);
      if (res.status === "not_modified") return res;
      return { ...res, items: res.items.map((i) => ({ ...i, body: null, prerelease: false })) };
    }
    const parsed = new URL(def.url);
    if (parsed.hostname !== "api.github.com" || !isAllowedTarget(parsed.protocol, parsed.hostname)) throw new Error("blocked target");
    const headers: Record<string, string> = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
    if (this.githubToken) headers.Authorization = `Bearer ${this.githubToken}`;
    if (state?.etag) headers["If-None-Match"] = state.etag;
    const res = await withRetry(
      () =>
        this.http.get<unknown>(`${def.url}?per_page=30`, {
          ...this.agents,
          headers,
          maxContentLength: MAX_BYTES,
          maxRedirects: 3,
          beforeRedirect: guardRedirect,
          validateStatus: (s) => s === 304 || (s >= 200 && s < 300),
        }),
      { retries: 2, baseDelayMs: 1_000, isRetryable: retryable },
    );
    if (res.status === 304) return { status: "not_modified" };
    if (!Array.isArray(res.data)) throw new Error("unexpected github response");
    const etag = typeof res.headers.etag === "string" && res.headers.etag.length > 0 ? res.headers.etag : null;
    return { status: "ok", items: res.data.flatMap((r) => githubReleaseItem(r as GithubRelease) ?? []), etag, lastModified: null };
  }
}
