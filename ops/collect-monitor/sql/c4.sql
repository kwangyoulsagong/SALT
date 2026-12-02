-- C4 코인 일봉 — 상위 50 LATERAL 최신 1d
with top50 as (select symbol from market_assets where asset_type = 'crypto' and is_active order by trade_value_24h desc nulls last limit 50)
select max(l.ts) at time zone 'UTC' as last_at
  from top50 t cross join lateral (select max(timestamp) ts from price_history p where p.symbol = t.symbol and p.timeframe = '1d') l
