-- F5 예측 산출 — 넷 중 가장 오래된 회차(β · 기저율 · 등급 · 단타 시험)
select least((select max(as_of) from forecast.move_beta), (select max(as_of) from forecast.base_rate_stat),
             (select max(run_as_of) from forecast.judgment_tier), (select max(run_as_of) from forecast.short_horizon_test)) as last_at,
       '베타 ' || to_char((select max(as_of) from forecast.move_beta) at time zone 'Asia/Seoul', 'MM-DD HH24:MI')
         || ' · 기저율 ' || to_char((select max(as_of) from forecast.base_rate_stat) at time zone 'Asia/Seoul', 'MM-DD HH24:MI')
         || ' · 등급 ' || to_char((select max(run_as_of) from forecast.judgment_tier) at time zone 'Asia/Seoul', 'MM-DD HH24:MI')
         || ' · 단타 ' || to_char((select max(run_as_of) from forecast.short_horizon_test) at time zone 'Asia/Seoul', 'MM-DD HH24:MI') as detail
