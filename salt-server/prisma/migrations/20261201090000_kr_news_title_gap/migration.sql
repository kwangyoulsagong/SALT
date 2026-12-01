-- 받지 못한 국내 제목 구간(SRV-REQ-064) — 매분 수집이 이미 받은 시각까지 못 닿고 멈추면 남고, 메우는 회차가 닿으면 지운다.
-- 몇 행짜리 표 · 사람 행 아님(user_id 없음)
CREATE TABLE "kr_news_title_gap" (
    "id" TEXT NOT NULL,
    "from_at" TIMESTAMP(3) NOT NULL,
    "to_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kr_news_title_gap_pkey" PRIMARY KEY ("id")
);
