-- C1 코인 시세 — 활성 코인의 현재가 갱신 시각(UTC 벽시계 열)
select max(price_updated_at) at time zone 'UTC' as last_at,
       count(*) filter (where price_updated_at > (now() at time zone 'UTC') - interval '10 minutes')::float as value,
       count(*)::float as total,
       count(*) filter (where price_updated_at > (now() at time zone 'UTC') - interval '10 minutes') || '/' || count(*) || ' 종목 10분 안' as detail
  from market_assets where asset_type = 'crypto' and is_active
