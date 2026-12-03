import { Prisma } from "@prisma/client";

import prisma from "../../shared/infrastructure/prisma";
import type {
  KrIntradayPoint,
  KrLogoSource,
  Candle,
  KrCalendarSource,
  KrMarket,
  KrMarketCalendarStore,
  KrMarketDay,
  KrMinuteDayMark,
  KrQuoteFeed,
  KrStockListing,
  KrStockQuoteFact,
  KrStockStore,
  KrTick,
  StoredKrStockQuote,
} from "../domain";

/**
 * 국내 주식 저장소(F011 · `DB-REQ-033`).
 *
 * ## 쓰기는 배치 한 문장
 *
 * 마스터 약 4,400행 · 일봉 페이지 100행 · 현재가 회차 50행을 Prisma `upsert` 로 쓰면 행마다 왕복이다
 * (마스터 하나에 4,400 왕복). `unnest` 로 배열을 펴서 `INSERT … ON CONFLICT` 한 번으로 쓴다 — 멱등이고
 * (같은 키 재실행은 행을 늘리지 않는다) 왕복은 한 번이다.
 *
 * ## 시각은 `timestamptz` 로 받아 UTC 로 바꿔 넣는다
 *
 * 컬럼은 `TIMESTAMP(3)`(시간대 없음)이고 Prisma 는 거기에 **UTC 벽시계**를 쓴다. 원시 SQL 에서 JS `Date` 를
 * `::timestamp` 로 받으면 DB 세션 시간대(로컬은 `Asia/Seoul`)의 벽시계가 들어가 9시간 어긋난다 — 첫 판이
 * 그랬다(2026-10-07, 일봉이 `00:00Z` 로 저장). 그래서 전부 `::timestamptz AT TIME ZONE 'UTC'` 다.
 */

const dec = (v: number | null) => (v === null ? null : new Prisma.Decimal(v));
const toNum = (v: Prisma.Decimal | null) => (v === null ? null : Number(v));

/** 마스터 배치 크기 — 파라미터 배열 13개 × 1,000 행이면 한 문장이 충분히 작다 */
const MASTER_CHUNK = 1_000;

export class PrismaKrStockStore implements KrStockStore {
  async upsertListings(listings: KrStockListing[], syncedAt: Date) {
    for (let i = 0; i < listings.length; i += MASTER_CHUNK) {
      const chunk = listings.slice(i, i + MASTER_CHUNK);
      const col = <T,>(pick: (l: KrStockListing) => T) => chunk.map(pick);
      await prisma.$executeRaw`
        INSERT INTO kr_stock_master (code, standard_code, name, market, group_code, sector_code, sector_mid_code, base_price,
          shares_outstanding, market_cap, is_halted, is_liquidation, is_administrative, warn_code, overheat_code, is_preferred,
          listed_at, delisted_at, synced_at)
        SELECT u.*, NULL::timestamp, (${syncedAt}::timestamptz AT TIME ZONE 'UTC') FROM unnest(
          ${col((l) => l.code)}::text[], ${col((l) => l.standardCode)}::text[], ${col((l) => l.name)}::text[],
          ${col((l) => l.market)}::text[], ${col((l) => l.groupCode)}::text[], ${col((l) => l.sectorCode)}::text[],
          ${col((l) => l.sectorMidCode)}::text[], ${col((l) => l.basePrice)}::numeric[], ${col((l) => l.sharesOutstanding)}::bigint[],
          ${col((l) => l.marketCap)}::numeric[], ${col((l) => l.isHalted)}::boolean[],
          ${col((l) => l.isLiquidation)}::boolean[],
          ${col((l) => l.isAdministrative)}::boolean[], ${col((l) => l.warnCode)}::text[],
          ${col((l) => l.overheatCode)}::text[], ${col((l) => l.isPreferred)}::boolean[],
          ${col((l) => l.listedAt)}::date[]
        ) AS u
        ON CONFLICT (code) DO UPDATE SET
          standard_code = EXCLUDED.standard_code, name = EXCLUDED.name, market = EXCLUDED.market,
          group_code = EXCLUDED.group_code, sector_code = EXCLUDED.sector_code,
          sector_mid_code = EXCLUDED.sector_mid_code, base_price = EXCLUDED.base_price,
          shares_outstanding = EXCLUDED.shares_outstanding, market_cap = EXCLUDED.market_cap,
          is_halted = EXCLUDED.is_halted, is_liquidation = EXCLUDED.is_liquidation, is_administrative = EXCLUDED.is_administrative,
          warn_code = EXCLUDED.warn_code, overheat_code = EXCLUDED.overheat_code,
          is_preferred = EXCLUDED.is_preferred, listed_at = EXCLUDED.listed_at,
          delisted_at = NULL, synced_at = EXCLUDED.synced_at`;
    }
  }

  async markDelistedExcept(codes: string[], at: Date) {
    return prisma.$executeRaw`
      UPDATE kr_stock_master SET delisted_at = (${at}::timestamptz AT TIME ZONE 'UTC')
      WHERE delisted_at IS NULL AND NOT (code = ANY(${codes}::text[]))`;
  }

  /** `(group_code, market_cap)` 인덱스를 역순으로 탄다 — ST 만 정렬하고 n 행에서 멈춘다 */
  async topByMarketCap(n: number) {
    const rows = await prisma.krStockMaster.findMany({
      where: { groupCode: "ST", delistedAt: null, isPreferred: false, marketCap: { not: null } },
      orderBy: { marketCap: "desc" },
      take: n,
      select: { code: true },
    });
    return rows.map((row) => row.code);
  }

  async watchedCodes() {
    const rows = await prisma.investmentWatchlist.findMany({
      where: { assetType: "kr_stock" },
      distinct: ["symbol"],
      select: { symbol: true },
    });
    return rows.map((row) => row.symbol);
  }

  async upsertQuotes(facts: KrStockQuoteFact[], feed: KrQuoteFeed, at: Date) {
    if (facts.length === 0) return;
    const col = <T,>(pick: (f: KrStockQuoteFact) => T) => facts.map(pick);
    await prisma.$executeRaw`
      INSERT INTO kr_stock_quotes (code, price, change, change_rate, volume, trade_value, market_cap, base_price,
        upper_limit, lower_limit, status_code, warn_code, is_halted, per, pbr, eps, bps, week52_high, week52_low,
        foreign_rate, open_price, high_price, low_price, vi_code, caution_flag, managed_flag, liquidation_flag,
        short_overheat_flag, feed, price_updated_at)
      SELECT u.*, ${feed}, (${at}::timestamptz AT TIME ZONE 'UTC') FROM unnest(
        ${col((f) => f.code)}::text[], ${col((f) => f.price)}::numeric[], ${col((f) => f.change)}::numeric[],
        ${col((f) => f.changeRate)}::numeric[], ${col((f) => f.volume)}::bigint[], ${col((f) => f.tradeValue)}::numeric[],
        ${col((f) => f.marketCap)}::numeric[], ${col((f) => f.basePrice)}::numeric[], ${col((f) => f.upperLimit)}::numeric[],
        ${col((f) => f.lowerLimit)}::numeric[], ${col((f) => f.statusCode)}::text[], ${col((f) => f.warnCode)}::text[],
        ${col((f) => f.isHalted)}::boolean[], ${col((f) => f.per)}::numeric[], ${col((f) => f.pbr)}::numeric[],
        ${col((f) => f.eps)}::numeric[], ${col((f) => f.bps)}::numeric[], ${col((f) => f.week52High)}::numeric[],
        ${col((f) => f.week52Low)}::numeric[], ${col((f) => f.foreignRate)}::numeric[],
        ${col((f) => f.openPrice)}::numeric[], ${col((f) => f.highPrice)}::numeric[], ${col((f) => f.lowPrice)}::numeric[],
        ${col((f) => f.viCode)}::text[], ${col((f) => f.cautionFlag)}::boolean[], ${col((f) => f.managedFlag)}::boolean[],
        ${col((f) => f.liquidationFlag)}::boolean[], ${col((f) => f.shortOverheatFlag)}::boolean[]
      ) AS u(code, price, change, change_rate, volume, trade_value, market_cap, base_price, upper_limit, lower_limit,
        status_code, warn_code, is_halted, per, pbr, eps, bps, week52_high, week52_low, foreign_rate,
        open_price, high_price, low_price, vi_code, caution_flag, managed_flag, liquidation_flag, short_overheat_flag)
      -- 마스터에 없는 코드는 넣지 않는다(FK) — 관심 목록에 남은 상폐 종목 같은 경우
      WHERE EXISTS (SELECT 1 FROM kr_stock_master m WHERE m.code = u.code)
      ON CONFLICT (code) DO UPDATE SET
        price = EXCLUDED.price, change = EXCLUDED.change, change_rate = EXCLUDED.change_rate,
        volume = EXCLUDED.volume, trade_value = EXCLUDED.trade_value, market_cap = EXCLUDED.market_cap,
        base_price = EXCLUDED.base_price, upper_limit = EXCLUDED.upper_limit, lower_limit = EXCLUDED.lower_limit,
        status_code = EXCLUDED.status_code, warn_code = EXCLUDED.warn_code, is_halted = EXCLUDED.is_halted,
        per = EXCLUDED.per, pbr = EXCLUDED.pbr, eps = EXCLUDED.eps, bps = EXCLUDED.bps,
        week52_high = EXCLUDED.week52_high, week52_low = EXCLUDED.week52_low,
        foreign_rate = EXCLUDED.foreign_rate, price_updated_at = EXCLUDED.price_updated_at,
        open_price = EXCLUDED.open_price, high_price = EXCLUDED.high_price, low_price = EXCLUDED.low_price,
        vi_code = EXCLUDED.vi_code, caution_flag = EXCLUDED.caution_flag, managed_flag = EXCLUDED.managed_flag,
        liquidation_flag = EXCLUDED.liquidation_flag, short_overheat_flag = EXCLUDED.short_overheat_flag,
        -- 마지막 체결(F016 단계 A · FR-6) — 현재가 응답엔 체결 시각이 없다. 누적 거래량이 늘었으면 이 회차 시각, 그대로면 앞 값
        -- (실시간 체결이 쓴 정확한 시각 포함)을 남긴다. 오차는 폴링 간격(1분) 안
        last_trade_at = CASE WHEN EXCLUDED.volume > kr_stock_quotes.volume THEN EXCLUDED.price_updated_at
                             ELSE kr_stock_quotes.last_trade_at END,
        -- 실시간이 90초 안에 쓴 종목은 폴링 보충(5분마다)이 출처 표시를 되돌리지 않는다
        feed = CASE WHEN kr_stock_quotes.feed = 'realtime'
                     AND kr_stock_quotes.price_updated_at > EXCLUDED.price_updated_at - interval '90 seconds'
                    THEN 'realtime' ELSE EXCLUDED.feed END`;
  }

  async quotes(query: { codes?: string[]; limit: number; offset: number }) {
    const rows = await prisma.krStockQuote.findMany({
      where: query.codes ? { code: { in: query.codes } } : undefined,
      include: { master: { select: QUOTE_MASTER_FIELDS } },
      orderBy: [{ marketCap: { sort: "desc", nulls: "last" } }, { code: "asc" }],
      skip: query.offset,
      take: query.limit,
    });
    return rows.map(toStoredQuote);
  }

  async quote(code: string) {
    const row = await prisma.krStockQuote.findUnique({
      where: { code },
      include: { master: { select: QUOTE_MASTER_FIELDS } },
    });
    return row ? toStoredQuote(row) : null;
  }

  async logoTargets(codes: string[], checkedBefore: Date) {
    if (codes.length === 0) return [];
    const rows = await prisma.krStockMaster.findMany({
      where: {
        code: { in: codes },
        delistedAt: null,
        OR: [{ logoCheckedAt: null }, { logoCheckedAt: { lt: checkedBefore } }],
      },
      select: { code: true, market: true, homepage: true, homepageCheckedAt: true },
    });
    return rows.map((row) => ({ ...row, market: row.market as KrMarket }));
  }

  /** `code` 기본키 `in` 조회 한 번 — 사례 수(그룹당 3)만큼이라 작다 */
  async labels(codes: string[]) {
    if (codes.length === 0) return [];
    const rows = await prisma.krStockMaster.findMany({
      where: { code: { in: codes } },
      select: { code: true, name: true, market: true, homepage: true, logoSource: true },
    });
    return rows.map((row) => ({
      ...row,
      market: row.market as KrMarket,
      logoSource: (row.logoSource as KrLogoSource | null) ?? null,
    }));
  }

  async saveLogo(code: string, result: { homepage?: string | null; logoSource: KrLogoSource; checkedAt: Date }) {
    await prisma.krStockMaster.update({
      where: { code },
      data: {
        ...(result.homepage !== undefined ? { homepage: result.homepage, homepageCheckedAt: result.checkedAt } : {}),
        logoSource: result.logoSource,
        logoCheckedAt: result.checkedAt,
      },
    });
  }

  async findListing(code: string) {
    const row = await prisma.krStockMaster.findFirst({
      where: { code, delistedAt: null },
      select: { code: true, name: true, market: true },
    });
    return row ? { ...row, market: row.market as KrMarket } : null;
  }

  /**
   * 기준 종가 — 종목별로 **그 종목 시세 날짜(KST) 이전** 일봉을 최신순으로 세어 `n` 번째. 당일 봉(장중 · 마감 뒤 관측)은
   * 세지 않는다: 1 = 직전 거래일 종가라 전일 대비와 같은 기준이 된다. `(symbol, timeframe, timestamp)` 인덱스를 탄다
   */
  async baselineCloses(codes: string[], tradingDaysBack: number) {
    const closes = new Map<string, number>();
    if (codes.length === 0) return closes;
    const rows = await prisma.$queryRaw<Array<{ symbol: string; close: Prisma.Decimal }>>`
      SELECT symbol, close FROM (
        SELECT ph.symbol, ph.close,
          row_number() OVER (PARTITION BY ph.symbol ORDER BY ph.timestamp DESC) AS rn
        FROM price_history ph
        JOIN kr_stock_quotes q ON q.code = ph.symbol
        WHERE ph.asset_type = 'kr_stock' AND ph.timeframe = '1d' AND ph.symbol = ANY(${codes}::text[])
          AND (ph.timestamp AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Seoul')::date
            < (q.price_updated_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Seoul')::date
      ) x WHERE rn = ${tradingDaysBack}`;
    for (const row of rows) closes.set(row.symbol, Number(row.close));
    return closes;
  }

  /** 마스터 4,400행 — 접두 · 부분 일치를 순차 스캔으로 해도 1ms 대(실측은 검증 보고). 코드 일치를 앞에 */
  async search(q: string, limit: number) {
    const rows = await prisma.krStockMaster.findMany({
      where: {
        delistedAt: null,
        OR: [{ code: { startsWith: q.toUpperCase() } }, { name: { contains: q, mode: "insensitive" } }],
      },
      orderBy: [{ marketCap: { sort: "desc", nulls: "last" } }],
      take: limit,
      select: { code: true, name: true, market: true },
    });
    return rows.map((row) => ({ ...row, market: row.market as KrMarket }));
  }

  async commonStockListings() {
    return prisma.krStockMaster.findMany({
      where: { groupCode: "ST", delistedAt: null, isPreferred: false },
      orderBy: { code: "asc" },
      select: { code: true, listedAt: true },
    });
  }

  async dailyCandleRange(codes: string[]) {
    const range = new Map<string, { earliest: Date; latest: Date }>();
    if (codes.length === 0) return range;
    const rows = await prisma.priceHistory.groupBy({
      by: ["symbol"],
      where: { symbol: { in: codes }, timeframe: "1d", assetType: "kr_stock" },
      _min: { timestamp: true },
      _max: { timestamp: true },
    });
    for (const row of rows) {
      if (row._min.timestamp && row._max.timestamp) {
        range.set(row.symbol, { earliest: row._min.timestamp, latest: row._max.timestamp });
      }
    }
    return range;
  }

  async edgeDailyCloses(codes: string[], edge: "earliest" | "latest", days: number) {
    const closes = new Map<string, Array<{ timestamp: Date; close: number }>>();
    if (codes.length === 0) return closes;
    // 종목마다 자기 첫 · 마지막 봉에서 — 오래 멈춘 종목 때문에 전 종목 창이 넓어지지 않게. 종목별 LATERAL 로
    // (symbol, timeframe, timestamp) 인덱스 범위를 읽는다 — 유니버스 50종목 3.8ms · 전 종목 2,603 약 1.6s(회차당 한 번)
    const latest = edge === "latest";
    const rows = await prisma.$queryRaw<Array<{ symbol: string; timestamp: Date; close: Prisma.Decimal }>>`
      SELECT c.symbol, p.timestamp, p.close
      FROM unnest(${codes}::text[]) AS c(symbol)
      CROSS JOIN LATERAL (
        SELECT min(timestamp) AS earliest, max(timestamp) AS latest FROM price_history
        WHERE symbol = c.symbol AND timeframe = '1d' AND asset_type = 'kr_stock'
      ) e
      CROSS JOIN LATERAL (
        SELECT timestamp, close FROM price_history p
        WHERE p.symbol = c.symbol AND p.timeframe = '1d' AND p.asset_type = 'kr_stock'
          AND p.timestamp BETWEEN
            (CASE WHEN ${latest} THEN e.latest - make_interval(days => ${days}::int) ELSE e.earliest END) AND
            (CASE WHEN ${latest} THEN e.latest ELSE e.earliest + make_interval(days => ${days}::int) END)
      ) p
      ORDER BY c.symbol, p.timestamp`;
    for (const row of rows) {
      const list = closes.get(row.symbol) ?? [];
      list.push({ timestamp: row.timestamp, close: Number(row.close) });
      closes.set(row.symbol, list);
    }
    return closes;
  }

  /**
   * 새 이력에 없는 날을 지우고 나머지를 덮는다 — **한 문장**이라 중간에 실패해도 옛 이력이 그대로 남는다.
   * 빈 배열이면 아무것도 안 한다(받기 실패를 "봉 없음"으로 읽어 다 지우지 않게)
   */
  async replaceDailyCandles(code: string, candles: Candle[]) {
    if (candles.length === 0) return;
    const col = <T,>(pick: (c: Candle) => T) => candles.map(pick);
    await prisma.$executeRaw`
      WITH gone AS (
        DELETE FROM price_history
        WHERE symbol = ${code} AND asset_type = 'kr_stock' AND timeframe = '1d'
          AND timestamp <> ALL (SELECT ts AT TIME ZONE 'UTC' FROM unnest(${col((c) => c.timestamp)}::timestamptz[]) AS t(ts))
      )
      INSERT INTO price_history (id, symbol, asset_type, timeframe, open, high, low, close, volume, timestamp)
      SELECT gen_random_uuid()::text, ${code}, 'kr_stock'::"AssetType", '1d', u.open, u.high, u.low, u.close, u.volume,
        u.ts AT TIME ZONE 'UTC'
      FROM unnest(
        ${col((c) => c.open)}::numeric[], ${col((c) => c.high)}::numeric[], ${col((c) => c.low)}::numeric[],
        ${col((c) => c.close)}::numeric[], ${col((c) => c.volume)}::numeric[], ${col((c) => c.timestamp)}::timestamptz[]
      ) AS u(open, high, low, close, volume, ts)
      ON CONFLICT (symbol, timeframe, timestamp) DO UPDATE SET
        open = EXCLUDED.open, high = EXCLUDED.high, low = EXCLUDED.low, close = EXCLUDED.close, volume = EXCLUDED.volume
        -- 값이 같으면 쓰지 않는다 — 창 전체를 다시 받아도 바뀐 봉(마지막 몇 개)만 쓴다(장중 504, 2026-11-10 DB-REQ-017)
        WHERE (price_history.open, price_history.high, price_history.low, price_history.close, price_history.volume)
          IS DISTINCT FROM (EXCLUDED.open, EXCLUDED.high, EXCLUDED.low, EXCLUDED.close, EXCLUDED.volume)`;
  }

  async upsertDailyCandles(code: string, candles: Candle[]) {
    if (candles.length === 0) return;
    const col = <T,>(pick: (c: Candle) => T) => candles.map(pick);
    await prisma.$executeRaw`
      INSERT INTO price_history (id, symbol, asset_type, timeframe, open, high, low, close, volume, timestamp)
      SELECT gen_random_uuid()::text, ${code}, 'kr_stock'::"AssetType", '1d', u.open, u.high, u.low, u.close, u.volume,
        u.ts AT TIME ZONE 'UTC'
      FROM unnest(
        ${col((c) => c.open)}::numeric[], ${col((c) => c.high)}::numeric[], ${col((c) => c.low)}::numeric[],
        ${col((c) => c.close)}::numeric[], ${col((c) => c.volume)}::numeric[], ${col((c) => c.timestamp)}::timestamptz[]
      ) AS u(open, high, low, close, volume, ts)
      ON CONFLICT (symbol, timeframe, timestamp) DO UPDATE SET
        open = EXCLUDED.open, high = EXCLUDED.high, low = EXCLUDED.low, close = EXCLUDED.close, volume = EXCLUDED.volume
        -- 값이 같으면 쓰지 않는다 — 창 전체를 다시 받아도 바뀐 봉(마지막 몇 개)만 쓴다(장중 504, 2026-11-10 DB-REQ-017)
        WHERE (price_history.open, price_history.high, price_history.low, price_history.close, price_history.volume)
          IS DISTINCT FROM (EXCLUDED.open, EXCLUDED.high, EXCLUDED.low, EXCLUDED.close, EXCLUDED.volume)`;
  }

  /**
   * 실시간 체결의 최신 값. 행이 없는 종목(폴링 전)은 건너뛴다 — 상하한 · 기준가 같은 필수 칸을 체결이 주지
   * 않아서 새 행을 만들 수 없다. 1초 회차 한 문장
   */
  async applyTicks(ticks: KrTick[], at: Date) {
    if (ticks.length === 0) return;
    const col = <T,>(pick: (t: KrTick) => T) => ticks.map(pick);
    await prisma.$executeRaw`
      UPDATE kr_stock_quotes q SET
        price = u.price, change = u.change, change_rate = u.change_rate, volume = u.volume, trade_value = u.trade_value,
        is_halted = u.is_halted, feed = 'realtime', price_updated_at = (${at}::timestamptz AT TIME ZONE 'UTC'),
        -- 체결 프레임의 체결 시각이 마지막 체결이다(F016 단계 A · FR-6)
        last_trade_at = GREATEST(q.last_trade_at, u.trade_at AT TIME ZONE 'UTC'),
        -- 체결 프레임이 당일 시 · 고 · 저를 준다. 칸이 비면(형식 오류) 폴링 값을 남긴다
        open_price = COALESCE(u.open_price, q.open_price), high_price = COALESCE(u.high_price, q.high_price),
        low_price = COALESCE(u.low_price, q.low_price)
      FROM unnest(
        ${col((t) => t.code)}::text[], ${col((t) => t.price)}::numeric[], ${col((t) => t.change)}::numeric[],
        ${col((t) => t.changeRate)}::numeric[], ${col((t) => t.accVolume)}::bigint[], ${col((t) => t.accTradeValue)}::numeric[],
        ${col((t) => t.isHalted)}::boolean[], ${col((t) => t.openPrice)}::numeric[], ${col((t) => t.highPrice)}::numeric[],
        ${col((t) => t.lowPrice)}::numeric[], ${col((t) => t.at)}::timestamptz[]
      ) AS u(code, price, change, change_rate, volume, trade_value, is_halted, open_price, high_price, low_price, trade_at)
      WHERE q.code = u.code`;
  }

  async upsertMinuteCandles(bars: Array<{ code: string; candle: Candle }>) {
    if (bars.length === 0) return;
    const col = <T,>(pick: (b: { code: string; candle: Candle }) => T) => bars.map(pick);
    await prisma.$executeRaw`
      INSERT INTO price_history (id, symbol, asset_type, timeframe, open, high, low, close, volume, timestamp)
      SELECT gen_random_uuid()::text, u.code, 'kr_stock'::"AssetType", '5m', u.open, u.high, u.low, u.close, u.volume,
        u.ts AT TIME ZONE 'UTC'
      FROM unnest(
        ${col((b) => b.code)}::text[], ${col((b) => b.candle.open)}::numeric[], ${col((b) => b.candle.high)}::numeric[],
        ${col((b) => b.candle.low)}::numeric[], ${col((b) => b.candle.close)}::numeric[],
        ${col((b) => b.candle.volume)}::numeric[], ${col((b) => b.candle.timestamp)}::timestamptz[]
      ) AS u(code, open, high, low, close, volume, ts)
      -- 병합: 프로세스가 버킷 중간에 재시작하면 메모리 봉은 그 뒤 체결만 갖는다. 덮어쓰면 앞부분이 사라지므로
      -- 시가는 먼저 쓴 값, 고 · 저는 넓은 쪽, 거래량은 큰 쪽(같은 프로세스 안에서는 늘기만 한다)
      ON CONFLICT (symbol, timeframe, timestamp) DO UPDATE SET
        high = GREATEST(price_history.high, EXCLUDED.high), low = LEAST(price_history.low, EXCLUDED.low),
        close = EXCLUDED.close, volume = GREATEST(price_history.volume, EXCLUDED.volume)
      -- 바뀔 것이 없으면 쓰지 않는다(위 합치기 규칙 결과가 지금 값과 같은 경우 — DB-REQ-017 2026-11-10)
      WHERE EXCLUDED.high > price_history.high OR EXCLUDED.low < price_history.low
        OR EXCLUDED.close IS DISTINCT FROM price_history.close OR EXCLUDED.volume > price_history.volume`;
  }

  async realtimeFreshCodes(since: Date) {
    const rows = await prisma.krStockQuote.findMany({
      where: { feed: "realtime", priceUpdatedAt: { gte: since } },
      select: { code: true },
    });
    return rows.map((row) => row.code);
  }

  async minuteBarCoverage(codes: string[], from: string) {
    const coverage = new Map<string, Map<string, { count: number; lastMinute: number }>>();
    if (codes.length === 0) return coverage;
    const rows = await prisma.$queryRaw<Array<{ symbol: string; d: Date; n: number; last_minute: number }>>`
      SELECT symbol, k::date AS d, count(*)::int AS n,
        max(extract(hour from k) * 60 + extract(minute from k))::int AS last_minute
      FROM (
        SELECT symbol, (timestamp AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Seoul') AS k
        FROM price_history
        WHERE asset_type = 'kr_stock' AND timeframe = '5m' AND symbol = ANY(${codes}::text[])
          AND timestamp >= (${from}::date - interval '1 day')
      ) x
      GROUP BY symbol, k::date`;
    for (const row of rows) {
      const byDate = coverage.get(row.symbol) ?? new Map();
      byDate.set(row.d.toISOString().slice(0, 10), { count: row.n, lastMinute: row.last_minute });
      coverage.set(row.symbol, byDate);
    }
    return coverage;
  }

  async minuteDayMarks(codes: string[], from: string) {
    const marks = new Map<string, Map<string, KrMinuteDayMark>>();
    if (codes.length === 0) return marks;
    // 기본 키(code, trade_date) 범위 — 종목 약 60 × 1년 ≈ 1.5만 행
    const rows = await prisma.$queryRaw<Array<{ code: string; trade_date: Date; bars: number; has_close: boolean; fetched_at: Date }>>`
      SELECT code, trade_date, bars, has_close, fetched_at FROM kr_minute_day_mark
      WHERE code = ANY(${codes}::text[]) AND trade_date >= ${from}::date`;
    for (const row of rows) {
      const byDate = marks.get(row.code) ?? new Map<string, KrMinuteDayMark>();
      byDate.set(row.trade_date.toISOString().slice(0, 10), { bars: row.bars, hasClose: row.has_close, fetchedAt: row.fetched_at });
      marks.set(row.code, byDate);
    }
    return marks;
  }

  async saveMinuteDayMarks(marks: Array<{ code: string; date: string } & KrMinuteDayMark>, before: string) {
    if (marks.length > 0) {
      const col = <T,>(pick: (m: (typeof marks)[number]) => T) => marks.map(pick);
      await prisma.$executeRaw`
        INSERT INTO kr_minute_day_mark (code, trade_date, bars, has_close, fetched_at)
        SELECT u.code, u.d, u.bars, u.has_close, u.at
        FROM unnest(
          ${col((m) => m.code)}::text[], ${col((m) => m.date)}::date[], ${col((m) => m.bars)}::int[],
          ${col((m) => m.hasClose)}::boolean[], ${col((m) => m.fetchedAt)}::timestamptz[]
        ) AS u(code, d, bars, has_close, at)
        ON CONFLICT (code, trade_date) DO UPDATE SET
          bars = EXCLUDED.bars, has_close = EXCLUDED.has_close, fetched_at = EXCLUDED.fetched_at`;
    }
    // 보정 창(1년) 밖 — 다시 고를 일이 없다. 표가 작아(≈ 1.5만 행) 훑어도 싸다
    await prisma.$executeRaw`DELETE FROM kr_minute_day_mark WHERE trade_date < ${before}::date`;
  }

  async pruneMinuteCandlesOutside(code: string, date: string, hours: { open: number; close: number }) {
    // KST 날짜 하루(UTC 로는 전날 15:00 ~ 그날 15:00) 안에서 장 시간 밖 버킷만 — 인덱스(symbol, timeframe, timestamp) 범위 스캔
    await prisma.$executeRaw`
      DELETE FROM price_history
      WHERE symbol = ${code} AND asset_type = 'kr_stock' AND timeframe = '5m'
        AND timestamp >= (${date}::date - interval '9 hours') AND timestamp < (${date}::date + interval '15 hours')
        AND (
          extract(hour from timestamp AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Seoul') * 60
            + extract(minute from timestamp AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Seoul') < ${hours.open}
          OR extract(hour from timestamp AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Seoul') * 60
            + extract(minute from timestamp AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Seoul') >= ${hours.close}
        )`;
  }

  async replaceMinuteCandles(code: string, candles: Candle[]) {
    if (candles.length === 0) return;
    const col = <T,>(pick: (c: Candle) => T) => candles.map(pick);
    await prisma.$executeRaw`
      INSERT INTO price_history (id, symbol, asset_type, timeframe, open, high, low, close, volume, timestamp)
      SELECT gen_random_uuid()::text, ${code}, 'kr_stock'::"AssetType", '5m', u.open, u.high, u.low, u.close, u.volume,
        u.ts AT TIME ZONE 'UTC'
      FROM unnest(
        ${col((c) => c.open)}::numeric[], ${col((c) => c.high)}::numeric[], ${col((c) => c.low)}::numeric[],
        ${col((c) => c.close)}::numeric[], ${col((c) => c.volume)}::numeric[], ${col((c) => c.timestamp)}::timestamptz[]
      ) AS u(open, high, low, close, volume, ts)
      ON CONFLICT (symbol, timeframe, timestamp) DO UPDATE SET
        open = EXCLUDED.open, high = EXCLUDED.high, low = EXCLUDED.low, close = EXCLUDED.close, volume = EXCLUDED.volume
        -- 값이 같으면 쓰지 않는다 — 창 전체를 다시 받아도 바뀐 봉(마지막 몇 개)만 쓴다(장중 504, 2026-11-10 DB-REQ-017)
        WHERE (price_history.open, price_history.high, price_history.low, price_history.close, price_history.volume)
          IS DISTINCT FROM (EXCLUDED.open, EXCLUDED.high, EXCLUDED.low, EXCLUDED.close, EXCLUDED.volume)`;
  }

  /**
   * 종목마다 마지막 5분봉의 KST 날짜 하루치 종가 — `(symbol, timeframe, timestamp)` 유니크 인덱스로 종목당 max 한 번 + 범위 스캔.
   * 열은 UTC 벽시계(timestamp without time zone)라 `+9h` 로 KST 날을 자르고 되돌린다
   */
  async latestSessionCloses(codes: string[]) {
    const out = new Map<string, KrIntradayPoint[]>();
    if (codes.length === 0) return out;
    const rows = await prisma.$queryRaw<Array<{ symbol: string; timestamp: Date; close: Prisma.Decimal }>>`
      SELECT p.symbol, p.timestamp, p.close
      FROM unnest(${codes}::text[]) AS c(code)
      CROSS JOIN LATERAL (
        SELECT max(timestamp) AS m FROM price_history
        WHERE symbol = c.code AND timeframe = '5m' AND asset_type = 'kr_stock'
      ) l
      JOIN price_history p ON p.symbol = c.code AND p.timeframe = '5m' AND p.asset_type = 'kr_stock'
        AND p.timestamp >= date_trunc('day', l.m + interval '9 hours') - interval '9 hours'
      ORDER BY p.symbol, p.timestamp`;
    for (const r of rows) {
      const list = out.get(r.symbol) ?? [];
      list.push({ at: r.timestamp, value: Number(r.close) });
      out.set(r.symbol, list);
    }
    return out;
  }

  /** 최신 n 개를 시간 오름차순으로 — `(symbol, timeframe, timestamp)` 인덱스 역순 스캔 */
  async candles(code: string, timeframe: "1d" | "5m", count: number) {
    const rows = await prisma.priceHistory.findMany({
      where: { symbol: code, timeframe, assetType: "kr_stock" },
      orderBy: { timestamp: "desc" },
      take: count,
      select: { open: true, high: true, low: true, close: true, volume: true, timestamp: true },
    });
    return rows.reverse().map((row) => ({
      open: Number(row.open),
      high: Number(row.high),
      low: Number(row.low),
      close: Number(row.close),
      volume: toNum(row.volume),
      timestamp: row.timestamp,
    }));
  }
}

const QUOTE_MASTER_FIELDS = { name: true, market: true, homepage: true, logoSource: true } as const;
type QuoteRow = Prisma.KrStockQuoteGetPayload<{ include: { master: { select: typeof QUOTE_MASTER_FIELDS } } }>;

const LOGO_SOURCES: readonly KrLogoSource[] = ["domain", "ticker", "none"];
const toLogoSource = (v: string | null): KrLogoSource | null =>
  v !== null && (LOGO_SOURCES as readonly string[]).includes(v) ? (v as KrLogoSource) : null;

const toStoredQuote = (row: QuoteRow): StoredKrStockQuote => ({
  code: row.code,
  name: row.master.name,
  market: row.master.market as KrMarket,
  homepage: row.master.homepage,
  logoSource: toLogoSource(row.master.logoSource),
  price: Number(row.price),
  change: Number(row.change),
  changeRate: Number(row.changeRate),
  volume: row.volume,
  tradeValue: Number(row.tradeValue),
  marketCap: toNum(row.marketCap),
  basePrice: toNum(row.basePrice),
  upperLimit: toNum(row.upperLimit),
  lowerLimit: toNum(row.lowerLimit),
  statusCode: row.statusCode,
  warnCode: row.warnCode,
  isHalted: row.isHalted,
  per: toNum(row.per),
  pbr: toNum(row.pbr),
  eps: toNum(row.eps),
  bps: toNum(row.bps),
  week52High: toNum(row.week52High),
  week52Low: toNum(row.week52Low),
  foreignRate: toNum(row.foreignRate),
  openPrice: toNum(row.openPrice),
  highPrice: toNum(row.highPrice),
  lowPrice: toNum(row.lowPrice),
  viCode: row.viCode,
  cautionFlag: row.cautionFlag,
  managedFlag: row.managedFlag,
  liquidationFlag: row.liquidationFlag,
  shortOverheatFlag: row.shortOverheatFlag,
  feed: row.feed as KrQuoteFeed,
  priceUpdatedAt: row.priceUpdatedAt,
  lastTradeAt: row.lastTradeAt,
  afterHours:
    row.afterHoursPrice !== null && row.afterHoursAt !== null
      ? {
          price: Number(row.afterHoursPrice),
          change: toNum(row.afterHoursChange) ?? 0,
          changeRate: toNum(row.afterHoursChangeRate) ?? 0,
          volume: row.afterHoursVolume ?? 0n,
          at: row.afterHoursAt,
        }
      : null,
});

export class PrismaKrMarketCalendarStore implements KrMarketCalendarStore {
  async upsertDays(days: KrMarketDay[], at: Date, source: KrCalendarSource) {
    if (days.length === 0) return;
    const col = <T,>(pick: (d: KrMarketDay) => T) => days.map(pick);
    await prisma.$executeRaw`
      INSERT INTO market_holidays (market, date, is_open, is_trading_day, is_business_day, is_settlement_day, source, synced_at)
      SELECT 'KRX', u.*, ${source}, (${at}::timestamptz AT TIME ZONE 'UTC') FROM unnest(
        ${col((d) => d.date)}::date[], ${col((d) => d.isOpen)}::boolean[], ${col((d) => d.isTradingDay)}::boolean[],
        ${col((d) => d.isBusinessDay)}::boolean[], ${col((d) => d.isSettlementDay)}::boolean[]
      ) AS u
      ON CONFLICT (market, date) DO UPDATE SET
        is_open = EXCLUDED.is_open, is_trading_day = EXCLUDED.is_trading_day, is_business_day = EXCLUDED.is_business_day,
        is_settlement_day = EXCLUDED.is_settlement_day, source = EXCLUDED.source, synced_at = EXCLUDED.synced_at
      -- 출처 우선순위 kis > candles · probe(실제 체결) > krx_notice(공시) — 낮은 출처가 높은 출처 행을 덮지 않는다
      WHERE (CASE EXCLUDED.source WHEN 'kis' THEN 3 WHEN 'krx_notice' THEN 1 ELSE 2 END)
         >= (CASE market_holidays.source WHEN 'kis' THEN 3 WHEN 'krx_notice' THEN 1 ELSE 2 END)`;
  }

  /**
   * 평일 날짜를 펴고 그날 국내 주식 일봉 존재로 개장을 정한다. 봉 시각 = 거래일 00:00 KST 라 KST 날짜로 바꿔 비교한다.
   * **유니버스 종목(시세 행 — 시총 상위 · 관심 · 보유)의 일봉만 본다** — 일봉 인덱스 `(symbol, timeframe, timestamp)` 를 탄다.
   * ~~2년 × 50종목(≈ 2.5만 행)~~ 정정 2026-11-09: 전 종목 5년 일봉(FR-40)이 같은 표에 들어온 뒤 이 집계가 국내 일봉 67만 행을
   * 순차로 읽었다(0.74초 · 버퍼 500MB — 부팅마다 판단 상세가 줄을 서 504). 유니버스로 좁혀 27ms · 개장일 485일 같음(대조).
   * 시세 행이 아직 없으면(새 환경 첫 기동) 전 종목으로
   */
  async daysFromDailyCandles(from: string, to: string) {
    const universe = (await prisma.krStockQuote.findMany({ select: { code: true } })).map((q) => q.code);
    const symbols = universe.length > 0 ? Prisma.sql`AND symbol = ANY(${universe})` : Prisma.empty;
    const rows = await prisma.$queryRaw<Array<{ date: Date; is_open: boolean }>>`
      WITH bars AS (
        SELECT DISTINCT (timestamp AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Seoul')::date AS d
        FROM price_history
        WHERE asset_type = 'kr_stock' AND timeframe = '1d' ${symbols}
          AND timestamp >= (${from}::date - interval '1 day') AND timestamp <= (${to}::date + interval '1 day')
      )
      SELECT g::date AS date, EXISTS (SELECT 1 FROM bars WHERE bars.d = g::date) AS is_open
      FROM generate_series(${from}::date, LEAST(${to}::date, (SELECT max(d) FROM bars)), interval '1 day') AS g
      WHERE extract(isodow FROM g) < 6`;
    return rows.map((row) => ({
      date: row.date.toISOString().slice(0, 10),
      isOpen: row.is_open,
      isTradingDay: row.is_open,
      isBusinessDay: row.is_open,
      isSettlementDay: row.is_open,
    }));
  }

  async days(from: string, to: string) {
    const rows = await prisma.marketHoliday.findMany({
      where: { market: "KRX", date: { gte: new Date(`${from}T00:00:00Z`), lte: new Date(`${to}T00:00:00Z`) } },
      orderBy: { date: "asc" },
    });
    return rows.map((row) => ({
      date: row.date.toISOString().slice(0, 10),
      isOpen: row.isOpen,
      isTradingDay: row.isTradingDay,
      isBusinessDay: row.isBusinessDay,
      isSettlementDay: row.isSettlementDay,
    }));
  }
}
