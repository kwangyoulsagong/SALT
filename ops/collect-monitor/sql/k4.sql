-- K4 프로그램 매매
select max(collected_at) at time zone 'UTC' as last_at,
       count(*) filter (where collected_at > (now() at time zone 'UTC') - interval '24 hours')::float as total,
       '24시간 ' || count(*) filter (where collected_at > (now() at time zone 'UTC') - interval '24 hours') || '행' as detail
  from kr_flow_intraday where at > (now() at time zone 'UTC') - interval '10 days'
