import { logger } from "../config/logger";
import { reportRun, runWithProgress, type RunProgress } from "../lib/runReport";

/**
 * 실행 원장(`SRV-REQ-066` · `DB-REQ-047`) — 스케줄 회차마다 한 행: 언제 돌았나 · 끝났나 · 건너뛰었나 · 얼마나 왔나.
 *
 * 왜: 수집이 도는지를 로그로만 알았고, 로그는 재기동 때 지워졌다(11-20 ~ 12-02, `OPS-007`). 로그로는 "안 돌았다"를
 * 볼 수 없다 — 줄이 없는 것뿐이다. 수집 모니터가 이 표를 읽는다.
 *
 * **회차마다 쓰지 않는다** — 행을 버퍼에 모아 30초마다 한 문장(`createMany`)으로 쓴다. 장중 회차가 분마다 몰려
 * 연결 풀을 잡던 결함(504, 2026-11-10 · 11-17)을 원장이 다시 만들지 않게. 쓰기가 실패하면 버퍼에 남기고 다음에 다시
 * (상한을 넘으면 오래된 것부터 버리고 센다). 보존 30일 — 하루 한 번 지난 행을 지운다.
 */
export type RunStatus = "ok" | "failed" | "skipped";

export interface RunRow extends RunProgress {
  job: string;
  process: string;
  startedAt: Date;
  finishedAt: Date;
  status: RunStatus;
  durationMs: number;
  error?: string;
}

export interface RunLedgerDeps {
  write: (rows: RunRow[]) => Promise<void>;
  prune: (before: Date) => Promise<void>;
  now?: () => Date;
}

export const RUN_LEDGER_FLUSH_MS = 30_000;
export const RUN_LEDGER_MAX_BUFFER = 5_000;
export const RUN_LEDGER_KEEP_DAYS = 30;
const PRUNE_EVERY_MS = 24 * 3_600_000;
const WARN_EVERY_MS = 10 * 60_000;
const ERROR_MAX = 300;

export const createRunLedger = (max = RUN_LEDGER_MAX_BUFFER) => {
  let buffer: RunRow[] = [];
  let dropped = 0;
  let deps: RunLedgerDeps | null = null;
  let process = "server";
  let lastPrune = Number.NEGATIVE_INFINITY;
  let lastWarn = Number.NEGATIVE_INFINITY;
  let flushing: Promise<void> | null = null;

  const record = (row: Omit<RunRow, "process">) => {
    buffer.push({ ...row, process });
    if (buffer.length > max) {
      dropped += buffer.length - max;
      buffer = buffer.slice(buffer.length - max);
    }
  };

  const flushOnce = async () => {
    if (!deps) return;
    const now = (deps.now ?? (() => new Date()))();
    if (buffer.length > 0) {
      const rows = buffer;
      buffer = [];
      try {
        await deps.write(rows);
        if (dropped > 0) {
          logger.warn(`실행 원장: 버퍼 상한으로 ${dropped}행을 버렸다(쓰기가 오래 실패)`);
          dropped = 0;
        }
      } catch (error) {
        // 실패한 행을 앞에 되돌린다 — 그사이 쌓인 새 행이 뒤
        buffer = [...rows, ...buffer];
        if (buffer.length > max) {
          dropped += buffer.length - max;
          buffer = buffer.slice(buffer.length - max);
        }
        if (now.getTime() - lastWarn >= WARN_EVERY_MS) {
          lastWarn = now.getTime();
          logger.warn(`실행 원장 쓰기 실패 — ${buffer.length}행을 들고 다음에 다시: ${(error as Error).message}`);
        }
      }
    }
    if (now.getTime() - lastPrune >= PRUNE_EVERY_MS) {
      lastPrune = now.getTime();
      try {
        await deps.prune(new Date(now.getTime() - RUN_LEDGER_KEEP_DAYS * 24 * 3_600_000));
      } catch (error) {
        logger.warn(`실행 원장 정리 실패: ${(error as Error).message}`);
      }
    }
  };

  /** 한 번에 하나만 — 느린 쓰기 위에 다음 박동이 겹치지 않게 */
  const flush = (): Promise<void> => {
    flushing ??= flushOnce().finally(() => {
      flushing = null;
    });
    return flushing;
  };

  return {
    record,
    flush,
    /** 쓰는 곳을 붙인다 — 붙기 전 회차는 버퍼에 모였다가 첫 박동에 쓰인다 */
    attach(d: RunLedgerDeps, processName: string) {
      deps = d;
      process = processName;
      // 첫 정리는 기동 10분 뒤 — 부팅 회차와 겹치지 않게(`performance-database.md` §8). 그 뒤 하루마다
      lastPrune = (d.now ?? (() => new Date()))().getTime() - PRUNE_EVERY_MS + 10 * 60_000;
      buffer = buffer.map((r) => ({ ...r, process: processName }));
    },
    pending: () => buffer.length,
    droppedCount: () => dropped,
  };
};

export type RunLedger = ReturnType<typeof createRunLedger>;

/** 프로세스 하나에 원장 하나 */
export const runLedger = createRunLedger();

/**
 * 회차 하나를 원장에 남기며 돈다. 실패는 기록하고 다시 던진다(부른 쪽의 로그 · 처리는 그대로).
 * 스케줄러의 락 안에서, 그리고 cron 밖 주기 작업(뉴스 워커 `setInterval`)이 부른다.
 *
 * **회차 안의 회차** — 스케줄 이름이 다른 락을 빌려 돌면(`kr-minute-backfill-after-close` → `runGuarded("kr-minute-bars")`)
 * 진척은 안쪽 행에만 얹혀 바깥 스케줄 행은 늘 남은 양이 비었다 — 수집 모니터가 그 이름으로 읽는다(`SRV-REQ-073`, 2026-12-02).
 * 안쪽이 끝나면 그 진척을 바깥 회차에도 얹는다(바깥이 없으면 아무 일 없음). 두 행 모두 남는다 — 안쪽 행은 그대로
 */
export const recordRun = async (
  name: string,
  task: () => Promise<unknown> | unknown,
  ledger: RunLedger = runLedger,
  now: () => Date = () => new Date()
): Promise<void> => {
  const startedAt = now();
  const progress: RunProgress = {};
  try {
    await runWithProgress(progress, async () => {
      await task();
    });
    const finishedAt = now();
    ledger.record({ job: name, startedAt, finishedAt, status: "ok", durationMs: finishedAt.getTime() - startedAt.getTime(), ...progress });
    reportRun(progress);
  } catch (error) {
    const finishedAt = now();
    const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    ledger.record({
      job: name,
      startedAt,
      finishedAt,
      status: "failed",
      durationMs: finishedAt.getTime() - startedAt.getTime(),
      ...progress,
      error: message.slice(0, ERROR_MAX),
    });
    reportRun({ ...progress, note: [`${name} 실패`, progress.note].filter(Boolean).join(" · ") });
    throw error;
  }
};

/** 락에 막혀 건너뛴 회차 — "안 돌았다"와 "돌 필요가 없었다"를 가른다 */
export const recordSkipped = (name: string, ledger: RunLedger = runLedger, now: () => Date = () => new Date()) => {
  const at = now();
  ledger.record({ job: name, startedAt: at, finishedAt: at, status: "skipped", durationMs: 0, note: "이전 회차가 아직 돈다" });
  // 바깥 회차가 빌린 락이 막혔다 — 바깥 행에 "돌지 않았다"를 남긴다(아니면 빈 ok 로 읽힌다)
  reportRun({ note: `${name} 이전 회차가 아직 돈다 — 건너뜀` });
};

/** 주기 쓰기를 켠다 — 서버 `startWorkers` · 뉴스 워커 기동에서 한 번 */
export const startRunLedger = (deps: RunLedgerDeps, processName: string, ledger: RunLedger = runLedger) => {
  ledger.attach(deps, processName);
  const timer = setInterval(() => void ledger.flush(), RUN_LEDGER_FLUSH_MS);
  timer.unref();
  return () => {
    clearInterval(timer);
    return ledger.flush();
  };
};
