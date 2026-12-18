-- N7 공식 원천(SRV-REQ-264) — 프로젝트 블로그 피드(1시간) · GitHub 릴리스(6시간). 가장 오래 안 부른 원천 기준 · 켜진 것만
select min(f.polled_at) as last_at,
       count(*) filter (where f.status not in ('ok', 'not_modified'))::float as value,
       count(*) filter (where f.status in ('ok', 'not_modified')) || '/' || count(*) || ' ok · 본문 '
         || (select count(*) from news_ai_body b where b.via = 'official') as detail
  from news_feed_state f join news_outlet o on o.id = f.outlet_id
 where o.enabled and f.outlet_id like 'official\_%'
