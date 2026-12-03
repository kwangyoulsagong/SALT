-- 국내 5분봉 종목 · 날을 원천에서 끝까지 받았나(DB-REQ-049 · SRV-REQ-073) — 원천이 원래 덜 주는 날(거래 정지 · 종가 1분봉 없음)과
-- 마감 뒤 이미 받은 오늘을 회차마다 다시 받지 않게. 종목 약 60 × 1년 개장일 ≈ 1.5만 행 · 사람 행 아님(user_id 없음).
-- 되돌리기: DROP TABLE "kr_minute_day_mark"; — 표가 없으면 보정은 지금처럼 봉 수 · 종가 봉으로만 고른다(데이터 손실 없음)
CREATE TABLE "kr_minute_day_mark" (
    "code" TEXT NOT NULL,
    "trade_date" DATE NOT NULL,
    "bars" INTEGER NOT NULL,
    "has_close" BOOLEAN NOT NULL,
    "fetched_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "kr_minute_day_mark_pkey" PRIMARY KEY ("code","trade_date")
);
