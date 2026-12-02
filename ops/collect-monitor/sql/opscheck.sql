-- 예측 점검(ops_check) — 마지막 회차. 판정 문턱의 주인은 예측 `domain/ops_health.py`(복사하지 않고 결과만 읽는다)
select as_of, subject, status, last_ok_at, detail, checked_at from forecast.ops_check
 where as_of = (select max(as_of) from forecast.ops_check) order by subject
