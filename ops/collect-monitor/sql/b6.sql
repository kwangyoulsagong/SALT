-- B6 업비트 5분봉 2024-11~ — 종목마다 최초 5분봉이 max(2024-11-01, 그 종목 최초 일봉 + 1일) 안쪽인가.
-- 상장일은 최초 일봉으로 본다(market_assets.listed_at 은 동기화 시각이라 못 쓴다). 기본 키로 종목마다 한 번(LATERAL, 10분 캐시)
with syms as (select market as symbol from market_assets where asset_type = 'crypto' and is_active),
first as (select s.symbol,
                 (select min(open_time) from forecast.price_bar b where b.source = 'upbit' and b.symbol = s.symbol and b.interval = '5m') f5,
                 (select min(open_time) from forecast.price_bar b where b.source = 'upbit' and b.symbol = s.symbol and b.interval = '1d') f1d
            from syms s),
judged as (select symbol, f5 is not null and f5 <= greatest(timestamptz '2024-11-01 00:00+00', f1d + interval '1 day') as ok from first)
select count(*) filter (where ok)::float as pos, count(*)::float as target,
       count(*) filter (where ok) || ' / ' || count(*) || ' 종목' ||
       coalesce(' · 남음 ' || (select string_agg(symbol, ', ') from (select symbol from judged where not ok order by symbol limit 5) x), '') as detail
  from judged
