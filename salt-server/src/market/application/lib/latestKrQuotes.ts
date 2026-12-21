import { type KrStockStore, type StoredKrStockQuote, quoteFromDailyBar } from "../../domain";

/** 이보다 오래 안 받은 시세만 일봉을 본다 — 받고 있는 종목은 쿼리가 늘지 않는다(주말 · 연휴엔 봐도 같은 날이라 그대로) */
const REFRESH_AFTER_MS = 20 * 3_600_000;

type Store = Pick<KrStockStore, "quotes" | "candles">;

/** 한 종목 — 이미 읽은 저장 시세를 넘긴다. 전 종목을 훑는 자리는 `now` 에 그 묶음의 가장 새 시각을 준다(주말에 종목마다 일봉을 읽지 않게) */
export const latestKrQuote = async (store: Pick<Store, "candles">, q: StoredKrStockQuote, now: Date): Promise<StoredKrStockQuote> =>
  now.getTime() - q.priceUpdatedAt.getTime() < REFRESH_AFTER_MS ? q : quoteFromDailyBar(q, await store.candles(q.code, "1d", 2));

/** 저장 시세 — 유니버스에서 빠져 멈춘 종목은 마지막 일봉 종가로(SRV-REQ-272). 유니버스 밖 종목이 섞일 수 있는 읽기는 `store.quotes` 대신 이것을 */
export const latestKrQuotes = async (store: Store, codes: string[], now: Date = new Date()): Promise<StoredKrStockQuote[]> => {
  if (codes.length === 0) return [];
  const quotes = await store.quotes({ codes, limit: codes.length, offset: 0 });
  return Promise.all(quotes.map((q) => latestKrQuote(store, q, now)));
};
