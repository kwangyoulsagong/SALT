-- C1 코인 시세 — 활성 코인의 현재가 갱신 시각(UTC 벽시계 열). 값 = 가장 새 것보다 10분 넘게 뒤처진 코인 수 —
-- 신선도는 가장 새 것 하나만 봐서 나머지가 멈춰도 정상이었다(OPS-010). 지금이 아니라 가장 새 것과 견줘 잠에 흔들리지 않는다
with a as (select price_updated_at as t from market_assets where asset_type = 'crypto' and is_active), n as (select max(t) as t from a)
select (select t from n) at time zone 'UTC' as last_at,
       count(*) filter (where a.t is null or a.t < n.t - interval '10 minutes')::float as value,
       count(*)::float as total,
       '뒤처진 코인 ' || count(*) filter (where a.t is null or a.t < n.t - interval '10 minutes') || '/' || count(*) as detail
  from a cross join n
