#!/bin/zsh
# 매일 1회 — 운영 점검(매시) · 업비트 일봉 증분 → 시장 · 거시(바이낸스 · DefiLlama · FRED · 공포탐욕 · DVOL · 거래소 유의 · 온체인 · 도미넌스) → 대형 체결 증분 → live 예측 · 채점 · 게이트 → 국내 주식 일봉 옮기기 · 예측 · 채점 · 게이트 · 실현 변동성 → 주요 사건(일정 · 반응 통계) → 시장 신호(펀딩비 쏠림 · 김치 프리미엄) → 실현 변동성 · BTC 베타 → 시장 국면 → 목표 비중 라이브 원장(월요일 봉이 마감하면 비중, 한 주 뒤 결과).
# salt-server 의 forecast-runner 워커가 서버 부팅 때와 매시 부른다. 마지막 성공이 20시간 안이면 바로 끝난다.
# 단계 하나가 실패해도 나머지는 돈다 — 실패는 종료 코드와 forecast.job_run 에 남는다.
set -u
cd "$(dirname "$0")/.." || exit 1
# 실행 트리 동기화(ops/sync-run.sh) 중이면 끝날 때까지 기다린다 — 최대 2분. 개발 트리엔 이 파일이 없다
for _ in {1..24}; do [[ -e ../.salt-sync.lock ]] || break; sleep 5; done
UV="${UV:-$(command -v uv || echo /opt/homebrew/bin/uv)}"
# 뉴스는 매시(FC-REQ-016) — RSS 가 피드마다 최근 30건만 줘서 하루 한 번이면 빈다. 20시간 게이트 앞에서 따로 돈다.
# 감성 모델(torch)은 nlp 그룹이다. 실패해도 아래 일일 작업은 돈다
if "$UV" run --frozen python -m salt_forecast.jobs.due --job news --hours 0.75 >/dev/null; then
  echo "[$(date -u +%FT%TZ)] news 시작"
  "$UV" run --frozen --group nlp python -m salt_forecast.jobs.news || echo "[$(date -u +%FT%TZ)] news 실패"
fi
# 단타 방향 확률 매시 예측은 여기가 아니라 ops/live.sh(launchd forecast-live, 매시 2분) — 정각 기준이어야 해서(FC-REQ-028 FR-1)
# 운영 점검은 매시(FC-REQ-018) — 일일 작업이 건너뛰어도 "왜 안 돌았나"가 남아야 한다. 막지 않는다
if "$UV" run --frozen python -m salt_forecast.jobs.due --job ops_monitor --hours 0.75 >/dev/null; then
  "$UV" run --frozen python -m salt_forecast.jobs.ops_monitor || echo "[$(date -u +%FT%TZ)] ops_monitor 실패"
fi
if [[ "${FORCE:-0}" != "1" ]] && ! "$UV" run --frozen python -m salt_forecast.jobs.due --job daily --hours 20; then
  exit 0
fi
rc=0
# ingest_search(데이터랩)는 search-interest@1 근거 없음으로 껐다(등록 [decision], FC-REQ-017) — 다시 켜려면 새 등록과 함께
# backfill_whale 은 매일 돌면 증분이다(이미 있는 날은 건너뛴다 — 새 날 하루치 30종목만 받는다)
# 주요 사건(events)은 kr_daily 뒤 — 국내 일정(금통위 · 물가 · 수출입 · 동시만기) 반응이 옮긴 국내 일봉을 읽는다(FC-REQ-021 FR-10).
# 등락 분해 β · σ(move_beta, FC-REQ-027)는 volatility 뒤 — 코인 β 가 그 작업의 btc_beta 다. 지수 · 업종 일별은 서버가 16:05 KST 에 채운다.
# 국내 주식(FC-REQ-009)은 서버가 채운 일봉을 옮기고(ingest_kr_stock) 예측 · 채점 · 게이트(kr_daily) · 실현 변동성(kr_volatility). 서버 KIS 가
# 꺼져 있으면 0건 — 실패로 남지만 코인 단계는 막지 않는다
# 조건부 기저율(base_rate, FC-REQ-028 FR-2)은 국내 일봉 옮긴 뒤 — 문턱의 기준 종가가 그 일봉이다. 23초
# 판단 라벨 등급(judgment_tier, FC-REQ-028 FR-6)은 점검 채점 뒤 — 서버가 채점을 끝낸 판단 원장(export 뷰)을 읽는다. 1초
# 소식 측정 태그(news_reaction, FC-REQ-028 FR-3)는 국내 일봉 옮긴 뒤 — 반응 · 선반영의 마지막 봉이 그 일봉이다. 23초
# 사건 반응 창 · 선반영 삼분위(event_window, FC-REQ-028 FR-8)는 그 뒤 — 같은 사전 · 같은 초과. 약 5초
# 예측 실험 H3 큰 움직임 × 소식(move_news, move-news@1)은 그 뒤 — 사건을 라벨 전에 기록 · 닫힌 것 채점. 약 8초
# 예측 실험 H1 흔들림 · 범위(vol_range, vol-range@1)는 그 뒤 — 1차 판정 · 전진 예측 기록 · 채점. 코인 1시간봉 · 국내 일봉. 약 15초
# 개인 재무 구간 채점(personal_scoring, FC-REQ-024)은 끝 — 저축 · 가계부 export 뷰만 읽고 시세와 무관. 1초 안
# 밸류에이션 밴드 적립(accumulation_band, FC-REQ-029)은 그 뒤 — ingest_market 의 ECOS · Coin Metrics 를 읽는다. 1초 안
# 거래 유의 · 주의 라이브 통계(market_warning, market-warning@1 · FC-REQ-062)는 끝 — ingest_market 의 오늘 스냅샷 · 업비트 일봉을 읽고 리포트만 쓴다. 약 1초
# 온톨로지 네 층(ontology_build)은 그 뒤 — 서버 원인 스냅샷 → 사건 · 근거 · 원인 후보, 일봉 → 결과. 원인 설명 채점(cause_explain, cause-explain@1)이 바로 뒤. 둘 합 약 1초
steps=(ingest_prices ingest_market backfill_whale daily ingest_kr_stock kr_daily kr_volatility base_rate trade_check_score judgment_tier news_reaction event_window move_news vol_range ontology_build cause_explain events signals volatility market_regime move_beta target_weight_live personal_scoring accumulation_band market_warning)
# 규칙 IC 백테스트는 주 1회 — 매일 돌 이유가 없고 48초 걸린다(FC-REQ-008). 요일이 아니라 "마지막 성공 6.5일 전"으로 고른다:
# 월요일에만 돌게 했더니 2026-10-05 월요일에 배치가 한 번도 돌지 않아 그 주를 통째로 건너뛰었다(FC-REQ-018)
"$UV" run --frozen python -m salt_forecast.jobs.due --job rule_ic --hours 156 >/dev/null && steps+=(rule_ic)
# 점검 채점(trade_check_score, FC-REQ-028 FR-4)은 매일 돌고, 주간 리포트(short-horizon-*.md)는 6.5일마다 한 번
weekly_check_report=0
"$UV" run --frozen python -m salt_forecast.jobs.due --job trade_check_report --hours 156 >/dev/null && weekly_check_report=1
# 오늘 등락 한 줄(③) 운영 리포트(move-explain-*.md, FC-REQ-027 FR-4~6)도 6.5일마다 — 켜기 문턱이 아니라 나빠짐 감시
weekly_move_report=0
"$UV" run --frozen python -m salt_forecast.jobs.due --job move_explanation_report --hours 156 >/dev/null && weekly_move_report=1
# 온톨로지 식별자 해소 품질(O2 — 라벨 재채점 · 이름 충돌, FC-REQ-022 FR-10~12)은 주 1회
"$UV" run --frozen python -m salt_forecast.jobs.due --job ontology_quality --hours 156 >/dev/null && steps+=(ontology_quality)
# 운영 점검은 일일 작업 뒤에도 한 번 — 방금 돈 결과를 같은 시간 행에 덮어쓴다
steps+=(ops_monitor)
for step in "${steps[@]}"; do
  echo "[$(date -u +%FT%TZ)] ${step} 시작"
  "$UV" run --frozen python -m "salt_forecast.jobs.${step}" || { echo "[$(date -u +%FT%TZ)] ${step} 실패"; rc=1; }
done
# 장중 기저율 통계(base-rate@3, FC-REQ-028 FR-7) — 인자가 있어 루프 밖. 먼저 국내 5분봉을 서버 보관 전부(400일)로 다시 옮긴다:
# 서버 밤 백필(kr-minute-backfill 22:00)이 지난 날을 채우면 5분 실행(최근 3일)은 그 날을 못 본다. 코인 5분봉 2년 · 구간 60일씩
echo "[$(date -u +%FT%TZ)] base_rate_intraday 시작"
"$UV" run --frozen python -m salt_forecast.jobs.ingest_kr_minutes --days 400 >/dev/null || { echo "[$(date -u +%FT%TZ)] 국내 5분봉 전부 옮기기 실패"; rc=1; }
"$UV" run --frozen python -m salt_forecast.jobs.base_rate_intraday stats || { echo "[$(date -u +%FT%TZ)] base_rate_intraday 실패"; rc=1; }
# 단타 방향 확률 전진 시험(short-direction@3)은 매일 — 마지막 적합 · 판정 날짜면 판정. 전 이력 walk-forward 약 2분 — 인자가 있어 루프 밖
echo "[$(date -u +%FT%TZ)] short_direction test 시작"
"$UV" run --frozen python -m salt_forecast.jobs.short_direction test || { echo "[$(date -u +%FT%TZ)] short_direction test 실패"; rc=1; }
if [[ $weekly_check_report == 1 ]]; then
  "$UV" run --frozen python -m salt_forecast.jobs.trade_check_score --report || rc=1
fi
if [[ $weekly_move_report == 1 ]]; then
  "$UV" run --frozen python -m salt_forecast.jobs.move_explanation_report || rc=1
fi
echo "[$(date -u +%FT%TZ)] 끝 rc=${rc}"
exit $rc
