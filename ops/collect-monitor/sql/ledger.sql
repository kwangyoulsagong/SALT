-- 실행 원장(collector_run) — 작업마다 최근 회차 30개(오래된 것부터 정렬은 앱에서). 인덱스 (job, finished_at desc)
select r.job, r.process, r.started_at, r.finished_at, r.status, r.duration_ms, r.rows, r.cursor_before, r.cursor_after, r.remaining, r.note, r.error
  from (select distinct job from collector_run where finished_at > now() - interval '2 days') j
  cross join lateral (select * from collector_run c where c.job = j.job order by finished_at desc limit 30) r
