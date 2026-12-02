-- 공통 원인 칩 — DB 연결(사용 / 최대)
select count(*)::float as value, current_setting('max_connections')::float as total from pg_stat_activity
