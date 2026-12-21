-- N6 본문 덮임 — 켜진 매체 제목 가운데 깨어 있던 시간 1시간 안에 본문을 받은 비율(지난 25시간 게시 · 판정할 때가 된 것만).
-- 셈은 ops/ai-body-coverage.sql과 같다 — 그 파일은 매체별 표, 이 줄은 켜진 매체 합 한 값. 시계는 아래 [awake-clock]
with win as (select now() - interval '25 hours' as lo, now() as hi),
titles as (
  select 'kr:' || t.serial as key, t.published_at at time zone 'utc' as pub from kr_news_title t, win
   where t.kind = 'news' and not t.promo
     and t.published_at >= (win.lo at time zone 'utc') and t.published_at < (win.hi at time zone 'utc')
     and (select count(*) from kr_news_title_symbol s where s.serial = t.serial) between 1 and 2
  union all
  select 'coin:' || a.id, a.published_at at time zone 'utc' from news_articles a, win
   where a.published_at >= (win.lo at time zone 'utc') and a.published_at < (win.hi at time zone 'utc') and cardinality(a.symbols) between 1 and 2),
base as (
  select t.key, t.pub, b.status, b.fetched_at, b.item_url, b.outlet_id
    from titles t join news_ai_body b on b.key = t.key join news_outlet o on o.id = b.outlet_id where o.enabled),
-- [awake-clock] 깨어 있던 시간으로 잰다(OPS-008). 맥이 자거나 꺼지면 아무것도 못 받고, 깨면 따라잡는다(서버 catchUp ·
-- 뉴스 워커). 그래서 '1시간 안'은 벽시계가 아니라 깨어 있던 시간이다 — 모니터 나이가 수면에 자라지 않는 것과 같다(calendar.mjs).
--   잠 = 실행 원장(collector_run)이 3분 넘게 빈 구간. 10분 안 되는 깸(덮개 닫힘의 15분마다 1분 깸)은 잠으로 합친다
--   due     = 게시 뒤 깨어 있던 시간 ≥ 1시간 — 아직 아니면 판정하지 않는다(분모 밖)
--   covered = 게시 → 본문을 받을 때까지 깨어 있던 시간 ≤ 1시간(이어진 원문 주소의 본문을 어느 행이 받았든)
--   missed  = 수면 중 놓침 — 잠든 동안 게시됐고 그 뒤 30분 넘게 더 잤는데 원문 주소를 못 이음(unmatched). 매체 RSS 는 최근 것만 준다
--             (2026-12-21 실측 가장 짧은 피드 약 30분치 · 제민일보 3시간) — 깨도 따라잡을 길이 없어 분모에서 빼고 수를 따로 적는다.
--             더 짧게 잤거나 깨어 있을 때 게시됐으면 이을 수 있었다 — 못 덮음 그대로
-- 세 파일(collect-monitor/sql/n6 · ai-body-coverage · panel-cells)이 이 블록을 글자 그대로 같이 쓴다(test/sqlShared.test.mjs).
-- 앞에 base(key · pub · status · fetched_at · item_url · outlet_id) 가 있어야 한다
sleep_gap as (
  select p as lo, f as hi from (
    select f, lag(f) over (order by f) as p from (
      select finished_at as f from collector_run where finished_at > now() - interval '27 hours'
      union all select max(finished_at) from collector_run where finished_at <= now() - interval '27 hours'
      union all select now()) r) g
   where f - p > interval '3 minutes'),
asleep as (
  select min(lo) as lo, max(hi) as hi from (
    select lo, hi, sum(case when lo - prev_hi < interval '10 minutes' then 0 else 1 end) over (order by lo) as grp
      from (select lo, hi, lag(hi) over (order by lo) as prev_hi from sleep_gap) a) b
   group by grp),
judged as (
  select x.*,
         (now() - x.pub) - (select coalesce(sum(greatest(interval '0', least(z.hi, now()) - greatest(z.lo, x.pub))), interval '0')
                              from asleep z) >= interval '1 hour' as due,
         coalesce((f.at - x.pub) - (select coalesce(sum(greatest(interval '0', least(z.hi, f.at) - greatest(z.lo, x.pub))), interval '0')
                                      from asleep z) <= interval '1 hour', false) as covered,
         (f.at is not null and f.at - x.pub > interval '1 hour') as caught_up,
         (x.status = 'unmatched' and x.outlet_id is not null and f.at is null
           and exists (select 1 from asleep z where z.lo <= x.pub and z.hi - x.pub > interval '30 minutes')) as missed
    from base x
    left join lateral (select least(case when x.status = 'ok' then x.fetched_at end,
                                    (select min(s.fetched_at) from news_ai_body s where s.item_url = x.item_url and s.status = 'ok')) as at) f on true),
-- [/awake-clock]
ready as (select * from judged where due)
select now() as last_at,
       count(*) filter (where covered)::float / nullif(count(*) filter (where not missed), 0) as value,
       '켜진 매체 깨어 1시간 안 ' || count(*) filter (where covered) || '/' || count(*) filter (where not missed) || ' (25시간)'
         || case when count(*) filter (where covered and caught_up) > 0
                 then ' · 깬 뒤 따라잡음 ' || count(*) filter (where covered and caught_up) else '' end
         || case when count(*) filter (where missed) > 0
                 then ' · 수면 중 놓침 ' || count(*) filter (where missed) else '' end as detail
  from ready
