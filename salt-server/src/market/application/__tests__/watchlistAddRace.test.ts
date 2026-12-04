import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  TrackedAssetLimitError,
  WatchlistDuplicateError,
  type KrStockStore,
  type MarketAssetType,
  type WatchlistItem,
  type WatchlistRepository,
} from "../../domain";
import { AddToWatchlist } from "../ManageWatchlist";

/**
 * 같은 종목 동시 추가(`SRV-REQ-249`). 불변식 — **추가는 넣었거나 409 `MARKET_WATCHLIST_DUPLICATE` 다. 500 은 없다.**
 * 저장소가 유니크 키로 막고 `null` 을 주는 것을 유스케이스가 이미 있던 것과 같은 409 로 옮긴다.
 */

const item = (input: { userId: string; assetType: MarketAssetType; symbol: string; name: string }): WatchlistItem => ({
  ...input,
  id: `w-${input.symbol}`,
  currentPrice: null,
  priceChange24h: null,
  lastUpdated: null,
  addedAt: new Date("2026-12-04T00:00:00Z"),
});

/** 유니크 `(userId, assetType, symbol)` 를 가진 메모리 저장소. `gate` 를 주면 `exists` 가 그 약속을 기다린다 — 두 요청이 확인을 다 통과한 뒤 넣게 한다 */
const memoryWatchlist = (opts: { gate?: Promise<void>; existing?: string[] } = {}) => {
  const keys = new Set(opts.existing ?? []);
  const calls = { add: 0 };
  const key = (u: string, a: string, s: string) => `${u}:${a}:${s}`;
  const repo = {
    exists: async (u: string, a: MarketAssetType, s: string) => {
      const seen = keys.has(key(u, a, s));
      await opts.gate;
      return seen;
    },
    add: async (input: Parameters<WatchlistRepository["add"]>[0]) => {
      calls.add += 1;
      const k = key(input.userId, input.assetType, input.symbol);
      if (keys.has(k)) return null;
      keys.add(k);
      return item(input);
    },
    listAll: async () => [],
  } as unknown as WatchlistRepository;
  return { repo, calls, size: () => keys.size };
};

const krStore = {
  findListing: async (code: string) => ({ code, name: "삼성전자" }),
  quote: async () => null,
} as unknown as KrStockStore;

const exchange = { currentPrice: async () => ({ currentPrice: 1, change24h: 0 }) } as never;
const tracking = (limit: number) => ({ held: { heldAssets: async () => [] }, limit });

const coin = { userId: "u1", assetType: "crypto" as const, symbol: "btc", name: "비트코인" };
const kr = { userId: "u1", assetType: "kr_stock" as const, symbol: "005930", name: "아무 이름" };

describe("AddToWatchlist — 동시 추가(SRV-REQ-249)", () => {
  for (const [label, cmd] of [["코인", coin], ["국내 주식", kr]] as const) {
    it(`${label}: 처음 추가는 넣은 행을 준다`, async () => {
      const w = memoryWatchlist();
      const added = await new AddToWatchlist(w.repo, exchange, { store: krStore }).execute(cmd);
      assert.equal(added.symbol, cmd.symbol.toUpperCase());
      assert.equal(w.size(), 1);
    });

    it(`${label}: 이미 있으면 넣으러 가지 않고 409(지금과 같다)`, async () => {
      const w = memoryWatchlist({ existing: [`u1:${cmd.assetType}:${cmd.symbol.toUpperCase()}`] });
      await assert.rejects(new AddToWatchlist(w.repo, exchange, { store: krStore }).execute(cmd), WatchlistDuplicateError);
      assert.equal(w.calls.add, 0);
    });

    it(`${label}: 확인 뒤 다른 요청이 먼저 넣었으면(저장소 null) 409 — 500 이 아니다`, async () => {
      const w = memoryWatchlist();
      const repo = { ...w.repo, exists: async () => false, add: async () => null } as unknown as WatchlistRepository;
      await assert.rejects(new AddToWatchlist(repo, exchange, { store: krStore }).execute(cmd), WatchlistDuplicateError);
    });

    it(`${label}: 같은 종목을 동시에 두 번 — 하나는 넣고 하나는 409, 행은 하나`, async () => {
      let open!: () => void;
      const w = memoryWatchlist({ gate: new Promise<void>((r) => (open = r)) });
      const add = new AddToWatchlist(w.repo, exchange, { store: krStore });
      const both = Promise.allSettled([add.execute(cmd), add.execute(cmd)]);
      open();
      const results = await both;
      assert.deepEqual(results.map((r) => r.status).sort(), ["fulfilled", "rejected"]);
      const rejected = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
      assert.ok(rejected.reason instanceof WatchlistDuplicateError);
      assert.equal(w.size(), 1);
    });
  }

  it("이미 있는 종목은 상한이 차 있어도 상한이 아니라 중복(판정 순서 그대로)", async () => {
    const w = memoryWatchlist({ existing: ["u1:crypto:BTC"] });
    await assert.rejects(
      new AddToWatchlist(w.repo, exchange, null, tracking(0)).execute(coin),
      WatchlistDuplicateError
    );
  });

  it("새 종목이 상한을 넘으면 넣으러 가지 않고 상한 오류(판정 순서 그대로)", async () => {
    const w = memoryWatchlist();
    await assert.rejects(
      new AddToWatchlist(w.repo, exchange, null, tracking(0)).execute(coin),
      TrackedAssetLimitError
    );
    assert.equal(w.calls.add, 0);
  });
});
