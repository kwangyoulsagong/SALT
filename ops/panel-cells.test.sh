#!/bin/zsh
# 패널 칸 채움 점검 결함 주입 시험(OPS-004 수용 기준) — 회차 하나를 트랜잭션 안에서 만들고 · 점검 쿼리를 돌리고 · 되돌린다(ROLLBACK).
# 실 DB 를 바꾸지 않는다. 기준선(마지막 실측 그대로)이 ok 여야 각 주입의 ✗ 가 그 결함 때문이라고 말할 수 있다.
set -u
ROOT=${0:A:h:h}
url=$(sed -n 's/^DATABASE_URL="\{0,1\}\([^"?]*\).*/\1/p' "$ROOT/salt-server/.env" | head -1)
fail=0
# 문턱은 수집 모니터 목록 한 곳(OPS-006)
VARS=(${=$(node "$ROOT/ops/collect-monitor/src/cli.mjs" psql-vars)})

run() { # $1 이름  $2 주입 SQL  $3 줄 이름  $4 칸(3 코인 · 4 국내)  $5 기대 앞머리
  local out
  out=$(psql "$url" -At -F '|' $VARS -v ON_ERROR_STOP=1 <<SQL 2>&1
BEGIN;
$2
\i $ROOT/ops/panel-cells.sql
ROLLBACK;
SQL
)
  local cell; cell=$(print -r -- "$out" | grep -E "^[0-9]+\|$3\|" | cut -d'|' -f"$4")
  if [[ $cell == $5* ]]; then print "  통과  $1 — $cell"; else print "  실패  $1 — 기대 '$5' · 실제 '${cell:-없음}'"; fail=1; fi
}

# 마지막 회차를 그대로 새 시각으로 복사하고(주입의 바탕) 한 칸만 바꾼다
COPY="insert into panel_cell_check (id, run_at, market, symbol, cell_key, tier, stale, new_symbol)
      select gen_random_uuid()::text, now() at time zone 'utc', market, symbol, cell_key, tier, stale, new_symbol
        from panel_cell_check where run_at = (select max(run_at) from panel_cell_check);"
LAST="(select max(run_at) from panel_cell_check)"
ONE="(select symbol from panel_cell_check where run_at = $LAST and market = 'crypto' order by symbol limit 1)"

run "기준선 코인 원인"     "select 1;" "원인 근거 결과" 3 "ok"
run "기준선 국내 점검"     "select 1;" "점검 한 줄" 4 "ok"
run "코인 한 종목 원인 결함" "$COPY update panel_cell_check set tier = 'defect' where run_at = $LAST and cell_key = 'cause' and symbol = $ONE;" "원인 근거 결과" 3 "✗"
run "국내 시나리오 1일 결함" "$COPY update panel_cell_check set tier = 'defect' where run_at = $LAST and cell_key = 'scenario.1d' and market = 'kr';" "시나리오 1일" 4 "✗"
run "멈춘 종목"            "$COPY update panel_cell_check set stale = true where run_at = $LAST and symbol = $ONE;" "멈춘 종목" 3 "✗"
run "새 종목 빈 칸"        "$COPY update panel_cell_check set new_symbol = true, tier = case when cell_key = 'verdict' then 'defect' else tier end where run_at = $LAST and symbol = $ONE;" "새 종목 빈 칸" 3 "✗"
run "실측 없음"            "delete from panel_cell_check;" "마지막 실측" 3 "없음"
run "26시간 넘게 안 돎"     "update panel_cell_check set run_at = run_at - interval '2 days';" "마지막 실측" 4 "✗"
# FR-6 본문 덮임 — 창 안 제목을 하나 만들고(코인 원장) 켜진 매체 본문을 1시간 안/밖에 붙인다. 나머지 창 안 행은 지운다(트랜잭션 안)
# 바탕은 '지난 28시간 내내 깨어 있음' — 실행 원장을 1분마다 한 줄로 채운다(실제 원장의 수면에 시험이 흔들리지 않게, OPS-008)
AWAKE="delete from collector_run where finished_at > now() - interval '28 hours';
  insert into collector_run (id, job, process, started_at, finished_at, status, duration_ms)
  select 't_run_' || g, 't', 't', now() - g * interval '1 minute', now() - g * interval '1 minute', 'ok', 0 from generate_series(0, 28 * 60) g;"
# 그 사이 잠: 지금 기준 $1 분 전 ~ $2 분 전 줄을 지운다
SLEEP() { print -r -- "delete from collector_run where id like 't_run_%' and finished_at < now() - interval '$2 minutes' and finished_at > now() - interval '$1 minutes';" }
COIN_ONE="$AWAKE delete from news_ai_body; insert into news_outlet (id, name, market, enabled, robots_verdict, terms_verdict, terms_note, checked_at)
  values ('t_outlet', 't', 'coin', true, 'allowed', 'ok', 't', now()) on conflict (id) do update set enabled = true;
  delete from news_articles where published_at > (now() at time zone 'utc') - interval '26 hours';
  insert into news_articles (id, title, content, url, source, symbols, published_at, updated_at)
  values ('t_cov', 't', 't', 'https://t.example/1', 't', '{BTC}', (now() - interval '2 hours') at time zone 'utc', now());"
BODY="insert into news_ai_body (key, market, title, title_published_at, outlet_id, via, status, linked_at, fetched_at)
  values ('coin:t_cov', 'coin', 't', now() - interval '2 hours', 't_outlet', 'rss_direct', 'ok', now(), now() - interval"
run "본문 덮임 1시간 안"     "$COIN_ONE $BODY '90 minutes');" "본문 덮임" 3 "ok 100%"
run "본문 덮임 1시간 넘김"   "$COIN_ONE $BODY '30 minutes');" "본문 덮임" 3 "✗ 0%"
run "본문 덮임 막힌 매체"    "$COIN_ONE update news_outlet set enabled = false where id = 't_outlet'; $BODY '90 minutes');" "본문 덮임" 3 "✗"
# SRV-REQ-070 — 모음 원천 제목(매체 없이 unmatched)은 허용 분모 밖 · '모음' 몫으로만 센다
AGG="insert into news_articles (id, title, content, url, source, symbols, published_at, updated_at)
  values ('t_agg', 't2', 't', 'https://t.example/2', 't', '{ETH}', (now() - interval '2 hours') at time zone 'utc', now());
  insert into news_ai_body (key, market, title, title_published_at, outlet_id, via, status, linked_at)
  values ('coin:t_agg', 'coin', 't2', now() - interval '2 hours', null, null, 'unmatched', now());"
run "본문 덮임 모음 원천 분모 밖" "$COIN_ONE $AGG $BODY '90 minutes');" "본문 덮임" 3 "ok 50% · 허용 100% · 막힘 0% · 모음 50%"
run "본문 덮임 제목 0"       "$COIN_ONE delete from news_articles where id = 't_cov';" "본문 덮임" 3 "? 제목 0"
# 깨어 있던 시간 시계(OPS-008) — 제목은 2시간 전 게시. 벽시계로는 다 1시간 밖이다
# 아래 둘은 3시간 전 게시 — 깬 시간이 1시간을 넘겨 판정할 때가 된 상태에서 경계를 가른다
OLD1=${COIN_ONE//2 hours/3 hours}; OLD2=${BODY//2 hours/3 hours}
run "본문 덮임 자는 동안 늦게 받음"  "$OLD1 $(SLEEP 170 60) $OLD2 '15 minutes');" "본문 덮임" 3 "ok 100%"
run "본문 덮임 깨어 있었는데 늦게"   "$COIN_ONE $BODY '10 minutes');" "본문 덮임" 3 "✗ 0%"
# 잠 170~140 · 5분 깸 · 잠 135~100 → 합치면 깬 시간 58분(덮음), 안 합치면 63분(못 덮음)
run "본문 덮임 짧은 깸은 잠으로"     "$OLD1 $(SLEEP 170 140) $(SLEEP 135 100) $OLD2 '52 minutes');" "본문 덮임" 3 "ok 100%"
run "본문 덮임 긴 깸은 깸으로"       "$OLD1 $(SLEEP 170 140) $(SLEEP 125 90) $OLD2 '52 minutes');" "본문 덮임" 3 "✗ 0%"
run "본문 덮임 깬 지 1시간 안 · 미수신" "$COIN_ONE $(SLEEP 110 5);" "본문 덮임" 3 "? 제목 0"
run "본문 덮임 깬 지 1시간 넘게 미수신" "$COIN_ONE $(SLEEP 110 70);" "본문 덮임" 3 "✗ 0%"
# 수면 중 놓침 — 원문 주소를 못 이은(unmatched) 켜진 매체 제목. 자는 동안 게시 + 30분 넘게 더 잠일 때만 분모에서 뺀다
LOST="insert into news_ai_body (key, market, title, title_published_at, outlet_id, via, status, linked_at)
  values ('coin:t_cov', 'coin', 't', now() - interval '3 hours', 't_outlet', 'rss_direct', 'unmatched', now());"
run "놓침 자는 동안 게시 · 오래 잠"    "$OLD1 $(SLEEP 200 90) $LOST" "본문 덮임" 3 "? 제목 0 · 수면 중 놓침 1"
run "놓침 아님 깨어 있을 때 게시"      "$OLD1 $LOST" "본문 덮임" 3 "✗ 0%"
run "놓침 아님 게시 뒤 20분만 더 잠"   "$OLD1 $(SLEEP 200 160) $LOST" "본문 덮임" 3 "✗ 0%"
run "놓침 아님 게시 뒤에 잠듦"         "$OLD1 $(SLEEP 170 90) $LOST" "본문 덮임" 3 "✗ 0%"
run "놓침 매체 없는 모음은 그대로"     "$OLD1 $(SLEEP 200 90) ${LOST/\'t_outlet\'/null}" "본문 덮임" 3 "✗ 0% · 허용 - · 막힘 0% · 모음 100%"
# SRV-REQ-261 — 회사 사정 '소식 없음'(none)은 따로 세고 결함이 아니다. 섞이면 결함만 ✗
run "회사 사정 소식 없음은 결함 아님" "$COPY update panel_cell_check set tier = 'none' where run_at = $LAST and cell_key = 'company' and market = 'crypto';" "회사 사정" 3 "ok 지금 0 · 평소 0 · 대체 0 · 소식 없음 "
run "회사 사정 소식 없음 + 결함 하나" "$COPY update panel_cell_check set tier = case when symbol = $ONE then 'defect' else 'none' end where run_at = $LAST and cell_key = 'company' and market = 'crypto';" "회사 사정" 3 "✗ 지금 0 · 평소 0 · 대체 0 · 소식 없음 "
run "다른 칸엔 소식 없음 글자 없음" "select 1;" "원인 근거 결과" 3 "ok 지금 "
run "되돌린 뒤 코인 원인"   "select 1;" "원인 근거 결과" 3 "ok"
exit $fail
