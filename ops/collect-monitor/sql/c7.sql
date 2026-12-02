-- C7 추적 목록 스냅샷 — 하루 한 번(00:10 UTC)
select max(captured_at) as last_at, max(as_of_date)::text as last_day from market_universe_snapshot
