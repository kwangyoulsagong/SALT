-- B9 대형 체결 이력(binance_vision) — 코인마다 최초 관측이 max(1년 전, 업비트 최초 일봉) + 2일 안쪽인가.
-- 늦게 상장한 코인은 그 날부터다. 시계열 이름 = '<지표>:<코인>' · 지표마다 같은 날 시작이라 whale_n 만 본다
with s as (select split_part(series_id, ':', 2) coin, min(observed_at) f
             from forecast.series_point where source = 'binance_vision' and series_id like 'whale\_n:%' group by series_id),
j as (select s.coin, s.f <= greatest(now() - interval '365 days',
              (select min(open_time) from forecast.price_bar b where b.source = 'upbit' and b.symbol = 'KRW-' || s.coin and b.interval = '1d')) + interval '2 days' as ok
        from s)
select count(*) filter (where ok)::float as pos, count(*)::float as target,
       count(*) filter (where ok) || ' / ' || count(*) || ' 코인' ||
       coalesce(' · 남음 ' || (select string_agg(coin, ', ') from (select coin from j where not ok order by coin limit 5) x), '') as detail
  from j
