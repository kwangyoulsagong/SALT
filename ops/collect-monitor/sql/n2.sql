-- N2 매체 RSS 피드 — 지금 켜진 매체 RSS 만(공식 원천은 N7 — 부르는 주기가 다르다). 가장 오래 안 부른 피드 기준(하나라도 멈추면
-- 나이로 보인다 — 실패한 회차는 상태 행을 고치지 않는다). 막은 매체의 멈춘 행이 나이를 끌던 것도 뺀다(2026-12-18 디지털애셋, OPS-008)
-- 실패 피드 = 정상(ok) · 바뀐 것 없음(not_modified, HTTP 304 — 조건부 요청의 정상 답)이 아닌 상태
select min(f.polled_at) as last_at,
       count(*) filter (where f.status not in ('ok', 'not_modified'))::float as value,
       count(*) filter (where f.status in ('ok', 'not_modified')) || '/' || count(*) || ' ok'
         || case when count(*) filter (where f.status = 'not_modified') > 0
                 then ' (바뀐 것 없음 ' || count(*) filter (where f.status = 'not_modified') || ')' else '' end as detail
  from news_feed_state f join news_outlet o on o.id = f.outlet_id
 where o.enabled and f.outlet_id not like 'official\_%'
