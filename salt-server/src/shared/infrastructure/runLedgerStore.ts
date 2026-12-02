import prisma from "./prisma";
import type { RunLedgerDeps, RunRow } from "./runLedger";

/**
 * 실행 원장 쓰는 곳(`DB-REQ-047` `collector_run`) — 버퍼 한 덩어리를 한 문장으로. 사람 행 아님(user_id 없음)
 */
const toData = (r: RunRow) => ({
  job: r.job,
  process: r.process,
  startedAt: r.startedAt,
  finishedAt: r.finishedAt,
  status: r.status,
  durationMs: r.durationMs,
  rows: r.rows ?? null,
  cursorBefore: r.cursorBefore ?? null,
  cursorAfter: r.cursorAfter ?? null,
  remaining: r.remaining ?? null,
  note: r.note ?? null,
  error: r.error ?? null,
});

export const prismaRunLedgerDeps: RunLedgerDeps = {
  write: async (rows) => {
    await prisma.collectorRun.createMany({ data: rows.map(toData) });
  },
  prune: async (before) => {
    await prisma.collectorRun.deleteMany({ where: { finishedAt: { lt: before } } });
  },
};
