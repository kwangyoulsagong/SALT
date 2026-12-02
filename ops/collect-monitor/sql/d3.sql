-- D3 LLM 호출 — 24시간 실패율
select max(requested_at) at time zone 'UTC' as last_at,
       case when count(*) = 0 then null else count(*) filter (where not ok)::float / count(*) end as value,
       '실패 ' || count(*) filter (where not ok) || '/' || count(*) || ' (24시간)' as detail
  from llm_call_logs where requested_at > (now() at time zone 'UTC') - interval '24 hours'
