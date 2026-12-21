-- C2 코인 5분봉 상위 50 — 종목 목록 LATERAL(봉 표를 종목 없이 훑지 않는다, FR-8). 값 = 가장 새 봉보다 15분 넘게 뒤처진 종목(OPS-010)
with top50 as (select symbol from market_assets where asset_type = 'crypto' and is_active order by trade_value_24h desc nulls last limit 50),
l as (select t.symbol, x.ts from top50 t left join lateral (select max(timestamp) ts from price_history p where p.symbol = t.symbol and p.timeframe = '5m') x on true),
n as (select max(ts) as ts from l)
select (select ts from n) at time zone 'UTC' as last_at,
       count(*) filter (where l.ts is null or l.ts < n.ts - interval '15 minutes')::float as value,
       '15분 넘게 뒤처진 종목 ' || count(*) filter (where l.ts is null or l.ts < n.ts - interval '15 minutes') || '/' || count(*) as detail
  from l cross join n
