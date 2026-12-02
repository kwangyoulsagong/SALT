-- 주인 없는 표 — market_sentiments 는 11-16 뒤 쓰는 곳이 없다(OPS-006 범위 밖 · 서버 REQ). 한 줄만 보여 준다
select max(calculated_at) at time zone 'UTC' as last_at, count(*)::float as total from market_sentiments
