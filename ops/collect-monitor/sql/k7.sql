-- K7 국내 5분봉 — 유니버스(오늘 추적 스냅샷) LATERAL 최신 + 지난 5개장일 (종목, 날) 70봉 미만 수
with uni as (select symbol from market_universe_snapshot
              where asset_type = 'kr_stock' and as_of_date = (select max(as_of_date) from market_universe_snapshot where asset_type = 'kr_stock')),
kr_days as (select date d from market_holidays where market = 'KRX' and is_open and date < (now() at time zone 'Asia/Seoul')::date order by date desc limit 5),
cov as (select u.symbol, k.d, (select count(*) from price_history p where p.symbol = u.symbol and p.timeframe = '5m'
          and p.timestamp >= k.d - interval '9 hours' and p.timestamp < k.d + interval '15 hours') n from uni u cross join kr_days k)
select (select max(l.ts) from uni u cross join lateral (select max(timestamp) ts from price_history p where p.symbol = u.symbol and p.timeframe = '5m') l) at time zone 'UTC' as last_at,
       (select count(*) from cov where n < 70)::float as value,
       '지난 5개장일 (종목, 날) 70봉 미만 ' || (select count(*) from cov where n < 70) || ' · 유니버스 ' || (select count(*) from uni) as detail
