-- K15 전 종목 일봉 밀림 — 상장 보통주 가운데 삼성전자의 **직전** 거래일 봉도 없는 종목 수(한 거래일 늦는 것은 저녁 회차가 도는 중이라 정상).
-- K8 은 대표 종목 하나만 봐서 뒤쪽 182종목이 사흘 멈춘 것을 못 봤다(2026-12-21). 봉이 하나도 없는 종목(신규 · 코드 문제)은 따로 적는다
with ref as (select timestamp as t from price_history where symbol = '005930' and timeframe = '1d' order by timestamp desc offset 1 limit 1),
last as (
  select m.code, (select p.timestamp from price_history p where p.symbol = m.code and p.timeframe = '1d' order by p.timestamp desc limit 1) as t
    from kr_stock_master m where m.group_code = 'ST' and m.delisted_at is null and not m.is_preferred)
select now() as last_at, count(*) filter (where last.t < ref.t)::float as value,
       '밀림 ' || count(*) filter (where last.t < ref.t) || ' / ' || count(*)
         || coalesce(' · 가장 오래된 ' || to_char(min(last.t) filter (where last.t < ref.t) + interval '9 hours', 'MM-DD'), '')
         || case when count(*) filter (where last.t is null) > 0 then ' · 봉 없음 ' || count(*) filter (where last.t is null) else '' end as detail
  from last cross join ref
