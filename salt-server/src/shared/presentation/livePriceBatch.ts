import { z } from "zod";

import { logger } from "../config/logger";

/**
 * 실시간 시세 일괄 반영의 입력 경계(`SRV-REQ-067`).
 *
 * **불변식 — 한 행이 배치를 깨지 않는다.** 가격은 양의 유한수, 변동률은 유한수인 행만 반영하고 나머지 행은 건너뛴다.
 *
 * 2026-12-02 15:06 KST 부터 관심 목록 시세 반영(`/api/investment/internal/update-prices`)이 5초마다 500 이었다 —
 * 새로 상장해 아직 체결이 없는 코인 하나가 `currentPrice: null` 로 와서 `new Prisma.Decimal(null)` 이 던졌고,
 * 한 문장으로 갱신하는 배치(100여 종목)가 통째로 실패했다. 같은 모양의 내부 경로(보유 평가 갱신)도 같은 입력을 받는다 —
 * 그래서 경로마다 고치지 않고 **이 경계 하나**를 두 경로가 쓴다.
 *
 * - 배열이 아니면 요청 자체가 틀린 것 → `ZodError`(400, `errorMiddleware`)
 * - 배열 안의 틀린 행은 버리고 나머지를 반영한다. 버린 종목은 응답 `skipped` 에 싣고, 경고는 **종목마다 시간당 한 줄**
 *   (5초마다 오는 같은 행으로 로그를 덮지 않는다)
 */

/** 시세 행의 공통 칸 — 경로마다 칸을 더한다(관심 목록은 24시간 변동률) */
export const livePriceRowBase = z.object({
  symbol: z.string().trim().min(1).max(20),
  // `z.number()` 는 NaN 을 거절한다 · `.finite()` 가 ±Infinity 를 · `.positive()` 가 0 이하(체결 전 0 표기)를
  currentPrice: z.number().finite().positive(),
});

const batchSchema = z.array(z.unknown()).max(2000);

const WARN_INTERVAL_MS = 60 * 60 * 1000;
const lastWarnedAt = new Map<string, number>();

const symbolOf = (row: unknown): string => {
  const raw = (row as { symbol?: unknown } | null)?.symbol;
  return typeof raw === "string" && raw.trim() !== "" ? raw.trim().toUpperCase() : "(심볼 없음)";
};

export interface LivePriceBatch<T> {
  rows: T[];
  /** 버린 행의 심볼(대문자) — 응답에 싣는다 */
  skipped: string[];
}

/**
 * `raw` 를 행 스키마로 거른다. 순수 함수 + 경고 로그 하나 — 컨트롤러가 유스케이스에 넘기기 전에 부른다.
 * `now` 는 시험용(경고 간격)
 */
export const partitionLivePrices = <S extends z.ZodTypeAny>(
  raw: unknown,
  row: S,
  route: string,
  now: () => number = Date.now
): LivePriceBatch<z.infer<S>> => {
  const items = batchSchema.parse(raw);
  const rows: z.infer<S>[] = [];
  const skipped: string[] = [];
  for (const item of items) {
    const parsed = row.safeParse(item);
    if (parsed.success) rows.push(parsed.data);
    else skipped.push(symbolOf(item));
  }
  const t = now();
  const toWarn = skipped.filter((symbol) => t - (lastWarnedAt.get(`${route}:${symbol}`) ?? Number.NEGATIVE_INFINITY) >= WARN_INTERVAL_MS);
  if (toWarn.length > 0) {
    toWarn.forEach((symbol) => lastWarnedAt.set(`${route}:${symbol}`, t));
    logger.warn(`시세 반영 — 값이 숫자가 아닌 행을 건너뛴다(${route}): ${toWarn.join(",")} · 반영 ${rows.length}행`);
  }
  return { rows, skipped };
};
