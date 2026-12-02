-- N1 뉴스(영문 · 한글) — 만든 시각
select max(created_at) at time zone 'UTC' as last_at,
       count(*) filter (where created_at > (now() at time zone 'UTC') - interval '24 hours')::float as total,
       '24시간 ' || count(*) filter (where created_at > (now() at time zone 'UTC') - interval '24 hours') || '건' as detail
  from news_articles
