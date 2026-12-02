-- F2 예측 원천 — 원천마다 마지막 성공 · 실패. 판정은 judge.mjs judgeSources(원천별 문턱 · 폐기 · 꺼짐은 collectors.json)
-- 실패 칸은 성공해도 지워지지 않는다(store/runs.py mark_source) — 실패 시각만 보지 말고 성공 시각과 견준다
select source, last_success_at, last_failure_at, left(last_error, 120) as last_error from forecast.source_status order by source
