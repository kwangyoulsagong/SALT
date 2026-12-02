-- D4 원인 스냅샷(08:40 · 16:40)
select max(captured_at) as last_at from cause_snapshot where trade_date > (now() at time zone 'Asia/Seoul')::date - 14
