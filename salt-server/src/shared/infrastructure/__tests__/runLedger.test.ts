import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { reportRun } from "../../lib/runReport";
import { createRunLedger, recordRun, recordSkipped, type RunRow } from "../runLedger";
import { runGuarded } from "../scheduler";

/**
 * 실행 원장(`SRV-REQ-066`) 경계 — 회차마다 한 행 · 진척 칸 · 실패 · 건너뜀 · 모아 쓰기 · 쓰기 실패 보존 · 상한 · 정리 주기
 */
const clock = (start = Date.parse("2026-12-02T06:00:00Z")) => {
  let t = start;
  return { now: () => new Date(t), tick: (ms: number) => void (t += ms) };
};
const sink = () => {
  const written: RunRow[][] = [];
  const pruned: Date[] = [];
  let fail = false;
  return {
    written,
    pruned,
    failNext: (v: boolean) => void (fail = v),
    deps: (now: () => Date) => ({
      now,
      write: async (rows: RunRow[]) => {
        if (fail) throw new Error("db down");
        written.push(rows);
      },
      prune: async (before: Date) => void pruned.push(before),
    }),
  };
};

describe("recordRun", () => {
  it("성공 회차는 ok 한 행 — 유스케이스가 얹은 진척(위치 전 · 후 · 행 · 남음)이 실린다", async () => {
    const ledger = createRunLedger();
    const c = clock();
    await recordRun(
      "kr-news-backfill",
      async () => {
        c.tick(1_500);
        reportRun({ rows: 31, cursorBefore: "2026-10-27T04:42:54Z", cursorAfter: "2026-10-27T04:16:53Z", remaining: 7 });
      },
      ledger,
      c.now
    );
    const s = sink();
    ledger.attach(s.deps(c.now), "server");
    await ledger.flush();
    const [row] = s.written[0];
    assert.equal(row.status, "ok");
    assert.equal(row.process, "server");
    assert.equal(row.durationMs, 1_500);
    assert.equal(row.rows, 31);
    assert.equal(row.cursorAfter, "2026-10-27T04:16:53Z");
    assert.equal(row.remaining, 7);
  });

  it("실패 회차는 failed 한 행(오류 이름 · 메시지, 300자 자름)으로 남고 오류는 다시 던진다", async () => {
    const ledger = createRunLedger();
    await assert.rejects(
      recordRun(
        "kr-quote-poll",
        async () => {
          reportRun({ rows: 3 });
          throw new TypeError("x".repeat(500));
        },
        ledger
      ),
      TypeError
    );
    const s = sink();
    ledger.attach(s.deps(() => new Date()), "server");
    await ledger.flush();
    const [row] = s.written[0];
    assert.equal(row.status, "failed");
    assert.equal(row.rows, 3);
    assert.ok(row.error?.startsWith("TypeError: xxx"));
    assert.equal(row.error?.length, 300);
  });

  it("회차 밖 reportRun 은 아무 일도 안 한다(HTTP 에서 같은 유스케이스를 불러도 안전)", () => {
    assert.doesNotThrow(() => reportRun({ rows: 1 }));
  });

  it("겹쳐 도는 두 회차의 진척이 섞이지 않는다", async () => {
    const ledger = createRunLedger();
    await Promise.all([
      recordRun("a", async () => {
        await new Promise((r) => setTimeout(r, 5));
        reportRun({ rows: 1 });
      }, ledger),
      recordRun("b", async () => {
        reportRun({ rows: 2 });
        await new Promise((r) => setTimeout(r, 1));
      }, ledger),
    ]);
    const s = sink();
    ledger.attach(s.deps(() => new Date()), "server");
    await ledger.flush();
    const byJob = Object.fromEntries(s.written[0].map((r) => [r.job, r.rows]));
    assert.deepEqual(byJob, { a: 1, b: 2 });
  });
});

describe("recordSkipped · 스케줄러 락", () => {
  it("락에 막힌 회차는 skipped 한 행 — '안 돌았다'와 '돌 필요가 없었다'를 가른다", async () => {
    const ledger = createRunLedger();
    recordSkipped("kr-quote-poll", ledger);
    const s = sink();
    ledger.attach(s.deps(() => new Date()), "server");
    await ledger.flush();
    assert.equal(s.written[0][0].status, "skipped");
    assert.equal(s.written[0][0].durationMs, 0);
  });

  it("스케줄러 락(runGuarded)이 프로세스 원장에 회차를 남긴다 — 실패해도 프로세스는 계속", async () => {
    // 프로세스 원장(runLedger) 을 쓰므로 버퍼 길이 차이로 본다
    const { runLedger } = await import("../runLedger");
    const before = runLedger.pending();
    await runGuarded("t-ledger-ok", async () => reportRun({ rows: 5 }));
    await runGuarded("t-ledger-fail", async () => {
      throw new Error("boom");
    });
    assert.equal(runLedger.pending() - before, 2);
  });
});

describe("회차 안의 회차 — 빌린 락의 진척을 바깥 스케줄 행에도 (SRV-REQ-073)", () => {
  const rowsOf = async (ledger: ReturnType<typeof createRunLedger>) => {
    const s = sink();
    ledger.attach(s.deps(() => new Date()), "server");
    await ledger.flush();
    return Object.fromEntries(s.written[0].map((r) => [r.job, r]));
  };

  it("안쪽이 얹은 남은 양 · 행이 바깥 행에도 실린다 — 안쪽 행은 그대로", async () => {
    const ledger = createRunLedger();
    await recordRun("kr-minute-backfill-after-close", () => recordRun("kr-minute-bars", async () => reportRun({ rows: 4385, remaining: 0, note: "종목·일 60" }), ledger), ledger);
    const rows = await rowsOf(ledger);
    assert.deepEqual([rows["kr-minute-bars"].rows, rows["kr-minute-bars"].remaining], [4385, 0]);
    assert.deepEqual([rows["kr-minute-backfill-after-close"].rows, rows["kr-minute-backfill-after-close"].remaining, rows["kr-minute-backfill-after-close"].note], [4385, 0, "종목·일 60"]);
  });

  it("안쪽이 실패하면 바깥 행 메모에 실패를 · 안쪽이 락에 막히면 '건너뜀'을 남긴다", async () => {
    const ledger = createRunLedger();
    await recordRun("outer-fail", async () => {
      await recordRun("inner", async () => {
        reportRun({ remaining: 7 });
        throw new Error("boom");
      }, ledger).catch(() => undefined);
    }, ledger);
    await recordRun("outer-skip", async () => recordSkipped("inner", ledger), ledger);
    const rows = await rowsOf(ledger);
    assert.equal(rows["outer-fail"].status, "ok");
    assert.equal(rows["outer-fail"].remaining, 7);
    assert.equal(rows["outer-fail"].note, "inner 실패");
    assert.equal(rows["outer-skip"].note, "inner 이전 회차가 아직 돈다 — 건너뜀");
  });

  it("바깥이 없으면(부팅 · 깸의 runGuarded) 안쪽 행만 — 아무 데도 새지 않는다", async () => {
    const ledger = createRunLedger();
    await recordRun("solo", async () => reportRun({ remaining: 3 }), ledger);
    await recordRun("next", async () => undefined, ledger);
    const rows = await rowsOf(ledger);
    assert.equal(rows.solo.remaining, 3);
    assert.equal(rows.next.remaining, undefined);
  });
});

describe("모아 쓰기", () => {
  it("버퍼를 한 번에 한 문장으로 쓰고 비운다", async () => {
    const ledger = createRunLedger();
    for (let i = 0; i < 40; i++) recordSkipped(`j${i}`, ledger);
    const s = sink();
    ledger.attach(s.deps(() => new Date()), "news");
    await ledger.flush();
    assert.equal(s.written.length, 1);
    assert.equal(s.written[0].length, 40);
    assert.ok(s.written[0].every((r) => r.process === "news"));
    assert.equal(ledger.pending(), 0);
  });

  it("쓰기가 실패하면 행을 들고 있다가 다음 박동에 순서대로 쓴다", async () => {
    const ledger = createRunLedger();
    const c = clock();
    const s = sink();
    ledger.attach(s.deps(c.now), "server");
    recordSkipped("first", ledger, c.now);
    s.failNext(true);
    await ledger.flush();
    assert.equal(ledger.pending(), 1);
    recordSkipped("second", ledger, c.now);
    s.failNext(false);
    await ledger.flush();
    assert.deepEqual(s.written[0].map((r) => r.job), ["first", "second"]);
  });

  it("상한을 넘으면 오래된 것부터 버리고 센다", async () => {
    const ledger = createRunLedger(3);
    for (const j of ["a", "b", "c", "d", "e"]) recordSkipped(j, ledger);
    assert.equal(ledger.pending(), 3);
    assert.equal(ledger.droppedCount(), 2);
    const s = sink();
    ledger.attach(s.deps(() => new Date()), "server");
    await ledger.flush();
    assert.deepEqual(s.written[0].map((r) => r.job), ["c", "d", "e"]);
  });

  it("느린 쓰기 위에 다음 박동이 겹치지 않는다(같은 쓰기를 기다린다)", async () => {
    const ledger = createRunLedger();
    let calls = 0;
    let release!: () => void;
    ledger.attach(
      {
        write: () => {
          calls++;
          return new Promise<void>((r) => (release = r));
        },
        prune: async () => {},
      },
      "server"
    );
    recordSkipped("x", ledger);
    const a = ledger.flush();
    const b = ledger.flush();
    release();
    await Promise.all([a, b]);
    assert.equal(calls, 1);
  });
});

describe("정리(보존 30일)", () => {
  it("기동 10분 뒤 처음 · 그 뒤 하루마다 한 번 — 30일 전보다 오래된 행", async () => {
    const ledger = createRunLedger();
    const c = clock();
    const s = sink();
    ledger.attach(s.deps(c.now), "server");
    await ledger.flush();
    assert.equal(s.pruned.length, 0, "기동 직후엔 안 지운다");
    c.tick(10 * 60_000);
    await ledger.flush();
    assert.equal(s.pruned.length, 1);
    assert.equal(c.now().getTime() - s.pruned[0].getTime(), 30 * 24 * 3_600_000);
    c.tick(3_600_000);
    await ledger.flush();
    assert.equal(s.pruned.length, 1, "한 시간 뒤엔 다시 안 지운다");
    c.tick(23 * 3_600_000);
    await ledger.flush();
    assert.equal(s.pruned.length, 2);
  });
});

describe("마이그레이션 · 모델", () => {
  it("collector_run 은 timestamptz · 상태 CHECK · (job, finished_at) 인덱스", () => {
    const sql = readFileSync(join(__dirname, "../../../../prisma/migrations/20261202150000_collector_run/migration.sql"), "utf8");
    assert.match(sql, /"started_at" TIMESTAMPTZ\(3\) NOT NULL/);
    assert.match(sql, /CHECK \("status" IN \('ok', 'failed', 'skipped'\)\)/);
    assert.match(sql, /"collector_run"\("job", "finished_at" DESC\)/);
  });
});
