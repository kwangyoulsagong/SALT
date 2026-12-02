-- C3 코인 5분봉 구멍 — 거래소에 안 물어본 구간(채운 위치가 20분 넘게 밀림 · 없음). 값 = 상위 50 안의 밀린 수
with top50 as (select symbol from market_assets where asset_type = 'crypto' and is_active order by trade_value_24h desc nulls last limit 50),
lag as (select t.symbol from market_assets t
          left join price_fill_mark m on m.asset_type = 'crypto' and m.symbol = t.symbol and m.timeframe = '5m'
         where t.asset_type = 'crypto' and t.is_active and (m.filled_through is null or m.filled_through < now() - interval '20 minutes'))
select now() as last_at,
       (select count(*) from lag where symbol in (select symbol from top50))::float as value,
       '상위 50 밀림 ' || (select count(*) from lag where symbol in (select symbol from top50)) || ' · 전체 ' || (select count(*) from lag) as detail
