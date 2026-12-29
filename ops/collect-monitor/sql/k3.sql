-- K3 VI · 시장 조치 — 행은 VI 가 걸릴 때만 생긴다. 하트비트는 지수 · VI 원장(kr-market-status), 여기선 마지막 행만 보여 준다
select max(collected_at) at time zone 'UTC' as last_at,
       '오늘 ' || count(*) filter (where triggered_at >= date_trunc('day', now() at time zone 'Asia/Seoul') - interval '9 hours') || '건' as detail
  from kr_vi_event where collected_at > (now() at time zone 'UTC') - interval '30 days'
