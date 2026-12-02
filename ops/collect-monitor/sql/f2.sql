-- F2 예측 원천 — 원천마다 마지막 성공. 성공이 NULL 인 원천은 판정하지 않고 ?(부분 실패를 전체 실패로 기록하는 결함 — 예측 REQ)
select min(last_success_at) filter (where last_success_at is not null) as last_at,
       count(*) filter (where last_success_at is null)::float as value,
       coalesce(string_agg(source, ', ') filter (where last_success_at is null), '') as unknown,
       '성공 기록 없음: ' || coalesce(string_agg(source, ', ') filter (where last_success_at is null), '없음')
         || ' · 26시간 넘음: ' || coalesce(string_agg(source, ', ') filter (where last_success_at < now() - interval '26 hours'), '없음') as detail
  from forecast.source_status
