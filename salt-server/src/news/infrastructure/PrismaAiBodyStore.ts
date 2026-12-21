import prisma from "../../shared/infrastructure/prisma";
import { AI_EXTRACT_MAX_ATTEMPTS, COIN_RSS_KEY_PREFIX, type AiBodyForExtraction, type AiBodyVia, isAiReadable } from "../domain";
import type {
  AiBodyDue,
  AiBodyLink,
  AiBodyStatus,
  AiBodyStore,
  AiSourceStore,
  OutletRow,
  RobotsSnapshot,
  RssItem,
} from "../domain";

/** 공시 원천 이름(화면 출처 칩) */
const DART_SOURCE_NAME = "DART 공시";

const STATUSES: readonly AiBodyStatus[] = ["pending", "ok", "empty", "failed", "unmatched", "blocked", "no_outlet", "robots_blocked"];

/**
 * AI 경로 본문 저장(`SRV-REQ-058`) — 쓰기는 모두 한 문장(`unnest` · `ON CONFLICT`). 오류 코드로 흐름을 가르지 않는다.
 * 트랜잭션을 열지 않는다(`ddd-infrastructure.md` §7)
 */
export class PrismaAiSourceStore implements AiSourceStore {
  async syncOutlets(rows: OutletRow[], at: Date) {
    if (rows.length === 0) return;
    const col = <T,>(pick: (r: OutletRow) => T) => rows.map(pick);
    await prisma.$executeRaw`
      INSERT INTO news_outlet (id, name, market, enabled, robots_verdict, terms_verdict, terms_note, checked_at)
      SELECT u.id, u.name, u.market, u.enabled, u.robots_verdict, u.terms_verdict, u.terms_note, ${at}
      FROM unnest(${col((r) => r.id)}::text[], ${col((r) => r.name)}::text[], ${col((r) => r.market)}::text[],
        ${col((r) => r.enabled)}::boolean[], ${col((r) => r.robotsVerdict)}::text[], ${col((r) => r.termsVerdict)}::text[],
        ${col((r) => r.termsNote)}::text[]) AS u(id, name, market, enabled, robots_verdict, terms_verdict, terms_note)
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, market = EXCLUDED.market, enabled = EXCLUDED.enabled,
        robots_verdict = EXCLUDED.robots_verdict, terms_verdict = EXCLUDED.terms_verdict, terms_note = EXCLUDED.terms_note,
        checked_at = EXCLUDED.checked_at`;
    // 목록에서 빠진 매체는 끈다(지우지 않는다 — 옛 본문 행이 이름을 가리킨다)
    await prisma.$executeRaw`UPDATE news_outlet SET enabled = false, checked_at = ${at} WHERE enabled AND NOT (id = ANY(${col((r) => r.id)}::text[]))`;
  }

  async enabledOutletIds() {
    const rows = await prisma.newsOutlet.findMany({ where: { enabled: true }, select: { id: true } });
    return new Set(rows.map((r) => r.id));
  }

  async robots(origin: string) {
    const row = await prisma.newsRobots.findUnique({ where: { origin } });
    return row ? { snapshot: { status: row.status, body: row.body }, fetchedAt: row.fetchedAt } : null;
  }

  async saveRobots(origin: string, snapshot: RobotsSnapshot, at: Date) {
    await prisma.$executeRaw`
      INSERT INTO news_robots (origin, status, body, fetched_at) VALUES (${origin}, ${snapshot.status}, ${snapshot.body.slice(0, 200_000)}, ${at})
      ON CONFLICT (origin) DO UPDATE SET status = EXCLUDED.status, body = EXCLUDED.body, fetched_at = EXCLUDED.fetched_at`;
  }

  async feedState(url: string) {
    const row = await prisma.newsFeedState.findUnique({ where: { url }, select: { etag: true, lastModified: true } });
    return row ? { etag: row.etag, lastModified: row.lastModified } : null;
  }

  /** 304 면 검증자를 그대로 둔다(`COALESCE`) — 다음 요청도 같은 검증자로 묻는다 */
  async saveFeedState(url: string, outletId: string, state: { etag: string | null; lastModified: string | null; status: string }, at: Date) {
    await prisma.$executeRaw`
      INSERT INTO news_feed_state (url, outlet_id, etag, last_modified, status, polled_at)
      VALUES (${url}, ${outletId}, ${state.etag}, ${state.lastModified}, ${state.status}, ${at})
      ON CONFLICT (url) DO UPDATE SET outlet_id = EXCLUDED.outlet_id, status = EXCLUDED.status, polled_at = EXCLUDED.polled_at,
        etag = COALESCE(EXCLUDED.etag, news_feed_state.etag), last_modified = COALESCE(EXCLUDED.last_modified, news_feed_state.last_modified)`;
  }

  async saveItems(items: RssItem[], at: Date) {
    const unique = [...new Map(items.map((i) => [i.url, i])).values()];
    if (unique.length === 0) return 0;
    return prisma.$executeRaw`
      INSERT INTO news_rss_item (url, outlet_id, title, published_at, fetched_at)
      SELECT u.url, u.outlet_id, u.title, u.published_at, ${at}
      FROM unnest(${unique.map((i) => i.url)}::text[], ${unique.map((i) => i.outletId)}::text[], ${unique.map((i) => i.title)}::text[],
        ${unique.map((i) => i.publishedAt)}::timestamptz[]) AS u(url, outlet_id, title, published_at)
      ON CONFLICT (url) DO NOTHING`;
  }

  async recentItems(outletIds: string[], since: Date) {
    if (outletIds.length === 0) return [];
    const rows = await prisma.newsRssItem.findMany({
      where: { outletId: { in: outletIds }, publishedAt: { gte: since } },
      select: { url: true, outletId: true, title: true, publishedAt: true },
      take: 20_000,
    });
    return rows;
  }

  async pruneItems(before: Date) {
    return prisma.$executeRaw`DELETE FROM news_rss_item WHERE published_at < ${before}`;
  }

  async pollState(url: string) {
    const row = await prisma.newsFeedState.findUnique({ where: { url }, select: { etag: true, lastModified: true, status: true, polledAt: true } });
    return row ? { etag: row.etag, lastModified: row.lastModified, status: row.status, polledAt: row.polledAt } : null;
  }
}

export class PrismaAiBodyStore implements AiBodyStore {
  async statuses(keys: string[]) {
    if (keys.length === 0) return new Map<string, AiBodyStatus>();
    const rows = await prisma.newsAiBody.findMany({ where: { key: { in: keys } }, select: { key: true, status: true } });
    return new Map(rows.filter((r) => STATUSES.includes(r.status as AiBodyStatus)).map((r) => [r.key, r.status as AiBodyStatus]));
  }

  /**
   * 다시 볼 상태(`unmatched` · `blocked`)만 덮는다 — 받기 시작한 행 · 끝난 행은 그대로.
   * 매체 귀속(`outlet_id`)이 바뀐 것도 바뀐 것이다 — 모음 원천으로 옮긴 옛 `unmatched` 행이 창 안에서 다시 써진다(`SRV-REQ-070`)
   */
  async saveLinks(links: AiBodyLink[], at: Date) {
    const unique = [...new Map(links.map((l) => [l.key, l])).values()];
    if (unique.length === 0) return;
    const col = <T,>(pick: (l: AiBodyLink) => T) => unique.map(pick);
    await prisma.$executeRaw`
      INSERT INTO news_ai_body (key, market, title, title_published_at, outlet_id, via, status, item_url, next_try_at, linked_at, symbols)
      SELECT u.key, u.market, u.title, u.published_at, u.outlet_id, u.via, u.status, u.item_url,
        CASE WHEN u.status = 'pending' THEN ${at}::timestamptz END, ${at},
        COALESCE(string_to_array(NULLIF(u.symbols, ''), ','), '{}')
      FROM unnest(${col((l) => l.key)}::text[], ${col((l) => l.market)}::text[], ${col((l) => l.title)}::text[],
        ${col((l) => l.titlePublishedAt)}::timestamptz[], ${col((l) => l.outletId)}::text[], ${col((l) => l.via)}::text[],
        ${col((l) => l.status)}::text[], ${col((l) => l.itemUrl)}::text[], ${col((l) => l.symbols.join(","))}::text[])
        AS u(key, market, title, published_at, outlet_id, via, status, item_url, symbols)
      ON CONFLICT (key) DO UPDATE SET outlet_id = EXCLUDED.outlet_id, via = EXCLUDED.via, status = EXCLUDED.status,
        item_url = EXCLUDED.item_url, next_try_at = EXCLUDED.next_try_at, linked_at = EXCLUDED.linked_at, symbols = EXCLUDED.symbols
      WHERE news_ai_body.status IN ('unmatched', 'blocked')
        AND (news_ai_body.status, news_ai_body.outlet_id, news_ai_body.item_url, news_ai_body.symbols)
          IS DISTINCT FROM (EXCLUDED.status, EXCLUDED.outlet_id, EXCLUDED.item_url, EXCLUDED.symbols)`;
  }

  async dueForFetch(limit: number, now: Date): Promise<AiBodyDue[]> {
    const rows = await prisma.$queryRaw<Array<{ key: string; outlet_id: string; item_url: string; title: string; attempts: number }>>`
      SELECT key, outlet_id, item_url, title, attempts
      FROM news_ai_body
      WHERE status IN ('pending', 'failed') AND next_try_at <= ${now} AND item_url IS NOT NULL AND outlet_id IS NOT NULL
        -- 지금 켜진 매체만 — 막은 뒤에도 대기 행을 받던 구멍(2026-12-18 디지털애셋 'AI학습 및 활용 금지', SRV-REQ-262)
        AND EXISTS (SELECT 1 FROM news_outlet o WHERE o.id = news_ai_body.outlet_id AND o.enabled)
      ORDER BY next_try_at ASC
      LIMIT ${limit}`;
    return rows.map((r) => ({ key: r.key, outletId: r.outlet_id, itemUrl: r.item_url, title: r.title, attempts: r.attempts }));
  }

  async saveFetched(key: string, result: Parameters<AiBodyStore["saveFetched"]>[1], at: Date) {
    if (result.status === "ok") {
      await prisma.$executeRaw`
        UPDATE news_ai_body SET status = 'ok', paragraphs = ${JSON.stringify(result.paragraphs)}::jsonb, body_hash = ${result.hash},
          body_chars = ${result.chars}, fetched_at = ${at}, next_try_at = NULL
        WHERE key = ${key}`;
      return;
    }
    if (result.status === "failed") {
      // 3회를 넘으면 다시 받을 시각이 없다 — 상태는 failed 로 끝
      await prisma.$executeRaw`
        UPDATE news_ai_body SET status = 'failed', attempts = ${result.attempts}, next_try_at = ${result.nextTryAt}, fetched_at = ${at}
        WHERE key = ${key}`;
      return;
    }
    await prisma.$executeRaw`UPDATE news_ai_body SET status = ${result.status}, fetched_at = ${at}, next_try_at = NULL WHERE key = ${key}`;
  }

  async pendingExtraction(limit: number): Promise<AiBodyForExtraction[]> {
    const rows = await prisma.$queryRaw<
      Array<{ key: string; market: string; title: string; title_published_at: Date; fetched_at: Date; symbols: string[];
        item_url: string; outlet_name: string | null; via: string; paragraphs: unknown; extract_attempts: number }>
    >`
      SELECT b.key, b.market, b.title, b.title_published_at, b.fetched_at, b.item_url,
        -- 같은 기사가 다른 종목 제목으로도 이어졌으면 그 종목까지 — 추출은 한 번이라 먼저 온 제목의 종목만 남던 것(SRV-REQ-273)
        ARRAY(SELECT DISTINCT s FROM news_ai_body a, unnest(a.symbols) s
               WHERE a.key = b.key OR (a.item_url = b.item_url AND a.market = b.market AND a.status = 'ok') ORDER BY s) AS symbols,
        COALESCE(o.name, CASE WHEN b.via = 'dart' THEN ${DART_SOURCE_NAME} END) AS outlet_name, b.via,
        b.paragraphs, b.extract_attempts
      FROM news_ai_body b LEFT JOIN news_outlet o ON o.id = b.outlet_id
      WHERE b.status = 'ok' AND b.extracted_at IS NULL AND b.purged_at IS NULL AND b.via <> 'portal'
        AND b.extract_attempts < ${AI_EXTRACT_MAX_ATTEMPTS} AND b.item_url IS NOT NULL AND cardinality(b.symbols) > 0
        -- 지금 켜진 매체 · DART 원문만 — 막은 매체의 받아 둔 본문을 추출하던 구멍(2026-12-18 디지털애셋 27건, SRV-REQ-262)
        AND (b.via = 'dart' OR o.enabled)
        -- 원문 주소 하나 = 추출 한 번(SRV-REQ-072) — 같은 기사가 여러 제목(구글 검색어 둘 · 매체 RSS 항목)으로 이어져도 사실이 겹치지 않게.
        -- 이미 추출한 행 · 먼저 받은 행이 있으면 건너뛴다(남은 행은 문단 보관 기한에 지워진다). 2026-12-02 실측 겹친 주소 57곳 · 사실 695건
        AND NOT EXISTS (
          SELECT 1 FROM news_ai_body d
          WHERE d.item_url = b.item_url AND d.key <> b.key AND d.status = 'ok'
            AND (d.extracted_at IS NOT NULL OR (d.fetched_at, d.key) < (b.fetched_at, b.key)))
      -- 다시 받은 DART 본문은 다시 받은 때로 줄 선다 — 처음 받은 때(11-14)로 서면 늘 맨 앞이라 오늘 기사 추출이 밀린다(2026-11-17)
      -- 코인 매체 RSS 항목 제목(coin:rss: 키 — SRV-REQ-072)은 원장 제목 뒤에 선다: 하루 LLM 상한(600)을 원장 제목 추출이 먼저 쓰고 남는 몫만
      -- 공식 원천(via official — SRV-REQ-264)도 같은 뒷줄 — 첫 회차 백필(원천당 최대 10건)이 오늘 기사 추출을 밀지 않게
      ORDER BY (b.key LIKE ${COIN_RSS_KEY_PREFIX + "%"} OR b.via = 'official') ASC, COALESCE(b.refetched_at, b.fetched_at) ASC
      LIMIT ${limit}`;
    // 두 번 거른다 — SQL(`via <> 'portal'`)과 도메인 허용 목록. 모르는 via 값이 들어와도 AI 로 가지 않는다
    return rows
      .filter((r) => isAiReadable(r.via) && (r.market === "kr" || r.market === "coin"))
      .map((r) => ({
        key: r.key,
        market: r.market as "kr" | "coin",
        title: r.title,
        publishedAt: r.title_published_at,
        fetchedAt: r.fetched_at,
        symbols: r.symbols,
        url: r.item_url,
        outletName: r.outlet_name ?? "",
        via: r.via as AiBodyVia,
        paragraphs: Array.isArray(r.paragraphs) ? r.paragraphs.filter((p): p is string => typeof p === "string") : [],
        attempts: r.extract_attempts,
      }));
  }

  async markExtraction(key: string, outcome: "done" | "failed", at: Date) {
    if (outcome === "done") {
      await prisma.$executeRaw`UPDATE news_ai_body SET extracted_at = ${at} WHERE key = ${key} AND extracted_at IS NULL`;
      return;
    }
    // 실패 — 상한에 닿으면 끝으로 친다(같은 본문을 하루 종일 다시 보내지 않는다)
    await prisma.$executeRaw`
      UPDATE news_ai_body SET extract_attempts = extract_attempts + 1,
        extracted_at = CASE WHEN extract_attempts + 1 >= ${AI_EXTRACT_MAX_ATTEMPTS} THEN ${at}::timestamptz ELSE NULL END
      WHERE key = ${key} AND extracted_at IS NULL`;
  }

  async saveDisclosures(rows: Parameters<AiBodyStore["saveDisclosures"]>[0], at: Date) {
    if (rows.length === 0) return 0;
    const col = <T,>(pick: (r: (typeof rows)[number]) => T) => rows.map(pick);
    return prisma.$executeRaw`
      INSERT INTO news_ai_body (key, market, title, title_published_at, outlet_id, via, status, item_url, paragraphs, body_hash, body_chars,
        linked_at, fetched_at, symbols, refetched_at)
      SELECT u.key, 'kr', u.title, u.published_at, NULL, 'dart', 'ok', u.url, u.paragraphs::jsonb, u.hash, u.chars, ${at}, ${at},
        string_to_array(u.symbols, ','), ${at}
      FROM unnest(${col((r) => r.key)}::text[], ${col((r) => r.title)}::text[], ${col((r) => r.publishedAt)}::timestamptz[],
        ${col((r) => r.url)}::text[], ${col((r) => JSON.stringify(r.paragraphs))}::text[], ${col((r) => r.hash)}::text[],
        ${col((r) => r.chars)}::int[], ${col((r) => r.symbols.join(","))}::text[])
        AS u(key, title, published_at, url, paragraphs, hash, chars, symbols)
      ON CONFLICT (key) DO NOTHING`;
  }

  async saveOfficial(rows: Parameters<AiBodyStore["saveOfficial"]>[0], at: Date) {
    const unique = [...new Map(rows.map((r) => [r.key, r])).values()];
    if (unique.length === 0) return 0;
    const col = <T,>(pick: (r: (typeof unique)[number]) => T) => unique.map(pick);
    // 한 문장 — 본문이 온 행은 받은 채 ok(fetched_at = 지금 = 사실의 알게 된 시각), 아니면 pending(다음 받기 단계가 원문을 받는다)
    return prisma.$executeRaw`
      INSERT INTO news_ai_body (key, market, title, title_published_at, outlet_id, via, status, item_url, paragraphs, body_hash, body_chars,
        linked_at, fetched_at, next_try_at, symbols)
      SELECT u.key, 'coin', u.title, u.published_at, u.outlet_id, 'official', CASE WHEN u.has_body THEN 'ok' ELSE 'pending' END, u.url,
        COALESCE(u.paragraphs::jsonb, '[]'::jsonb), u.hash, u.chars, ${at},
        CASE WHEN u.has_body THEN ${at}::timestamptz END, CASE WHEN u.has_body THEN NULL ELSE ${at}::timestamptz END,
        string_to_array(u.symbols, ',')
      FROM unnest(${col((r) => r.key)}::text[], ${col((r) => r.title)}::text[], ${col((r) => r.publishedAt)}::timestamptz[],
        ${col((r) => r.outletId)}::text[], ${col((r) => r.url)}::text[], ${col((r) => r.body !== null)}::boolean[],
        ${col((r) => (r.body ? JSON.stringify(r.body.paragraphs) : null))}::text[], ${col((r) => r.body?.hash ?? null)}::text[],
        ${col((r) => r.body?.chars ?? null)}::int[], ${col((r) => r.symbols.join(","))}::text[])
        AS u(key, title, published_at, outlet_id, url, has_body, paragraphs, hash, chars, symbols)
      ON CONFLICT (key) DO NOTHING`;
  }

  async dartBodiesToRefetch(limit: number) {
    const rows = await prisma.$queryRaw<Array<{ key: string }>>`
      SELECT key FROM news_ai_body WHERE via = 'dart' AND status = 'ok' AND refetched_at IS NULL
      ORDER BY title_published_at DESC, key DESC LIMIT ${limit}`;
    return rows.map((r) => ({ key: r.key, rceptNo: r.key.replace(/^dart:/, "") }));
  }

  async markDisclosureMissing(row: { key: string; title: string; publishedAt: Date; symbols: string[]; url: string }, at: Date) {
    await prisma.$executeRaw`
      INSERT INTO news_ai_body (key, market, title, title_published_at, outlet_id, via, status, item_url, linked_at, fetched_at, symbols, refetched_at)
      VALUES (${row.key}, 'kr', ${row.title}, ${row.publishedAt}, NULL, 'dart', 'empty', ${row.url}, ${at}, ${at}, ${row.symbols}::text[], ${at})
      ON CONFLICT (key) DO NOTHING`;
  }

  async dartRefetchedAwaitingExtraction() {
    const rows = await prisma.$queryRaw<Array<{ n: bigint }>>`
      SELECT count(*) AS n FROM news_ai_body
      WHERE via = 'dart' AND status = 'ok' AND refetched_at IS NOT NULL AND extracted_at IS NULL AND purged_at IS NULL
        AND refetched_at > fetched_at`;
    return Number(rows[0]?.n ?? 0);
  }

  async replaceDisclosureBody(row: { key: string; paragraphs: string[]; hash: string; chars: number }, at: Date) {
    await prisma.$executeRaw`
      UPDATE news_ai_body SET paragraphs = ${JSON.stringify(row.paragraphs)}::jsonb, body_hash = ${row.hash}, body_chars = ${row.chars},
        refetched_at = ${at}, extracted_at = NULL, extract_attempts = 0, purged_at = NULL
      WHERE key = ${row.key} AND via = 'dart'`;
  }

  async purgeParagraphs(before: Date, at: Date) {
    return prisma.$executeRaw`
      UPDATE news_ai_body SET paragraphs = '[]'::jsonb, purged_at = ${at}
      WHERE status = 'ok' AND purged_at IS NULL AND (extracted_at IS NOT NULL OR COALESCE(refetched_at, fetched_at) < ${before})`;
  }

  async symbolsWithAllowedTitle(symbols: readonly string[], since: Date): Promise<string[]> {
    if (symbols.length === 0) return [];
    // 한 문장 — 시장 · 게시 시각 인덱스로 창을 좁힌 뒤 종목 배열 겹침(`&&`). 포털 행은 AI 원천이 아니다(`via <> 'portal'`)
    // 원문 주소를 끝내 못 찾은 제목(`unmatched`)은 읽을 원천이 아니다 — 잇기 실패는 본문 덮임(N6)이 센다. 받기 실패(`pending` ·
    // `failed`)는 원천이 있었으므로 센다(2026-12-18 ETC — 맥이 꺼진 사이 매체 RSS 창 밖으로 밀린 토큰포스트 제목 하나, OPS-008)
    const rows = await prisma.$queryRaw<Array<{ symbol: string }>>`
      SELECT DISTINCT s.symbol
      FROM news_ai_body b
      LEFT JOIN news_outlet o ON o.id = b.outlet_id
      CROSS JOIN LATERAL unnest(b.symbols) AS s(symbol)
      WHERE b.market IN ('kr', 'coin') AND b.title_published_at >= ${since}
        AND b.symbols && ${[...symbols]}::text[]
        AND b.via IS DISTINCT FROM 'portal'
        AND b.status <> 'unmatched'
        AND (b.via = 'dart' OR o.enabled)
        AND s.symbol = ANY(${[...symbols]}::text[])`;
    return rows.map((r) => r.symbol);
  }
}
