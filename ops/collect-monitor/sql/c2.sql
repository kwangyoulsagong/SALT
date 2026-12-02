-- C2 코인 5분봉 상위 50 — 종목 목록 LATERAL(봉 표를 종목 없이 훑지 않는다, FR-8)
with top50 as (select symbol from market_assets where asset_type = 'crypto' and is_active order by trade_value_24h desc nulls last limit 50)
select max(l.ts) at time zone 'UTC' as last_at,
       count(*) filter (where l.ts < (now() at time zone 'UTC') - interval '15 minutes')::float as value,
       '15분 넘게 묵은 종목 ' || count(*) filter (where l.ts is null or l.ts < (now() at time zone 'UTC') - interval '15 minutes') || '/50' as detail
  from top50 t cross join lateral (select max(timestamp) ts from price_history p where p.symbol = t.symbol and p.timeframe = '5m') l
