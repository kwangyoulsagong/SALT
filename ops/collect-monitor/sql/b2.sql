-- B2 국내 제목 구멍 — 열린 구멍 수(0 = 끝)
select count(*)::float as pos, 0::float as target, '열린 구멍 ' || count(*) as detail from kr_news_title_gap
