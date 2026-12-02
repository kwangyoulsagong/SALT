-- B7 국내 백테스트(한 번) — 게이트 식은 salt-forecast/ops/kr-backtest-done.sql 과 같다(그 파일이 주인 — 바뀌면 여기도). 0 보다 크면 끝
select count(*)::float as pos, 1::float as target, count(*) || '행' as detail from symbol_judgment_snapshots
 where sample_origin in ('backtest', 'backtest_full') and signal_type like 'kr\_stock.long\_term.%'
