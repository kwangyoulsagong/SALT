-- N2 매체 RSS 피드 — 가장 오래 안 부른 피드 기준(하나라도 멈추면 보인다) · 실패 피드 수
select min(polled_at) as last_at,
       count(*) filter (where status <> 'ok')::float as value,
       count(*) filter (where status = 'ok') || '/' || count(*) || ' ok' as detail
  from news_feed_state
