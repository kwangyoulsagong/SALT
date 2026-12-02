-- 수집 모니터 읽기 전용 역할(OPS-006 FR-8) — `ops/salt.sh up` 이 관리자 연결로 돌린다. 여러 번 돌려도 같다.
-- SELECT 만 · 기본 읽기 전용 트랜잭션 · 5초 · 연결 2 · 세션 UTC(UTC 벽시계 열과 now() 가 같은 기준). 지우기: drop owned by collect_monitor_ro; drop role collect_monitor_ro;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'collect_monitor_ro') then
    create role collect_monitor_ro login nosuperuser nocreatedb nocreaterole noinherit connection limit 2;
  end if;
end $$;
alter role collect_monitor_ro connection limit 2;
alter role collect_monitor_ro set default_transaction_read_only = on;
alter role collect_monitor_ro set statement_timeout = '5s';
alter role collect_monitor_ro set idle_in_transaction_session_timeout = '10s';
alter role collect_monitor_ro set timezone = 'UTC';
grant connect on database salt_db to collect_monitor_ro;
grant usage on schema public, forecast to collect_monitor_ro;
grant select on all tables in schema public, forecast to collect_monitor_ro;
-- 이후 만들 표도 — 마이그레이션을 돌리는 역할(지금 연결한 관리자)이 만든 것
alter default privileges in schema public grant select on tables to collect_monitor_ro;
alter default privileges in schema forecast grant select on tables to collect_monitor_ro;
-- 비밀 열은 읽지 않는다 — KIS 토큰 원문(external_api_tokens.token)은 빼고 발급 시각 열만. 사람 정보 표는 이 DB 스키마에 없다(identity 는 플랫폼)
revoke select on table public.external_api_tokens from collect_monitor_ro;
grant select (provider, token_type, issued_at, expires_at) on public.external_api_tokens to collect_monitor_ro;
