-- C5 대형 체결 — 가장 최근 감지
select max(detected_at) at time zone 'UTC' as last_at,
       count(*) filter (where detected_at > (now() at time zone 'UTC') - interval '24 hours')::float as total,
       '24시간 ' || count(*) filter (where detected_at > (now() at time zone 'UTC') - interval '24 hours') || '건' as detail
  from whale_transactions where detected_at > (now() at time zone 'UTC') - interval '30 days'
