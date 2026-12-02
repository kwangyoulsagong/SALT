---
id: OPS-006
title: "수집 모니터 — 서비스 밖 로컬 웹 앱 하나로 모든 수집기(실시간 · 백필)가 '들어오나 · 움직이나 · 쉬는 건가 · 언제 끝나나'를 묻지 않고 본다"
priority: high
labels: [ops, local, collection, backfill, F016, F017]
created: 2026-12-02
status: in-progress
source: 사용자 "백필 수집 하는거 모니터링 하는 걸 만들어야될거같아" · "웹으로" · "매번 너한테 물어보는것 보다" · "서비스에 넣지말고 다른 앱으로" · "같은 레포지터리에" → "백필 뿐만아니라 모든 수집 모니터링이 필요해 그라파나 디자인처럼 ux 편하게 확인할 수 있게 딥리서치" (2026-12-02)
research: requirements/reports/research/reports/SALT 수집 모니터링 대시보드 설계.md (근거 노트 research_notes/SALT 수집 모니터링 대시보드 설계/)
---

## Summary

수집기가 제대로 도는지 알려면 지금은 매번 Claude 에게 묻는다. Claude 는 로그를 grep 하고 DB 에 쿼리를 쳐서 답한다.
이 일을 **같은 레포 안 별도 로컬 웹 앱** `ops/collect-monitor/`(127.0.0.1:4090)로 옮긴다. 서비스(웹 zone · BFF · 서버 API)에는 넣지 않는다.
화면은 그라파나 같은 운영 대시보드 구성을 따른다. 맨 위 판정 띠에서 시작해 묶음별 수집기 표로, 행을 누르면 상세로 내려간다.
모든 수집기(실시간 약 40개 + 백필 9개)마다 **기대 시각 기준 신선도 · 최근 회차 · 양 · 진척 · ETA** 를 보여 준다.
**판정은 서버 코드(테스트되는 곳)에서 하고, 화면은 표시만 한다.**

## Background

- `ops/salt.sh status` 는 터미널 출력이고 신선도 위주다. 백필 행은 일부러 빼고 센다(`latest()` 국내 제목 줄). 문턱은 `salt.sh` · `collection-status.sql` · `panel-cells.sql` · `ops_health.py` 네 곳에 흩어져 있다
- 되풀이된 사고:
  - 국내 제목 1년 백필이 11-20 부터 12 일 동안 같은 위치에서 매분 "새 0건"으로 헛돌았는데, 손으로 찾았다(`SRV-REQ-065`)
  - 세션 셸에서 띄운 백필이 세션과 함께 죽었다(11-16)
  - 국내 백테스트 게이트가 11-16 ~ 11-25 동안 닫혀 있었다
- **로그가 사라진다** — `ops/lib-run.sh:46` `rotatelogs -n 5 … 20M` 아래에서 `salt-server.log` 는 11-20 16:05 에 20 MB 로 멈췄고, `.log.1` 은 재기동마다 비워진다. 11-20 ~ 12-02 서버 로그가 없다. 고치는 일은 `OPS-007`
- 12-02 실측에서 대시보드가 바로 보여 줘야 할 결함이 나왔다:
  - 예측 `target_weight_live` 가 `LedgerMismatch` 로 실패(12-01 08:34 뒤) · `ops_check` ✗ 3
  - `market_sentiments` 가 11-16 뒤 멈춤(쓰는 곳 없음)
  - KIS 초과율 2.0% · `kr-quote-poll` 중복 건너뜀 46분에 12회 · 코인 5분봉 위치 밀림 3/304

## 도구 결정

**자체 앱으로 만든다.** Node 내장 `http` + `pg`(풀 2) + 자기 이력 저장소(SQLite 또는 JSONL) + 정적 HTML 한 장 + 인라인 SVG 를 쓰고, `@repo/ui` 와 차트 라이브러리는 쓰지 않는다.

그라파나 OSS(13.3.2, Homebrew)는 쓰지 않는다. 이유:

1. 판정(대기 창 · KRX 휴장일 · 헛돌기 · ETA)이 대시보드 JSON 의 SQL 문자열로 흩어져 테스트할 수 없다
2. OSS 에는 쿼리 캐시가 없다
3. 데이터소스 연결 기본값이 100 인데, DB 는 100 개 중 67 개를 쓰고 있다
4. DB 세션이 Asia/Seoul 이라 `$__timeFilter`(UTC) 와 UTC 벽시계 열이 9 시간 어긋난다

UX 는 그라파나 패턴을 빌린다: Stat + 스파크라인, Status history(회차마다 칸 하나 — 빈 칸이 구멍), 셀 색 표, 공유 십자선, 재기동 주석.
나중에 필요해지면 FR-8 의 읽기 전용 역할과 실행 원장 위에 그라파나를 얹을 수 있다(되돌리기 비용 낮음).

## FR

| FR | 내용 |
|---|---|
| FR-1 | **자리 · 경계** — `ops/collect-monitor/`. `salt-microFe` · `bff` · `salt-server` · `salt-forecast` 코드를 import 하지 않고, 그쪽도 이 앱을 import 하지 않는다. 서비스 빌드 · 배포 · pnpm 워크스페이스 밖에 둔다 |
| FR-2 | **수집기 목록 파일 한 곳** `collectors.*` — 줄마다 id · 묶음(process/coin/kr/news/bff/forecast/derived/backfill) · 이름 · 담당 프로세스(`salt.sh` 이름) · 종류(realtime/daily/backfill/check) · 신호 쿼리(SQL 파일) 또는 로그 패턴 · 기대 주기 · 경고/중단 문턱 · 달력(`crypto24`/`krx`/`bizday`/`none`) · 대기 창 · 할 일 한 줄. **문턱은 복사하지 않는다** — 흩어진 네 곳의 값을 이 파일로 모으고 `salt.sh` 가 이 파일을 읽게 바꾼다. 새 수집 워커는 `salt.sh` 이름 표와 이 파일에 같이 넣는다(`OPS-002`) |
| FR-3 | **기대 시각 기반 신선도** — 나이 = (지금 이전 마지막 기대 시각) − (마지막 데이터 시각). 기대 시각은 달력(`market_holidays` · 장 시간 · 영업일) · 대기 창 · 맥 수면 구간으로 계산한다. 장이 닫혀 있으면 나이가 자라지 않는다 |
| FR-4 | **상태 판정** — 아래 상태 모델을 따른다. 롤업은 가장 나쁜 상태이고, `?` 는 따로 센다. 공통 원인이 있으면 그 아래 줄을 억제한다 |
| FR-5 | **백필 진척** — 하트비트(회차)와 워터마크(위치)를 따로 잰다. 회차는 있는데 위치가 기준 시간 넘게 그대로면 `멈춤`(헛돌기), 위치가 거꾸로 가면 결함. ETA = 남은 양 ÷ 최근 24 시간 진척률(대기 창 · 수면을 뺀 시간). 진척률이 0 이면 "추정 불가" |
| FR-6 | **이력** — 매분 판정 결과 · 위치 · 로그 요약을 자기 저장소(`data/`, git 제외)에 30 일 쌓는다. **서비스 DB 에는 쓰지 않는다** |
| FR-7 | **로그 꼬리 읽기(임시)** — 로그로만 아는 신호(KIS 10분 · 3종 결함 · 수면/깸 · B3 · B4 회차 · 스케줄 중복/실패 · 이벤트 루프 막힘)를 파싱해 FR-6 에 옮긴다. 시각 없는 `console.log` 줄은 바로 앞 줄의 시각을 빌린다. **실행 원장(별도 REQ)이 생기면 그 수집기는 원장으로 바꾸고 파서를 지운다** |
| FR-8 | **읽기 전용 · 비용** — 전용 역할 `collect_monitor_ro`: SELECT 만, `default_transaction_read_only=on`, `statement_timeout 5s`, `idle_in_transaction_session_timeout 10s`, `CONNECTION LIMIT 2`, **`timezone 'UTC'`**(표시만 KST). 봉 표(`price_history` 1.5 GB · `forecast.price_bar` 12 GB)는 `GROUP BY` · `DISTINCT` 로 묻지 않고 종목 목록 LATERAL 로만 묻는다. 무거운 쿼리는 10 분, 가벼운 쿼리는 1 분마다. 수집기를 다시 돌리거나 멈추는 버튼은 없다 |
| FR-9 | **화면** — 아래 L0 → L1 → L2. 1 분마다 다시 읽고 읽은 시각을 보여 준다. `/` 이름 필터 · `p` 문제만 · 행 클릭 상세 |
| FR-10 | **알림** — 상태가 **바뀔 때만** macOS 알림(`osascript`)을 보낸다. 진입은 2 회 연속 위반, 해제는 2 회 연속 정상일 때. 쉼 · 대기는 알리지 않는다. 깬 직후 10 분은 묶어서 한 번만 보낸다 |
| FR-11 | **기동 · 자기 감시** — `ops/salt.sh` 이름 표에 `collect-monitor`(launchd 상시). `status` 맨 아래에 "수집 모니터 http://127.0.0.1:4090 · 중단 n · 멈춤 n · ? n" 한 줄을 두고, 모니터가 죽어 있으면 ✗ |
| FR-12 | **하지 않는 것** — 임의 시간 범위 선택기 · 사용자 정의 패널 · 대시보드 편집 · 로그 전문 검색 · 원격 접근 · 쓰기 동작. 이걸 넘는 요구는 그라파나 도입 REQ 로 넘긴다 |

## 구현 메모 (2026-12-02 — 스펙과 다르게 정한 것)

| 항목 | 스펙 | 구현 | 이유 |
|---|---|---|---|
| 런타임 | Node `http` + `pg` + SQLite 또는 JSONL | Node 22 · `pg` 하나(자기 `package.json`) · **JSONL**(하루 한 파일 `data/ticks-*` · `facts-*`) | Node 22.12 의 `node:sqlite` 는 실험 플래그 뒤 |
| 문턱 값 | 기존 값 | `warnMin` = 기존 ✗ 문턱, `critMin` 없으면 × 2 | 상태 모델(지연 = 1주기 + 여유, 중단 = 2주기 + 여유)과 맞춤. 달력이 나이를 재니 "4일(주말 넘김)" 같은 벽시계 여유는 활동 시간 문턱으로 줄였다(K6 · N4) |
| FR-2 네 곳 | `salt.sh` · `collection-status.sql` · `panel-cells.sql` · `ops_health.py` 를 이 파일로 | 앞 셋은 이 파일로(`salt.sh` 의 신선도 · 로그 줄은 모니터 판정으로 교체, SQL 은 `cli.mjs psql-vars` 변수). **`ops_health.py` 는 옮기지 않았다** — 예측 작업 문턱은 예측 코드가 주인이고 모니터는 `forecast.ops_check` 결과만 읽는다(F1 · F3) | 서비스 영역 코드와 서로 import 0(FR-1). 값을 복사하지 않으니 두 벌이 생기지 않는다 |
| FR-7 로그 | 로그로만 아는 신호 | 실행 원장(`collector_run`)이 먼저 생겨 **B3 · B4 남은 양 · D5 중복 · C8 마켓 목록은 원장**. 로그는 KIS 10분 · 3종 결함 · 수면 · 이벤트 루프 · BFF 워커 오류만 | FR-7 "원장이 생기면 파서를 지운다"를 처음부터 |
| 맥 수면 | `market_holidays` · 맥 수면 구간 | 서버 로그 `💤→☀️` 줄 ∪ **모니터 회차 사이 3분 넘는 빈틈**(모니터도 같이 잤다) | 서버 로그가 없을 때도 수면을 안다 |
| B1 위치 | min(`kr_news_title.published_at`) · 로그 | 원장 `kr-news-backfill` 의 `cursor_after` · 목표는 원장 note | 표를 훑지 않는다 · 로그 의존 0 |
| B6 · B9 끝 | 2024-11-01 또는 상장일 · 1년 | 상장일 = 그 종목 **업비트 최초 일봉**(`market_assets.listed_at` 은 동기화 시각이라 못 씀) | 실측 — 전 종목 `listed_at` 2026-11-16 |
| N6 | 허용 매체 90% | `ops/ai-body-coverage.sql` 과 같은 셈(켜진 매체 · 1시간 안) | `panel-cells.sql` FR-6 과 같은 정의 |
| 역할 | SELECT 만 | + KIS 토큰 원문 열(`external_api_tokens.token`)은 열 권한으로 뺌 | 모니터는 발급 시각만 쓴다 |

수집기마다 관련 REQ(화면 "할 일"에서 뺐다 — 코드에 다른 REQ 번호를 두지 않는다): P11 `OPS-005` · C2 · C3 · K7 `OPS-003` · N6 `SRV-REQ-058` · F1 · F3 `FC-REQ-018` · D2 `OPS-004` · B1 `SRV-REQ-065` · B2 `SRV-REQ-064` · B7 `OPS-002` · 원장 `SRV-REQ-066`.

## 상태 모델

| 상태 | 뜻 | 표식 | 롤업 |
|---|---|---|---|
| `정상` | 나이 ≤ 경고 문턱 | ● 파랑 | 셈 |
| `지연` | 경고 < 나이 ≤ 중단(1 주기 + 여유) · 부분 실패 | ▲ 노랑 | 셈 |
| `중단` | 나이 > 중단(2 주기 + 여유) · 연속 실패 · 시작 뒤 끝나지 않음 | ■ 빨강 | 셈(최악) |
| `쉼` | 달력상 기대가 없음(장 밖 · 주말 · 휴장 · 맥 수면) | ○ 회색 | 제외(따로 n) |
| `?` | 판정 쿼리 실패 · 로그 없음 · 목록 오류 | ? 보라 테두리 | 따로 셈(숨기지 않음) |
| 백필 `진행` | 기준 시간 안에 위치가 전진 | ▶ 파랑 | 셈 |
| 백필 `대기` | 정상 대기 창 안 · 다음 회차 전 | ⏸ 회색 | 제외 |
| 백필 `멈춤` | 위치가 기준 시간 넘게 그대로(회차가 돌아도) · 회차 없음 · 후퇴 | ■ 빨강 | 셈(최악) |
| 백필 `끝` | 목표에 닿음 | ✓ 옅은 초록 | 제외 |

색만으로 구분하지 않는다(표식을 같이 쓴다). 빨강은 `중단` · `멈춤` 에만 쓴다.

공통 원인 억제:
- 프로세스 다운(launchd PID 없음) → 그 프로세스 줄 전부 "원인: 프로세스"
- DB 연결 실패 → 전부 `?` 한 줄
- 맥 수면 → 그동안의 구멍은 쉼
- KIS 한도 ✗ → 국내 KIS 줄 지연에 "원인: 한도"

## 화면 구성

- **L0 판정 띠** — 최악 상태 색 바탕에 "중단 n · 지연 n · ? n · 정상 n (쉼 n) │ 백필 진행 n · 멈춤 n · 끝 n │ 읽은 시각". 그 아래 공통 원인 칩: 프로세스 생존 n/11 · DB 연결(사용/최대) · 마지막 수면/깸 · KIS 초과율 · 실행 트리 뒤처짐
- **L1 수집기 표** — 묶음 순서는 프로세스 → 코인 → 국내 → 뉴스/DART → BFF → 예측 → 코치 파생. 묶음 안은 나쁜 상태 먼저 놓고, 정상만 남은 묶음은 접는다. 열: 상태 · 이름 · 마지막 데이터("3분 전" + KST) · 다음 기대 · **최근 24 회차 칸 띠**(Status history) · 오늘 양/기대 · 담당 프로세스. 그 아래 백필 섹션 열: 상태 · 위치/목표 · 진행 막대 · 7 일 스파크라인 · 마지막 회차 · ETA. 오른쪽 결함 패널: `forecast.ops_check` ✗ · `source_status` 실패(부분/전체 구분) · 3종 결함 · 패널 칸 defect · 본문 덮임
- **L2 상세**(행 클릭 · `#c-<id>`) — 신선도 7 일(재기동 · 수면 주석) · 양과 같은 요일 중앙값 · 구멍 상위 20 · 최근 실패 메시지 · 판정 SQL 원문 · 로그 5 줄 · 할 일(명령 · 관련 REQ) · 목록 파일 항목

## 수집기 목록 (첫 판 — 문턱은 기존 값)

| id | 이름 | 신호 | 문턱 · 달력 |
|---|---|---|---|
| P1~P10 | 프로세스 server · platform · news · bff-rest · bff-ws · bff-worker · forecast-daily/live/intraday/backfill | `launchctl list` PID · 종료 코드 | PID 없음 = 중단(주기형은 종료 코드 ≠ 0) |
| P11 | 실행 트리 `~/.salt-run` | `salt.sh` 실행 트리 줄 | 뒤처짐 · 손댄 소스 = 지연 |
| C1 | 코인 시세 | `market_assets.price_updated_at` | 10분 · crypto24 |
| C2 | 코인 5분봉 상위 50 | `price_history` LATERAL 최신 | 15분 |
| C3 | 코인 5분봉 구멍 | `price_fill_mark` 20분 밀린 수 | 상위 50 에 ≥ 1 = 중단 |
| C4 | 코인 일봉 | `price_history` crypto 1d | 26시간 |
| C5 | 대형 체결 | `whale_transactions.detected_at` | 30분 |
| C6 | 기술 지표 | `technical_indicators` · 지표 묵음 | 10분 |
| C7 | 추적 목록 스냅샷 | `market_universe_snapshot.captured_at` | 26시간 |
| C8 | 마켓 목록 | 로그 `Market sync completed` | 7시간 |
| K1 | 국내 현재가 | `kr_stock_quotes.price_updated_at` | 장중 5분 · krx |
| K2 | 국내 지수 · 분 기록 | `kr_index_quotes` · `kr_index_ticks` | 장중 5분 |
| K3 | VI · 시장 조치 | `kr_vi_event.collected_at` | 장중 10분(행 없음 정상) |
| K4 | 프로그램 매매 | `kr_flow_intraday.collected_at` | 장중 20분 |
| K5 | 업종 지수 | `kr_sector_index_quote.updated_at` | 장중 40분 |
| K6 | 지수 일별 | `kr_sector_index_daily.updated_at` | 4일 |
| K7 | 국내 5분봉 | 마지막 · (종목, 날) 70봉 미만 수 | 장중 15분 · 구멍 > 0 = 지연 |
| K8 | 국내 오늘 일봉 | `price_history` kr 1d | 개장일 16:30 뒤 없음 = 지연 |
| K9 | 투자자 동향 | `kr_stock_investor_flows.collected_at` | 개장일 30시간 |
| K10 | 국내 시황 제목(실시간) | `kr_news_title.collected_at`(게시 1일 안) | 6시간 |
| K11 | 국내 마스터 | `kr_stock_master.synced_at` | 30시간 |
| K12 | KRX 달력 | `market_holidays` | 개장일 30시간 |
| K13 | KIS 한도 | 로그 `KIS 10분` 초과율 | > 1% = 지연 · 연속 실패 = 중단 |
| K14 | KIS 토큰 · 실시간 WS | `external_api_tokens.issued_at` · 로그 | 하루 발급 > 2 = 지연 |
| N1 | 뉴스(영문 · 한글) | `news_articles.created_at` | 3시간 |
| N2 | 매체 RSS 피드 | `news_feed_state.polled_at` | 30분 |
| N3 | AI 본문(매체) | `news_ai_body.fetched_at` | 12시간 |
| N4 | DART 공시 | `news_ai_body`(dart) · `dart_filing` | 3일 · bizday |
| N5 | DART 실적 | `dart_earnings_sync.synced_at` | 1시간 |
| N6 | 본문 덮임 | `panel-cells.sql` | 허용 매체 90% 미만 = 지연 |
| W1 | BFF 시세 워커 | 로그 실패 줄 | 정상 신호가 생길 때까지 `?` 허용 |
| F1 | 예측 작업(작업별) | `forecast.job_run` | `ops_health.py` 값 |
| F2 | 예측 원천(원천별) | `forecast.source_status` | > 26h = 지연 · 성공 NULL 은 `?` |
| F3 | 예측 점검 | `forecast.ops_check` 최신 회차 | ✗ ≥ 1 = 중단 |
| F4 | 예측 봉 | `forecast.price_bar` 대표 종목 | 5m 15분 · 1h 2시간 |
| F5 | 예측 산출 | `move_beta` · `base_rate_stat` · `judgment_tier` · `short_horizon_test` | 3일 |
| D1 | 3종 결함 | 로그 `3종 결함 10분` 합 | > 0 = 중단 |
| D2 | 패널 칸 실측 | `panel_cell_check` | 26시간 · defect > 0 = 지연 |
| D3 | LLM 호출 | `llm_call_logs` 24시간 실패율 | > 5% = 지연 |
| D4 | 원인 스냅샷 | `cause_snapshot.captured_at` | 14시간 |
| D5 | 스케줄 · 루프 | 로그 `스케줄 실패` · `중복 실행` · `이벤트 루프 막힘` | 중복 1시간 10회 이상 = 지연 |
| B1 | 국내 제목 1년 | min(`kr_news_title.published_at`) · 로그 위치 | 오늘 − 365일 · 정체 30분(장 밖) / 2시간(장중) |
| B2 | 국내 제목 구멍 | `kr_news_title_gap` | 0 = 끝 |
| B3 | 국내 전 종목 일봉 5년 | 1d 종목 수 / 상장 보통주(12-02 2,617 / 2,726) · 로그 `남음` | 대기 창 개장일 08:30~16:00 |
| B4 | 국내 5분봉 큰 백필 · 새 종목 | 종목별 최초 5분봉 LATERAL · 로그 | 대기 창 같음 |
| B5 | DART 공시 1년 | `dart_backfill` / 유니버스 | 57/57 = 끝 |
| B6 | 업비트 5분봉 2024-11~ | `forecast.price_bar` 종목별 최초(10분 캐시) | ≤ 2024-11-01 또는 상장일 |
| B7 | 국내 백테스트(한 번) | `kr-backtest-done.sql` | > 0 = 끝 |
| B8 | 판단 과거 검산(7일) | `signal-skill-stale.sql`(UTC 비교로 고친 식) | 7일 |
| B9 | 대형 체결 이력 | `forecast.series_point` binance_vision | 1년 |

`market_sentiments` 는 목록에 넣지 않고 화면 아래 "주인 없는 표"로 한 줄만 둔다(11-16 뒤 쓰는 곳 없음).

## Acceptance Criteria

- [x] `ops/salt.sh up` 뒤 `http://127.0.0.1:4090` 에 위 목록이 모두 나온다(59줄). 표본 10 줄의 값이 같은 시각 손 쿼리 · 로그 값과 같다 — 12-02 15:47 대조 10/10(모니터는 plist 로 올림 · `up` 전체는 미실행)
- [x] 상태 경계 표 테스트 — 정상/지연/중단/쉼/`?` · 백필 진행/대기/멈춤/끝. 장 마감 · 주말 · 휴장일 · 맥 수면이 `쉼`이 되는 경계를 포함한다
- [x] B1 헛돌기 재현 — 회차는 쌓이는데 위치가 그대로인 픽스처 → `멈춤`, 전진하면 `진행`, 후퇴하면 결함
- [x] 공통 원인 억제 — 서버 프로세스가 다운된 픽스처에서 서버 수집기 줄이 "원인: 프로세스"로 묶인다
- [x] 쿼리 하나가 실패해도 다른 줄은 나온다(그 줄만 `?`)
- [x] DB 쓰기 0(읽기 전용 역할로 쓰기 시도 → 실패) · `timezone UTC` 경계(UTC 벽시계 열 · timestamptz 열 각 1건)
- [x] 실제로 보낸 SQL 의 실행 계획에 `price_history` · `forecast.price_bar` 전체 스캔 0
- [x] 서버 재기동 뒤에도 KIS · 3종 결함 · B3 · B4 마지막 회차가 화면에 남는다
- [x] 문턱이 `collectors.*` 한 곳에만 있다(예측 작업 문턱은 예측 주인 — 구현 메모) — `salt.sh` 와 모니터가 같은 파일을 읽는다(grep 숫자 중복 0)
- [x] 알림은 상태가 바뀔 때만 간다(같은 상태 10 분 → 알림 1회)
- [ ] 서비스 영역과 서로 import 0 · `node scripts/check-done.mjs` 통과 · 실화면(장중 · 장 밖 각 1회) — import 0 · check-done 통과 · 장 밖(15:44) 실화면 완료, **장중 실화면 남음**

## 범위 밖 · 별도 REQ

| 항목 | 영역 | 관계 |
|---|---|---|
| **`OPS-007` 로그 회전 결함** | `ops/lib-run.sh` | 닫히면 FR-7 의 재기동 감지 우회가 필요 없다 |
| **서버 실행 원장 `ops.collector_run`**(회차당 1행: 시작 · 하트비트 · 끝 · 상태(running/ok/partial/failed/skipped) · 쓴 행 · 위치 전/후 · 남음 · 오류) | `salt-server/**` — **사용자 결정 필요** | 닫히면 FR-7 파서를 수집기별로 지운다. `forecast.job_run` 과 같은 모양 |
| 예측 `target_weight_live` `LedgerMismatch` | `salt-forecast/**` | 모니터 F3 의 첫 `중단` |
| 예측 `source_status` 부분 실패 기록(binance 성공 NULL) | `salt-forecast/**` | 고치기 전까지 F2 는 `?` |
| `market_sentiments` 주인 확인(폐기 또는 재연결) | `salt-server/**` | 결정 전까지 "주인 없는 표" |
| 문서 · 쿼리 정정 — done-checklist "봉 표(10GB)" → `price_history` 1.5 GB · `forecast.price_bar` 12 GB · `backfill.sh` 3번 게이트 `count(distinct …)` · `signal-skill-stale.sql` `localtimestamp` | 루트 · `salt-forecast/ops` | `OPS-007` 에 묶어도 된다 |
| BFF 시세 워커 정상 신호(10분 요약 info 한 줄) | `bff/**` | 닫히기 전까지 W1 은 실패 줄만 |
| 그라파나 · Loki · Alloy · 원격 접근 · 재실행 버튼 | — | FR-12 |

## Changelog

| 날짜 | 변경 |
|---|---|
| 2026-12-02 | 신규 — 백필 모니터(B1~B9) 초안 |
| 2026-12-02 | 개정 — 사용자 "모든 수집 · 그라파나 디자인처럼 · 딥리서치". 자리 `ops/backfill-monitor/` → `ops/collect-monitor/`, 수집기 목록 약 50 줄 · 기대 시각 신선도 · 공통 원인 억제 · 알림 · 문턱 한 곳 · 도구 결정(그라파나 대신 자체 앱). 근거 보고서 `SALT 수집 모니터링 대시보드 설계.md`. 별도 REQ 로 `OPS-007` 등 분리 |
| 2026-12-02 | to-do → in-progress — 구현(`feat/ops-006-collect-monitor`). `ops/collect-monitor/` 판정 · 목록 59줄 · 신호 SQL · 로그 꼬리 · JSONL 이력 · 알림 · 화면 · `salt.sh` 연결 · 읽기 전용 역할. 시험 21(경계 · 헛돌기 · 억제 · 실 DB 계획 · UTC · 쓰기 거부). 구현 메모 표에 스펙과 다르게 정한 것. 첫 알림 = 예측 F1 · F2 · F3 중단(기존 결함) |
| 2026-12-02 | 검증 보강 — 변이 17/17(첫 판 15 → 경계 시험 2) · 로딩 · 실패 화면(route) · 소비처 · **D5 결함 고침**(작업당 30회 원장으로 1시간을 세 매분 작업이 반만 잡힘 → `ledger_hour.sql`). 시험 24 |
| 2026-12-02 | F2 판정을 원천별로(`fix/ops-006-source-status-rule`) — 조사 결과 `kis_hourly` 는 11-16 시제품의 죽은 줄 · `naver_datalab` 은 수집 꺼짐(FC-REQ-017 결정) · `binance` 는 부분 실패를 전체 실패로 적는 예측 기록 결함(`FC-REQ-030`). 규칙: 실패가 성공보다 나중이면 중단 · 원천별 문턱(`sourceWarnMin`) · 폐기 · 꺼짐은 뺌. 시험 25 |
| 2026-12-02 | C9 코인 시장 심리 줄(서버 `crypto-sentiment-refresh` — `SRV-REQ-069`, 문턱 130분) · "주인 없는 표" 줄 지움(`market_sentiments` 에 정기 계산이 생김). 실측: 16:26~16:30 맥 수면 → 깬 직후 10분은 C9 가 중단 대신 지연(깬 직후 유예가 실제로 동작) |
| 2026-12-02 | B4 원장 작업 묶음에 `kr-minute-bars` 더함 — 큰 백필이 `runGuarded("kr-minute-bars")` 안에서 돌아 남은 양이 그 이름 행에 실린다. 스케줄 이름(`kr-minute-backfill-after-close`) 행은 남은 양이 비어 B4 가 "보고 전 ?" 로 남았다(머지 뒤 실측) |
