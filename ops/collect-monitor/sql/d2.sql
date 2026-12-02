-- D2 패널 칸 실측 — 마지막 회차(하루 두 번)의 결함 칸 수
with last as (select max(run_at) at from panel_cell_check)
select (select at from last) at time zone 'UTC' as last_at,
       (select count(*) from panel_cell_check c, last where c.run_at = last.at and c.tier = 'defect')::float as value,
       '결함 ' || (select count(*) from panel_cell_check c, last where c.run_at = last.at and c.tier = 'defect')
         || ' · ' || (select count(distinct symbol) from panel_cell_check c, last where c.run_at = last.at) || '종목' as detail
