-- K14 KIS 토큰 — 오늘(KST) 발급 수. 하루 발급이 상한을 넘으면 지연(재기동마다 새로 받는 결함)
select max(issued_at) at time zone 'UTC' as last_at,
       count(*) filter (where issued_at >= date_trunc('day', now() at time zone 'Asia/Seoul') - interval '9 hours')::float as value,
       '오늘 발급 ' || count(*) filter (where issued_at >= date_trunc('day', now() at time zone 'Asia/Seoul') - interval '9 hours') || ' · ' || string_agg(distinct token_type, ',') as detail
  from external_api_tokens where provider ilike 'kis%'
