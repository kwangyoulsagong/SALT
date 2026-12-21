-- N4 DART 공시 원문 — 영업일에만 나온다. 본문을 받은 것만 센다 — "없음"도 받은 것으로 세어, 새 공시를 전부 버린 한 달(11-18 ~ 12-21)이 정상이었다
select max(fetched_at) filter (where status = 'ok') as last_at,
       '공시 처음 본 ' || to_char((select max(first_seen_at) from dart_filing) at time zone 'Asia/Seoul', 'MM-DD HH24:MI')
         || ' · 사흘 본문 ' || count(*) filter (where status = 'ok' and fetched_at > now() - interval '3 days')
         || ' · 없음 ' || count(*) filter (where status = 'empty' and fetched_at > now() - interval '3 days') as detail
  from news_ai_body where via = 'dart'
