-- N4 DART 공시 원문 — 영업일에만 나온다
select max(fetched_at) as last_at, '공시 처음 본 ' || to_char((select max(first_seen_at) from dart_filing) at time zone 'Asia/Seoul', 'MM-DD HH24:MI') as detail from news_ai_body where via = 'dart'
