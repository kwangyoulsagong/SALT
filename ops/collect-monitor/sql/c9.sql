-- C9 코인 시장 심리 — 판단 대상마다 매시 계산(서버 crypto-sentiment-refresh). 120분 넘은 심리는 코치가 재료로 쓰지 않는다
select max(calculated_at) at time zone 'UTC' as last_at,
       count(distinct symbol) filter (where calculated_at > (now() at time zone 'UTC') - interval '2 hours')::float as value,
       '2시간 안 ' || count(distinct symbol) filter (where calculated_at > (now() at time zone 'UTC') - interval '2 hours') || '종목' as detail
  from market_sentiments where calculated_at > (now() at time zone 'UTC') - interval '30 days'
