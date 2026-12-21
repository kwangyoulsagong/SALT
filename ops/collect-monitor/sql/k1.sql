-- K1 국내 현재가. 값 = 받고 있는 종목(지난 24시간 안에 받음) 가운데 가장 새 것보다 15분 넘게 뒤처진 수(OPS-010).
-- 유니버스에서 빠져 멈춘 종목은 화면이 지난 종가로 보여 준다 — 24시간이 지나면 세지 않는다
with n as (select max(price_updated_at) as t from kr_stock_quotes)
select (select t from n) at time zone 'UTC' as last_at,
       count(*) filter (where q.price_updated_at < n.t - interval '15 minutes')::float as value,
       count(*)::float as total,
       '뒤처진 종목 ' || count(*) filter (where q.price_updated_at < n.t - interval '15 minutes') || '/' || count(*) as detail
  from kr_stock_quotes q cross join n where q.price_updated_at > n.t - interval '24 hours'
