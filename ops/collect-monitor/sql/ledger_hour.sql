-- D5 스케줄 · 루프 — 지난 1시간 작업 × 상태 회차 수. ledger.sql 은 작업당 최근 30회라 매분 작업(kr-quote-poll)의 1시간을 못 센다. 인덱스 (finished_at)
select job, status, count(*)::int as n from collector_run where finished_at > now() - interval '1 hour' group by job, status
