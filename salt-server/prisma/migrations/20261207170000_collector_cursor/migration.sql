-- 수집 작업이 이어 갈 위치(SRV-REQ-254) — 국내 제목 1년 백필이 "저장된 가장 이른 제목"에서만 다시 시작해,
-- 관련 종목 있는 제목이 없는 구간(새벽)을 장중 2쪽으로 못 넘고 같은 자리를 헛돌았다(2026-12-07 10:11 ~ 15:59, 272회).
-- 작업 하나 = 행 하나 · 사람 행 아님(user_id 없음).
-- 되돌리기: DROP TABLE "collector_cursor"; — 표가 없으면 백필은 가장 이른 제목에서 시작한다(데이터 손실 없음)
CREATE TABLE "collector_cursor" (
    "job" TEXT NOT NULL,
    "position" TIMESTAMPTZ(3) NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "collector_cursor_pkey" PRIMARY KEY ("job")
);
