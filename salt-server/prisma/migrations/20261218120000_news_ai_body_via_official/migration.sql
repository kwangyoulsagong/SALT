-- SRV-REQ-264 프로젝트 공식 원천(블로그 피드 · GitHub 릴리스) — AI 경로 본문의 원천 표식에 'official' 을 더한다.
-- 제약만 바꾼다(행 · 열 변화 0). 되돌리기 = 'official' 행을 지운 뒤 옛 제약으로 다시 만든다.
-- NOT VALID → VALIDATE 두 단계: 새 제약을 거는 순간의 ACCESS EXCLUSIVE 를 짧게 하고 기존 행 검사는 가벼운 락으로
ALTER TABLE "news_ai_body" DROP CONSTRAINT "news_ai_body_via_check";
ALTER TABLE "news_ai_body" ADD CONSTRAINT "news_ai_body_via_check"
  CHECK ("via" IS NULL OR "via" IN ('rss_direct', 'dart', 'coin_rss', 'outlet_list', 'official', 'portal')) NOT VALID;
ALTER TABLE "news_ai_body" VALIDATE CONSTRAINT "news_ai_body_via_check";
