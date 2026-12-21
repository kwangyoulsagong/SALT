import prisma from "../../shared/infrastructure/prisma";
import {
  KR_NEWS_FRESHNESS_WINDOW_DAYS,
  KR_NEWS_LIVE_LAG_MS,
  KR_PRUNE_BATCH,
  kstDateOf,
  krSectorIndexCodeOf,
  type KrMoveSourceStore,
  type KrNewsKind,
  type KrNewsTitleFact,
  type KrProgramFlowFact,
  type KrSectorIndexFact,
  type KrIndexDailyClose,
  type KrIndexDailyRow,
} from "../domain";

/**
 * 국내 등락 원천 저장소(F016 단계 B · `DB-REQ-041` FR-1 · 4 · 5). 쓰기는 단계 A 와 같이 `unnest` 한 문장 · `ON CONFLICT` —
 * 시각은 `timestamptz AT TIME ZONE 'UTC'`(UTC 벽시계 열). 오류 코드로 흐름을 가르지 않는다(`prisma-database.md`).
 */
/** 실행 원장 작업 이름과 같다(`kr-stock.worker` · 수집 모니터 B1) */
const KR_NEWS_BACKFILL_JOB = "kr-news-backfill";

export class PrismaKrMoveSourceStore implements KrMoveSourceStore {
  async saveNewsTitles(facts: Array<KrNewsTitleFact & { kind: KrNewsKind; promo: boolean }>, at: Date) {
    // 쪽 경계(같은 시각)에서 같은 제목이 두 번 오면 한 문장 안 ON CONFLICT 가 같은 행을 두 번 건드린다 — 먼저 하나로
    const unique = [...new Map(facts.map((f) => [f.serial, f])).values()];
    if (unique.length === 0) return 0;
    const col = <T,>(pick: (f: (typeof unique)[number]) => T) => unique.map(pick);
    const links = unique.flatMap((f) => f.codes.map((code) => ({ serial: f.serial, code, publishedAt: f.publishedAt })));
    // 제목 → 연결 순서, 둘 다 DO NOTHING. 트랜잭션을 열지 않는다(`ddd-infrastructure.md` §7) — 연결이 실패해도 다음 회차가 같은
    // 쪽을 다시 받으면 연결은 받은 제목 전부로 다시 시도한다(이미 있는 제목이어도)
    const inserted = await prisma.$executeRaw`
        INSERT INTO kr_news_title (serial, provider_code, provider_name, kind, category_code, title, promo, published_at, collected_at)
        SELECT u.serial, u.provider_code, u.provider_name, u.kind, u.category_code, u.title, u.promo,
          u.published_at AT TIME ZONE 'UTC', (${at}::timestamptz AT TIME ZONE 'UTC')
        FROM unnest(
          ${col((f) => f.serial)}::text[], ${col((f) => f.providerCode)}::text[], ${col((f) => f.providerName)}::text[],
          ${col((f) => f.kind)}::text[], ${col((f) => f.categoryCode)}::text[], ${col((f) => f.title)}::text[],
          ${col((f) => f.promo)}::boolean[], ${col((f) => f.publishedAt)}::timestamptz[]
        ) AS u(serial, provider_code, provider_name, kind, category_code, title, promo, published_at)
        ON CONFLICT (serial) DO NOTHING`;
    await prisma.$executeRaw`
        INSERT INTO kr_news_title_symbol (serial, code, published_at)
        SELECT u.serial, u.code, u.published_at AT TIME ZONE 'UTC'
        FROM unnest(
          ${links.map((l) => l.serial)}::text[], ${links.map((l) => l.code)}::text[], ${links.map((l) => l.publishedAt)}::timestamptz[]
        ) AS u(serial, code, published_at)
        ON CONFLICT (serial, code) DO NOTHING`;
    return inserted;
  }

  async latestNewsPublishedAt() {
    const row = await prisma.krNewsTitle.findFirst({ orderBy: { publishedAt: "desc" }, select: { publishedAt: true } });
    return row?.publishedAt ?? null;
  }

  // 과거 백필 위치(`SRV-REQ-254`) — 한 행. 뒤로만: 더 이른 위치가 이미 있으면 그대로(한 문장 — 겹친 회차도 앞으로 못 민다)
  async newsBackfillPosition() {
    const row = await prisma.collectorCursor.findUnique({ where: { job: KR_NEWS_BACKFILL_JOB }, select: { position: true } });
    return row?.position ?? null;
  }

  async saveNewsBackfillPosition(position: Date, at: Date) {
    await prisma.$executeRaw`
      INSERT INTO "collector_cursor" ("job", "position", "updated_at") VALUES (${KR_NEWS_BACKFILL_JOB}, ${position}, ${at})
      ON CONFLICT ("job") DO UPDATE SET "position" = EXCLUDED."position", "updated_at" = EXCLUDED."updated_at"
      WHERE EXCLUDED."position" < "collector_cursor"."position"`;
  }

  async earliestNewsPublishedAt() {
    const row = await prisma.krNewsTitle.findFirst({ orderBy: { publishedAt: "asc" }, select: { publishedAt: true } });
    return row?.publishedAt ?? null;
  }

  // 구멍(`SRV-REQ-064`) — 몇 행짜리 표라 Prisma 로 충분하다. 시각 열은 다른 제목 표와 같이 UTC 벽시계
  async openNewsTitleGap(gap: { from: Date; to: Date }) {
    await prisma.krNewsTitleGap.create({ data: { fromAt: gap.from, toAt: gap.to } });
  }

  async newsTitleGaps(limit: number) {
    const rows = await prisma.krNewsTitleGap.findMany({ orderBy: { toAt: "desc" }, take: limit, select: { id: true, fromAt: true, toAt: true } });
    return rows.map((r) => ({ id: r.id, from: r.fromAt, to: r.toAt }));
  }

  async advanceNewsTitleGap(id: string, to: Date) {
    await prisma.krNewsTitleGap.updateMany({ where: { id }, data: { toAt: to } });
  }

  async closeNewsTitleGap(id: string) {
    await prisma.krNewsTitleGap.deleteMany({ where: { id } });
  }

  async newsTitlesForAiBody(since: Date, limit: number) {
    // 게시 시각 인덱스로 창만 읽고, 관련 종목 수는 (serial, code) 기본 키로 센다
    const rows = await prisma.$queryRaw<Array<{ serial: string; provider_name: string; title: string; published_at: Date; codes: string[] }>>`
      SELECT t.serial, t.provider_name, t.title, t.published_at, c.codes
      FROM kr_news_title t
      CROSS JOIN LATERAL (SELECT array_agg(s.code ORDER BY s.code) AS codes FROM kr_news_title_symbol s WHERE s.serial = t.serial) c
      WHERE t.published_at >= (${since}::timestamptz AT TIME ZONE 'UTC') AND t.kind = 'news' AND NOT t.promo
        AND cardinality(c.codes) BETWEEN 1 AND 2
      ORDER BY t.published_at ASC
      LIMIT ${limit}`;
    return rows.map((r) => ({ serial: r.serial, providerName: r.provider_name, title: r.title, publishedAt: r.published_at, codes: r.codes }));
  }

  async newsCollectedAt() {
    // 매분 수집 행만(게시 뒤 하루 안에 받은 것) · 최근 8일 게시 범위만 — `KR_NEWS_LIVE_LAG_MS` 머리 주석
    const since = new Date(Date.now() - KR_NEWS_FRESHNESS_WINDOW_DAYS * 86_400_000);
    const rows = await prisma.$queryRaw<Array<{ at: Date | null }>>`
      SELECT max(collected_at) AS at FROM kr_news_title
      WHERE published_at > (${since}::timestamptz AT TIME ZONE 'UTC')
        AND collected_at < published_at + (${KR_NEWS_LIVE_LAG_MS} * interval '1 millisecond')`;
    return rows[0]?.at ?? null;
  }

  async newsTitle(serial: string, code: string) {
    // 연결 PK(serial, code) 로 그 종목에 걸린 제목인지 확인 → 제목 PK
    const rows = await prisma.$queryRaw<Array<{ kind: string; title: string; published_at: Date }>>`
      SELECT t.kind, t.title, t.published_at
      FROM kr_news_title_symbol s
      JOIN kr_news_title t ON t.serial = s.serial
      WHERE s.serial = ${serial} AND s.code = ${code} AND NOT t.promo`;
    const row = rows[0];
    if (!row) return null;
    return { kind: (row.kind === "disclosure" ? "disclosure" : "news") as KrNewsKind, title: row.title, publishedAt: row.published_at };
  }

  async searchNewsTitles(q: string, since: Date, limit: number) {
    // published_at 인덱스로 창(일주일, 수천 행)을 자르고 그 안에서 ILIKE. % _ \ 는 글자로(검색어는 사용자 입력)
    const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    const rows = await prisma.$queryRaw<
      Array<{
        serial: string;
        kind: string;
        provider_name: string;
        published_at: Date;
        title: string;
        related: Array<{ code: string; name: string; change_rate: string | null }> | null;
      }>
    >`
      SELECT t.serial, t.kind, t.provider_name, t.published_at, t.title,
        (SELECT json_agg(json_build_object('code', r.code, 'name', m.name, 'change_rate',
            -- 유니버스에서 빠져 멈춘 종목의 몇 주 전 등락률은 싣지 않는다(SRV-REQ-272)
            CASE WHEN q.price_updated_at > (SELECT max(price_updated_at) FROM kr_stock_quotes) - interval '20 hours' THEN q.change_rate::text END) ORDER BY r.code)
           FROM kr_news_title_symbol r
           JOIN kr_stock_master m ON m.code = r.code
           LEFT JOIN kr_stock_quotes q ON q.code = r.code
          WHERE r.serial = t.serial) AS related
      FROM kr_news_title t
      WHERE t.published_at >= (${since}::timestamptz AT TIME ZONE 'UTC') AND NOT t.promo AND t.title ILIKE ${pattern}
      ORDER BY t.published_at DESC, t.serial DESC
      LIMIT ${limit}`;
    return rows.map((r) => ({
      serial: r.serial,
      kind: (r.kind === "disclosure" ? "disclosure" : "news") as KrNewsKind,
      providerName: r.provider_name,
      publishedAt: r.published_at,
      title: r.title,
      related: (r.related ?? []).map((x) => ({
        code: x.code,
        name: x.name,
        changeRate: x.change_rate === null ? null : Number(x.change_rate),
      })),
    }));
  }

  async sectorBoard() {
    const rows = await prisma.$queryRaw<
      Array<{ code: string; name: string | null; trade_date: Date; change_rate: number; updated_at: Date }>
    >`
      SELECT q.code, n.name, q.trade_date, q.change_rate::float8 AS change_rate, q.updated_at
      FROM kr_sector_index_quote q
      LEFT JOIN kr_index_name n ON n.code = q.code`;
    return rows.map((r) => ({
      code: r.code,
      name: r.name,
      tradeDate: r.trade_date.toISOString().slice(0, 10),
      changeRate: r.change_rate,
      updatedAt: r.updated_at,
    }));
  }

  async newsTitles(code: string, since: Date, limit: number) {
    // (code, published_at desc) 인덱스로 그 종목 오늘 연결만 → 제목 PK. 광고성은 여기서 뺀다
    const rows = await prisma.$queryRaw<
      Array<{
        serial: string;
        kind: string;
        provider_name: string;
        published_at: Date;
        title: string;
        related: Array<{ code: string; name: string; change_rate: string | null }> | null;
      }>
    >`
      SELECT t.serial, t.kind, t.provider_name, t.published_at, t.title,
        -- 관련 종목(뉴스 모달 칩, FE-REQ-065) — 같은 market 표(마스터 이름 · 시세 등락률). 마스터에 없는 코드(ETN 등)는 뺀다
        (SELECT json_agg(json_build_object('code', r.code, 'name', m.name, 'change_rate',
            -- 유니버스에서 빠져 멈춘 종목의 몇 주 전 등락률은 싣지 않는다(SRV-REQ-272)
            CASE WHEN q.price_updated_at > (SELECT max(price_updated_at) FROM kr_stock_quotes) - interval '20 hours' THEN q.change_rate::text END) ORDER BY r.code)
           FROM kr_news_title_symbol r
           JOIN kr_stock_master m ON m.code = r.code
           LEFT JOIN kr_stock_quotes q ON q.code = r.code
          WHERE r.serial = t.serial) AS related
      FROM kr_news_title_symbol s
      JOIN kr_news_title t ON t.serial = s.serial
      WHERE s.code = ${code} AND s.published_at >= (${since}::timestamptz AT TIME ZONE 'UTC') AND NOT t.promo
      ORDER BY s.published_at DESC, t.serial DESC
      LIMIT ${limit}`;
    return rows.map((r) => ({
      serial: r.serial,
      kind: (r.kind === "disclosure" ? "disclosure" : "news") as KrNewsKind,
      providerName: r.provider_name,
      publishedAt: r.published_at,
      title: r.title,
      related: (r.related ?? []).map((x) => ({
        code: x.code,
        name: x.name,
        changeRate: x.change_rate === null ? null : Number(x.change_rate),
      })),
    }));
  }

  async sectorIndexCodes(codes: string[]) {
    const result = new Map<string, string>();
    if (codes.length === 0) return result;
    const rows = await prisma.krStockMaster.findMany({
      where: { code: { in: codes } },
      select: { code: true, sectorCode: true, sectorMidCode: true },
    });
    for (const r of rows) {
      const sector = krSectorIndexCodeOf(r.sectorCode, r.sectorMidCode);
      if (sector) result.set(r.code, sector);
    }
    return result;
  }

  async upsertSectorIndices(facts: KrSectorIndexFact[], at: Date) {
    if (facts.length === 0) return;
    const tradeDate = kstDateOf(at);
    const col = <T,>(pick: (f: KrSectorIndexFact) => T) => facts.map(pick);
    // 두 문장 — 둘 다 같은 값으로 덮어 멱등이라 트랜잭션 없이 다음 회차가 맞춘다
    await prisma.$executeRaw`
        INSERT INTO kr_sector_index_quote (code, trade_date, value, change, change_rate, updated_at)
        SELECT u.code, ${tradeDate}::date, u.value, u.change, u.change_rate, (${at}::timestamptz AT TIME ZONE 'UTC')
        FROM unnest(${col((f) => f.code)}::text[], ${col((f) => f.value)}::numeric[], ${col((f) => f.change)}::numeric[],
          ${col((f) => f.changeRate)}::numeric[]) AS u(code, value, change, change_rate)
        ON CONFLICT (code) DO UPDATE SET trade_date = EXCLUDED.trade_date, value = EXCLUDED.value, change = EXCLUDED.change,
          change_rate = EXCLUDED.change_rate, updated_at = EXCLUDED.updated_at`;
    // 같은 거래일은 마지막 값이 덮는다 — 장이 끝나면 그 값이 종가다
    await prisma.$executeRaw`
        INSERT INTO kr_sector_index_daily (code, trade_date, close, change_rate, updated_at)
        SELECT u.code, ${tradeDate}::date, u.value, u.change_rate, (${at}::timestamptz AT TIME ZONE 'UTC')
        FROM unnest(${col((f) => f.code)}::text[], ${col((f) => f.value)}::numeric[], ${col((f) => f.changeRate)}::numeric[])
          AS u(code, value, change_rate)
        ON CONFLICT (code, trade_date) DO UPDATE SET close = EXCLUDED.close, change_rate = EXCLUDED.change_rate,
          updated_at = EXCLUDED.updated_at`;
  }

  async upsertIndexDaily(code: string, rows: KrIndexDailyRow[], at: Date) {
    if (rows.length === 0) return;
    // 기간별 시세(공식 종가)가 장중 마지막 값(15:40 회차)을 덮는다 — 같은 값이면 멱등
    await prisma.$executeRaw`
        INSERT INTO kr_sector_index_daily (code, trade_date, close, change_rate, updated_at)
        SELECT ${code}, u.trade_date, u.close, u.change_rate, (${at}::timestamptz AT TIME ZONE 'UTC')
        FROM unnest(${rows.map((r) => r.tradeDate)}::date[], ${rows.map((r) => r.close)}::numeric[],
          ${rows.map((r) => r.changeRate)}::numeric[]) AS u(trade_date, close, change_rate)
        ON CONFLICT (code, trade_date) DO UPDATE SET close = EXCLUDED.close, change_rate = EXCLUDED.change_rate,
          updated_at = EXCLUDED.updated_at`;
  }

  async upsertIndexNames(names: Array<{ code: string; name: string }>, at: Date) {
    if (names.length === 0) return;
    await prisma.$executeRaw`
        INSERT INTO kr_index_name (code, name, updated_at)
        SELECT u.code, u.name, (${at}::timestamptz AT TIME ZONE 'UTC')
        FROM unnest(${names.map((n) => n.code)}::text[], ${names.map((n) => n.name)}::text[]) AS u(code, name)
        ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, updated_at = EXCLUDED.updated_at`;
  }

  async indexNames(codes: string[]) {
    if (codes.length === 0) return new Map<string, string>();
    const rows = await prisma.krIndexName.findMany({ where: { code: { in: codes } }, select: { code: true, name: true } });
    return new Map(rows.map((r) => [r.code, r.name]));
  }

  async indexDailyCoverage(codes: string[]) {
    const result = new Map<string, { count: number; earliest: KrIndexDailyClose; latest: KrIndexDailyClose }>();
    if (codes.length === 0) return result;
    // 지수 10여 개 × 하루 한 행 — PK (code, trade_date) 앞부분으로 한 문장
    const rows = await prisma.$queryRaw<
      { code: string; count: bigint; earliest_date: Date; earliest_close: string; latest_date: Date; latest_close: string }[]
    >`
        SELECT code, count(*) AS count,
          (array_agg(trade_date ORDER BY trade_date))[1] AS earliest_date,
          ((array_agg(close ORDER BY trade_date))[1])::text AS earliest_close,
          (array_agg(trade_date ORDER BY trade_date DESC))[1] AS latest_date,
          ((array_agg(close ORDER BY trade_date DESC))[1])::text AS latest_close
        FROM kr_sector_index_daily WHERE code = ANY(${codes}::text[]) GROUP BY code`;
    for (const r of rows) {
      result.set(r.code, {
        count: Number(r.count),
        earliest: { tradeDate: r.earliest_date.toISOString().slice(0, 10), close: Number(r.earliest_close) },
        latest: { tradeDate: r.latest_date.toISOString().slice(0, 10), close: Number(r.latest_close) },
      });
    }
    return result;
  }

  async sectorIndices(codes: string[]) {
    if (codes.length === 0) return [];
    const rows = await prisma.krSectorIndexQuote.findMany({ where: { code: { in: codes } } });
    return rows.map((r) => ({
      code: r.code,
      tradeDate: r.tradeDate.toISOString().slice(0, 10),
      value: Number(r.value),
      change: Number(r.change),
      changeRate: Number(r.changeRate),
      updatedAt: r.updatedAt,
    }));
  }

  async appendProgramFlows(facts: KrProgramFlowFact[], at: Date) {
    const unique = [...new Map(facts.map((f) => [`${f.code}|${f.at.getTime()}`, f])).values()];
    if (unique.length === 0) return;
    const col = <T,>(pick: (f: KrProgramFlowFact) => T) => unique.map(pick);
    await prisma.$executeRaw`
      INSERT INTO kr_flow_intraday (code, at, program_net_quantity, program_net_value, program_buy_value, program_sell_value, collected_at)
      SELECT u.code, u.at AT TIME ZONE 'UTC', u.qty, u.net, u.buy, u.sell, (${at}::timestamptz AT TIME ZONE 'UTC')
      FROM unnest(
        ${col((f) => f.code)}::text[], ${col((f) => f.at)}::timestamptz[], ${col((f) => f.netQuantity.toString())}::bigint[],
        ${col((f) => f.netValue)}::numeric[], ${col((f) => f.buyValue)}::numeric[], ${col((f) => f.sellValue)}::numeric[]
      ) AS u(code, at, qty, net, buy, sell)
      ON CONFLICT (code, at) DO NOTHING`;
  }

  async latestProgramFlow(code: string, since: Date) {
    const row = await prisma.krFlowIntraday.findFirst({
      where: { code, at: { gte: since } },
      orderBy: { at: "desc" },
    });
    if (!row) return null;
    return {
      code: row.code,
      at: row.at,
      netQuantity: row.programNetQuantity,
      netValue: Number(row.programNetValue),
      buyValue: Number(row.programBuyValue),
      sellValue: Number(row.programSellValue),
      collectedAt: row.collectedAt,
    };
  }

  async prune(cutoffs: { news: Date; flows: Date; viEvents: Date }) {
    // 나눠 지운다 — 한 번에 지우면 긴 트랜잭션 + 대량 죽은 튜플(`performance-database.md` §8). 연결 표는 FK CASCADE
    const drain = async (remove: () => Promise<number>) => {
      let total = 0;
      for (;;) {
        const n = await remove();
        total += n;
        if (n < KR_PRUNE_BATCH) return total;
      }
    };
    const news = await drain(() => prisma.$executeRaw`
      DELETE FROM kr_news_title WHERE serial IN (
        SELECT serial FROM kr_news_title WHERE published_at < (${cutoffs.news}::timestamptz AT TIME ZONE 'UTC') LIMIT ${KR_PRUNE_BATCH})`);
    const flows = await drain(() => prisma.$executeRaw`
      DELETE FROM kr_flow_intraday WHERE (code, at) IN (
        SELECT code, at FROM kr_flow_intraday WHERE at < (${cutoffs.flows}::timestamptz AT TIME ZONE 'UTC') LIMIT ${KR_PRUNE_BATCH})`);
    const viEvents = await drain(() => prisma.$executeRaw`
      DELETE FROM kr_vi_event WHERE (code, triggered_at) IN (
        SELECT code, triggered_at FROM kr_vi_event WHERE triggered_at < (${cutoffs.viEvents}::timestamptz AT TIME ZONE 'UTC')
        LIMIT ${KR_PRUNE_BATCH})`);
    return { news, flows, viEvents };
  }
}
