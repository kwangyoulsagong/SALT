-- 패널 칸 채움 점검(OPS-004) — 마지막 실측 회차(`panel_cell_check`, 하루 두 번 서버 워커)만 읽는다. 읽기 전용 · 표 하나 · 5초 안.
-- 문턱 :panel_stale_h · :body_target_pct 는 ops/collect-monitor/collectors.json 한 곳(OPS-006 — cli.mjs psql-vars).
-- 줄 = 이름 | 코인 | 국내. 칸마다 "지금 n · 평소 n · 대체 n · 결함 n", 결함 > 0 이면 앞에 ✗ (FR-1).
-- 회사 사정은 추출 사실(DART 공시 · 켜진 매체 본문 — F017 v4 2b · 2c)이 없는 종목이면 결함 — 숨기지 않는다.
-- 단 쓸 수 있는 원천(켜진 매체 제목 · DART 공시)이 365일 안에 하나도 없는 종목은 '소식 없음'(tier none — SRV-REQ-261)으로 따로 센다. 결함 아님.
with last as (select max(run_at) as at from panel_cell_check),
cur as (select c.* from panel_cell_check c, last where c.run_at = last.at),
names(cell_key, label, ord) as (values
  ('scenario.1h','시나리오 1시간',1), ('scenario.4h','시나리오 4시간',2), ('scenario.1d','시나리오 1일',3), ('scenario.5d','시나리오 5일',4),
  ('verdict','점검 한 줄',5), ('cause','원인 근거 결과',6), ('company','회사 사정',7),
  ('track.scalp','성적(단타)',8), ('track.long_term','성적(장기)',9), ('explanation.scalp','해설(단타)',10), ('explanation.long_term','해설(장기)',11)),
cell as (
  select n.ord, n.label, m.market,
         count(*) filter (where c.tier = 'now') as now_n, count(*) filter (where c.tier = 'usual') as usual_n,
         count(*) filter (where c.tier = 'longer') as longer_n, count(*) filter (where c.tier = 'defect') as defect_n,
         count(*) filter (where c.tier = 'none') as none_n
    from names n cross join (values ('crypto'), ('kr')) m(market)
    left join cur c on c.cell_key = n.cell_key and c.market = m.market
   group by n.ord, n.label, m.market),
fmt as (
  select ord, label, market,
         case when now_n + usual_n + longer_n + defect_n + none_n = 0 then '?'
              else (case when defect_n > 0 then '✗ ' else 'ok ' end)
                   || '지금 ' || now_n || ' · 평소 ' || usual_n || ' · 대체 ' || longer_n
                   || case when ord = 7 then ' · 소식 없음 ' || none_n else '' end || ' · 결함 ' || defect_n end as v
    from cell)
select * from (
select 0 as k, '마지막 실측',
       coalesce(to_char((select at from last) at time zone 'utc' at time zone 'Asia/Seoul', 'MM-DD HH24:MI'), '없음'),
       case when (select at from last) is null then '✗ 실측 없음'
            when (select at from last) < now() at time zone 'utc' - make_interval(hours => :panel_stale_h) then '✗ ' || :panel_stale_h || '시간 넘게 안 돎'
            else 'ok ' || (select count(distinct symbol) from cur) || '종목' end
union all
select ord, label, max(v) filter (where market = 'crypto'), max(v) filter (where market = 'kr')
  from fmt group by ord, label
union all
-- FR-2 — 서버 점검이 기준 종가가 묵었다고 본 종목(빈 칸이 아니라 마지막 값으로 보인다)
select 20, '멈춘 종목',
       (select (case when count(distinct symbol) > 0 then '✗ ' else 'ok ' end) || count(distinct symbol) from cur where stale and market = 'crypto'),
       (select (case when count(distinct symbol) > 0 then '✗ ' else 'ok ' end) || count(distinct symbol) from cur where stale and market = 'kr')
union all
-- FR-4 — 지난 회차에 없던 종목 중 결함 칸이 있는 종목(회사 사정 빼고)
select 21, '새 종목 빈 칸',
       (select (case when count(distinct symbol) filter (where tier = 'defect' and cell_key <> 'company') > 0 then '✗ ' else 'ok ' end)
               || count(distinct symbol) filter (where tier = 'defect' and cell_key <> 'company') || ' / 새 ' || count(distinct symbol)
          from cur where new_symbol and market = 'crypto'),
       (select (case when count(distinct symbol) filter (where tier = 'defect' and cell_key <> 'company') > 0 then '✗ ' else 'ok ' end)
               || count(distinct symbol) filter (where tier = 'defect' and cell_key <> 'company') || ' / 새 ' || count(distinct symbol)
          from cur where new_symbol and market = 'kr')
union all
-- FR-6 — AI 경로 본문 덮임. 지난 25시간 종목에 묶인 제목 중 깨어 있던 시간 1시간 안에 본문이 생긴 비율.
-- 앞 숫자 = 제목 전체 기준 · '허용' = 약관 · robots 가 허락한 매체 제목만(목표 90% — 미만 ✗) · '막힘' = 매체가 막아 못 덮는 몫
-- 덮음 = 그 제목이 이어진 원문 주소의 본문이 게시 1시간 안에 있다 — 어느 행이 받았든(SRV-REQ-072: 매체 RSS 항목 행이 원장 제목보다 먼저 받는다)
-- '모음' = 모음 원천(KIS '인포스탁' 등) 제목 중 어느 매체 RSS 에도 없는 몫(매체 없이 unmatched — SRV-REQ-070). 매체가 아니라 허용 분모 밖
-- '1시간 안'은 깨어 있던 시간이다 — 맥 수면 · 꺼짐은 세지 않는다(아래 [awake-clock], OPS-008). 아직 판정할 때가 안 된 제목은 빠진다
-- 매체별 · 빠진 매체 상위는 ops/ai-body-coverage.sql
select 22, '본문 덮임', cov.coin, cov.kr from (
  with win as (select now() - interval '25 hours' as lo, now() as hi),
  titles as (
    select 'kr' as market, 'kr:' || t.serial as key, t.published_at at time zone 'utc' as pub from kr_news_title t, win
     where t.kind = 'news' and not t.promo
       and t.published_at >= (win.lo at time zone 'utc') and t.published_at < (win.hi at time zone 'utc')
       and (select count(*) from kr_news_title_symbol s where s.serial = t.serial) between 1 and 2
    union all
    select 'coin', 'coin:' || a.id, a.published_at at time zone 'utc' from news_articles a, win
     where a.published_at >= (win.lo at time zone 'utc') and a.published_at < (win.hi at time zone 'utc')
       and cardinality(a.symbols) between 1 and 2),
  base as (
    select t.market, t.key, t.pub, b.status, b.fetched_at, b.item_url, b.outlet_id, o.enabled,
           (b.status = 'unmatched' and b.outlet_id is null) as aggregate_miss
      from titles t left join news_ai_body b on b.key = t.key left join news_outlet o on o.id = b.outlet_id),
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
  agg as (
    select market, count(*) filter (where not missed) as n, count(*) filter (where covered) as c,
           count(*) filter (where enabled and not missed) as allowed_n, count(*) filter (where enabled and covered) as allowed_c,
           count(*) filter (where not missed and (status = 'blocked' or enabled is false)) as blocked_n,
           count(*) filter (where aggregate_miss) as aggregate_n, count(*) filter (where missed) as missed_n
      from judged where due group by market),
  fmt as (
    select market,
           case when n = 0 then '? 제목 0'
                else (case when allowed_n = 0 and missed_n > 0 then '? ' when allowed_n = 0 or allowed_c * 100 < allowed_n * :body_target_pct then '✗ ' else 'ok ' end)
                     || round(c * 100.0 / n) || '% · 허용 ' || coalesce(round(allowed_c * 100.0 / nullif(allowed_n, 0)) || '%', '-')
                     || ' · 막힘 ' || round(blocked_n * 100.0 / n) || '%' || ' · 모음 ' || round(aggregate_n * 100.0 / n) || '%' end
             || case when missed_n > 0 then ' · 수면 중 놓침 ' || missed_n else '' end as v
      from agg)
  select coalesce((select v from fmt where market = 'coin'), '? 제목 0') as coin,
         coalesce((select v from fmt where market = 'kr'), '? 제목 0') as kr
) cov
) t order by k;
