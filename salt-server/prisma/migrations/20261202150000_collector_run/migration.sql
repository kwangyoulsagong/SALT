-- 실행 원장(DB-REQ-047 · SRV-REQ-066) — 스케줄 회차마다 한 행. 수집 모니터가 읽는다.
-- 버퍼에 모아 30초마다 한 문장으로 쓴다 · 보존 30일(하루 한 번 정리). 사람 행 아님(user_id 없음)
CREATE TABLE "collector_run" (
    "id" TEXT NOT NULL,
    "job" TEXT NOT NULL,
    "process" TEXT NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL,
    "finished_at" TIMESTAMPTZ(3) NOT NULL,
    "status" TEXT NOT NULL,
    "duration_ms" INTEGER NOT NULL,
    "rows" INTEGER,
    "cursor_before" TEXT,
    "cursor_after" TEXT,
    "remaining" INTEGER,
    "note" TEXT,
    "error" TEXT,

    CONSTRAINT "collector_run_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "collector_run_status_check" CHECK ("status" IN ('ok', 'failed', 'skipped'))
);

CREATE INDEX "collector_run_job_finished_idx" ON "collector_run"("job", "finished_at" DESC);
CREATE INDEX "collector_run_finished_idx" ON "collector_run"("finished_at");
