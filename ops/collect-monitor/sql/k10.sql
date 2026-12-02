-- K10 국내 시황 제목(실시간) — 매분 수집만. 백필은 옛 제목을 지금 받아 max 를 덮는다 → 게시 뒤 하루 안에 받은 최근 8일 게시만
select max(collected_at) at time zone 'UTC' as last_at,
       count(*) filter (where collected_at >= date_trunc('day', now() at time zone 'Asia/Seoul') - interval '9 hours'
                          and collected_at < published_at + interval '1 day')::float as total,
       '오늘 ' || count(*) filter (where collected_at >= date_trunc('day', now() at time zone 'Asia/Seoul') - interval '9 hours'
                          and collected_at < published_at + interval '1 day') || '건' as detail
  from kr_news_title
 where published_at > (now() at time zone 'UTC') - interval '8 days' and collected_at < published_at + interval '1 day'
