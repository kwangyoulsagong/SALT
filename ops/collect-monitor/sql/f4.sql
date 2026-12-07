-- F4 예측 봉 — 대표 종목(KRW-BTC). 나이 = 5분봉 마감 기준 · 값 = 1시간봉 마감 뒤 분(문턱 2시간). 기본 키 앞자리(source, symbol, interval)로만 찾는다
with b as (select (select max(open_time) from forecast.price_bar where source = 'upbit' and symbol = 'KRW-BTC' and interval = '5m') m5,
                  (select max(open_time) from forecast.price_bar where source = 'upbit' and symbol = 'KRW-BTC' and interval = '1h') h1)
select m5 + interval '5 minutes' as last_at,
       extract(epoch from now() - (h1 + interval '1 hour')) / 60 as value,
       '5분봉 ' || to_char(m5 at time zone 'Asia/Seoul', 'MM-DD HH24:MI') || ' · 1시간봉 ' || to_char(h1 at time zone 'Asia/Seoul', 'MM-DD HH24:MI') as detail
  from b
