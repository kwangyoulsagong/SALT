-- N6 본문 덮임 — 켜진 매체 제목 가운데 1시간 안에 본문을 받은 비율(지난 24시간, 1시간 전까지).
-- 셈은 ops/ai-body-coverage.sql과 같다 — 그 파일은 매체별 표, 이 줄은 켜진 매체 합 한 값
-- 덮음 = 이어진 원문 주소의 본문이 게시 1시간 안에 있다 — 어느 행이 받았든(SRV-REQ-072)
with win as (select now() - interval '25 hours' as lo, now() - interval '1 hour' as hi),
titles as (
  select 'kr:' || t.serial as key from kr_news_title t, win
   where t.kind = 'news' and not t.promo
     and t.published_at >= (win.lo at time zone 'utc') and t.published_at < (win.hi at time zone 'utc')
     and (select count(*) from kr_news_title_symbol s where s.serial = t.serial) between 1 and 2
  union all
  select 'coin:' || a.id from news_articles a, win
   where a.published_at >= (win.lo at time zone 'utc') and a.published_at < (win.hi at time zone 'utc') and cardinality(a.symbols) between 1 and 2),
on_ as (select ((b.status = 'ok' and b.fetched_at <= b.title_published_at + interval '1 hour') or exists (select 1 from news_ai_body s where s.item_url = b.item_url and s.status = 'ok' and s.fetched_at <= b.title_published_at + interval '1 hour')) as covered from titles t join news_ai_body b on b.key = t.key join news_outlet o on o.id = b.outlet_id where o.enabled)
select now() as last_at,
       case when count(*) = 0 then null else count(*) filter (where covered)::float / count(*) end as value,
       '켜진 매체 1시간 안 ' || count(*) filter (where covered) || '/' || count(*) || ' (24시간)' as detail
  from on_
