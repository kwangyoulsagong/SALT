-- K2 국내 지수 · 분 기록 — 둘 중 더 오래된 쪽(하나라도 멈추면 보인다)
select least((select max(updated_at) from kr_index_quotes), (select max(at) from kr_index_ticks where at > (now() at time zone 'UTC') - interval '7 days')) at time zone 'UTC' as last_at,
       '지수 ' || to_char((select max(updated_at) from kr_index_quotes) + interval '9 hours', 'MM-DD HH24:MI') || ' · 분 기록 ' ||
       coalesce(to_char((select max(at) from kr_index_ticks where at > (now() at time zone 'UTC') - interval '7 days') + interval '9 hours', 'MM-DD HH24:MI'), '없음') as detail
