-- B8 판단 과거 검산(7일마다) — salt-forecast/ops/signal-skill-stale.sql 과 같은 범위. created_at 은 UTC 벽시계라 UTC 로 비교(그 파일의 localtimestamp 는 세션 KST 에서 9시간 어긋난다)
select max(created_at) at time zone 'UTC' as last_at,
       to_char(max(created_at) + interval '9 hours', 'MM-DD HH24:MI') || ' 마지막 쓰기' as detail
  from symbol_judgment_snapshots
 where sample_origin in ('backtest_full', 'backtest_price_only') and (signal_type not like 'kr\_stock.%' or signal_type like 'kr\_stock.scalp.%')
