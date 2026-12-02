# 수집기 마흔 줄을 한 화면에서 판정하기

**결론부터: 그라파나를 깔지 말고, 레포 안에 작은 로컬 웹 앱(`ops/collect-monitor/`, `127.0.0.1:4090`)을 직접 만든다. OPS-006 은 "백필 모니터"에서 "전체 수집 모니터"로 넓힌다.** 수집 프로세스는 다섯 벌이다(서버 node-cron 약 32개 작업, 뉴스 워커, BFF 시세 워커, 예측 배치 넷, Kotlin 플랫폼). 화면에 올릴 줄은 실시간 약 30줄, 백필 9줄, 결함 점검 몇 줄이다. 이 화면이 실제로 답해야 하는 질문은 하나다. "장이 닫혔거나 맥이 잠든 정상적인 쉼을 빼고 나서도, 멈췄거나 헛도는 수집기가 있는가?" 이 판정은 거래소 달력, 대기 창, 위치 정체, ETA 를 다루는 도메인 로직이다. 그라파나 OSS 에 넣으면 이 로직이 대시보드 JSON 안의 SQL 문자열로 흩어져 테스트할 수 없게 된다. 이 레포는 "기계로 셀 수 있는 것은 기계가 센다"(`DEV-001`)는 원칙으로 운영되니 자체 앱 쪽이 맞다. 다만 2026-12-02 실측을 보면 대시보드보다 먼저 막아야 할 구멍이 있다. **서버 로그가 재기동마다 사라진다.** KIS 한도, 3종 결함, 수면/깸, 국내 전 종목 일봉(B3) 진행은 지금 로그 말고는 어디에도 남지 않는다. 그래서 어떤 도구를 고르든 바닥은 **실행 원장 표**와 **로그 회전 수정**이고, 이 둘은 별도 REQ 로 연다. 실측에서 진행 중인 결함도 넷 나왔다. 예측 `target_weight_live` 의 `LedgerMismatch` 실패, `market_sentiments` 가 11-16 뒤로 멈춘 것, `binance` 원천의 성공 기록 공란이 그것이고, 문서에 적힌 "`price_history` 10GB"는 실제로는 1.5GB 다.

## 지금 상태: 실시간은 신선하고, 백필은 늦고, 로그는 사라진다

2026-12-02 14:39 KST 에 직접 조회한 결과 **실시간 수집은 거의 전부 몇 분 안으로 신선하다.** 코인 시세 `market_assets.price_updated_at` 14:39(활성 301종목), 코인 상위 50 5분봉 14:40, 국내 현재가 · 지수 · VI 14:39, 프로그램 매매 14:34(24시간 1,644행), 뉴스 14:24(24시간 399건), 매체 RSS 14:39(피드 상태 전부 ok), DART 14:19 이다. DART 공시 1년 백필(B5)은 57/57 종목이 끝났고(마지막 11-30), 국내 제목 구멍(B2)은 열린 구멍이 0이다. 국내 5분봉 1년 백필(B4)도 유니버스 54종목의 최초 5분봉이 2025-11-24 ~ 12-02 라서 사실상 끝났다. 근거는 조사 노트 `internal_collector_inventory.md` 6절의 DB 직접 조회다.

묵었거나 주의할 것은 다섯 가지다. 첫째, **국내 제목 1년 백필(B1)은 위치가 2026-10-27 11:27 이고 목표(약 2025-12-02)까지 11개월쯤 남았다.** `SRV-REQ-065` 수정 뒤로 위치는 움직인다(13:57 `2026-10-27 232516` → 14:39 `112714`, 42분에 약 12시간치). 하지만 장중에는 회차당 2쪽이라 느리다. 장 밖 30쪽 속도는 맥이 평일 16~19시에만 켜져 있어서 하루 몇 시간밖에 못 쓴다. 메모리에 남겨 둔 "국내 제목 백필 후속 확인"의 답은 이렇다: 헛돌기는 풀렸고, 끝은 아직 멀다. 둘째, **예측 `target_weight_live` 가 `LedgerMismatch` 로 실패하고 있다.** 마지막 성공은 12-01 08:34 이고 `forecast.ops_check` 에는 ✗ 가 셋이다(`target_weight_live failed` · `ledger:target_weight_live missing`(11-30 비중 없음) · `ledger:judgment_ledger missing`(7일 중 7일 없음, last_ok 11-20)). 셋째, **`market_sentiments.calculated_at` 이 11-16 12:01 에서 멈췄다.** 이 표에 쓰는 정기 작업은 찾지 못했다. 넷째, 코인 5분봉 위치가 20분 넘게 밀린 종목이 3/304 다. 다섯째, `forecast.source_status` 에서 `binance` 는 `last_success_at` 이 NULL 이다. 미상장 심볼(`spot:AKT` 등) 하나가 실패하면 원천 전체가 실패한 것처럼 기록되는 구조라서, 대시보드가 이 값을 그대로 빨갛게 칠하면 오탐이 난다.

가장 큰 구조 결함은 **로그 유실**이다. 서버 winston 은 Console 전송 하나만 쓴다(`salt-server/src/shared/config/logger.ts:29-49`). 파일 쓰기와 회전은 `ops/lib-run.sh:46` 의 `rotatelogs -n 5 … 20M` 파이프가 맡는다. 실측하면 `salt-server.log` 는 11-16 ~ 11-20 16:05, 20MB 에서 멈췄고, 지금 쓰이는 `.log.1` 은 마지막 재기동(12-02 13:54:21)부터 시작한다. **11-20 ~ 12-02 서버 로그는 남아 있지 않다.** 12-02 현재 `.log.1` 에는 `💤→☀️` · `깸 따라잡기 끝` · `5분봉 따라잡기:` · `Panel cells` 줄이 하나도 없다. 그런데 이 로그를 판정 근거로 쓰는 곳이 둘 있다. `ops/salt.sh collection()` 은 최신 파일 하나만 보고, 예측 `backfill.sh` 의 국내 백테스트 게이트는 `전 종목 일봉:` 마지막 줄의 `남음 0` 을 본다. 로그가 사라지면 둘 다 눈이 먼다. 회전이 일어나는 곳이 `salt-server` 코드가 아니라 **`ops/lib-run.sh`** 이라는 점도 중요하다. 그래서 고치는 일은 서버 REQ 가 아니라 OPS REQ 로 열 수 있다. news · bff-rest · bff-ws · bff-worker 도 같은 래퍼를 쓴다. 뉴스 로그는 16일 동안 4MB 가 쌓였으니 약 2.5개월 뒤 20MB 에 닿고 같은 증상이 난다(추정). 재기동 때 기준 파일이 이미 20MB 를 넘었으면 곧바로 `.1` 을 비우고 다시 쓴다는 해석은 관찰과 맞지만, `rotatelogs` 문서로 확인하지는 않았다.

정정할 것도 하나 있다. OPS-006 FR-10 과 done-checklist 1절은 `price_history` 를 "10GB"라고 적었다. 그런데 `pg_class` 실측은 **`public.price_history` 1.5GB(571만 행)이고, 10GB 를 넘는 표는 `forecast.price_bar`(12GB, 약 4,334만 행)** 다. 인덱스가 `(symbol, timeframe, timestamp)` 로 종목부터 시작하니 종목 없이 훑으면 느리다는 결론은 그대로다. 같은 이유로 `backfill.sh` 3번 게이트의 `count(distinct symbol) from price_history …` 는 done-checklist 가 금지하는 모양이다. 앞 조건(로그 `남음 0`)이 먼저 걸러 주니 실제로 도는 일은 드물다. 하나 더 있다. DB 세션 타임존이 `Asia/Seoul` 이라서 `signal-skill-stale.sql` 의 `localtimestamp` 비교는 UTC 벽시계 열과 9시간 어긋난다. 7일 문턱에서는 영향이 작지만, 같은 식을 짧은 문턱에 재사용하면 판정이 틀린다.

## 무엇을 잴 것인가: 신선도 · 진척 · 결함, 그리고 "쉼"

데이터 관측성의 표준 틀은 Monte Carlo 가 정리한 다섯 기둥(freshness · quality · volume · schema · lineage)이다 ([Monte Carlo](https://montecarlo.ai/blog-what-is-data-observability)). 1인 운영 로컬 DB 에서 SQL 로 실제로 셀 수 있고 값어치가 있는 것은 **신선도, 볼륨, 구멍** 셋이다. 스키마는 마이그레이션을 운영자 혼자 통제하니 1차 범위에서 빼도 된다. 신선도는 경고와 오류 두 단으로 두는 것이 도구들의 공통 관례다. dbt 는 `warn_after` 와 `error_after` 를 따로 받고 ([dbt](https://docs.getdbt.com/reference/resource-properties/freshness)), Soda 는 경고 임계를 실패 임계보다 빡빡하게 둔다 ([Soda](https://docs.soda.io/soda-documentation/developer-tools/contract-language-reference.md)). 문턱 기본값은 Prometheus 의 "배치 잡은 **최소 2회분 실행 시간**이 지나도록 성공이 없으면 알린다"를 따른다 ([Prometheus alerting](https://prometheus.io/docs/practices/alerting/)). 경고는 1주기 + 여유, 중단은 2주기 + 여유다.

SALT 에서 결정적인 문제는 **업무 달력**이다. 국내 시세는 장 시간에만, DART 는 영업일에만 나온다. 국내 큰 백필은 개장일 08:30~16:00 에 일부러 KIS 를 부르지 않는다(`kr-stock.worker.ts:37-44`). 맥은 평일 ~09:00–19:00 에만 켜져 있다. dbt, Soda, Monte Carlo 어느 쪽도 거래소 달력을 아는 신선도를 공식 기능으로 갖고 있지 않다. 가장 가까운 것은 healthchecks.io 의 cron 모드다. 벽시계 기준으로 다음 예정 시각이 지나면 Late, grace 까지 지나면 Down 이 되니, 스케줄을 넣어 두면 "안 도는 시간"에는 아예 기대하지 않는다 ([healthchecks.io](https://healthchecks.io/docs/)). 그래서 신선도는 `now − max(ts)` 가 아니라 **"데이터가 있어야 했던 마지막 기대 시각 − max(ts)"** 로 잰다. 기대 시각은 `market_holidays` 와 수집기의 대기 창에서 계산한다. 장이 닫히면 기대 시각이 멈추니 나이가 자라지 않고, 그 상태가 자동으로 "쉼"이 된다. 쉼을 회색으로 따로 두지 않으면 국내 장 마감 시간 내내 빨간 줄이 떠서 경보 피로가 생긴다. 지금 `ops/salt.sh latest()` 는 장중 전용 줄에서 문턱을 빼고 시각만 찍는 식으로 이 문제를 피하고 있다.

두 번째 축은 **진척**이다. 11-20 ~ 12-02 에 국내 제목 백필이 겪은 결함은 성공 회차만 보는 감시가 가장 잘 놓치는 종류다. 회차는 매분 돌았는데 위치는 그대로였다. 스트리밍 쪽에서는 이것을 워터마크 정체라고 부른다. Google 은 워터마크를 "수 분 단위로" 막는 작업 항목을 straggler 로 정의한다 ([Google Cloud Dataflow](https://docs.cloud.google.com/dataflow/docs/guides/troubleshoot-streaming-stragglers)). 계속 활동해야 하는 뷰에서 "0행 + 움직이지 않는 타임스탬프"가 나오면 강한 경보 신호로 다룬다 ([OneUptime, Feast](https://oneuptime.com/blog/post/2026-08-15-feast-materialization-failure-detection/view)). 그래서 백필은 **하트비트(회차가 돌았나)와 워터마크(위치가 전진했나)를 따로** 잰다. 하트비트는 있는데 워터마크가 평평하면 그것이 "헛돌기"다. ETA 는 남은 양을 대기 창을 뺀 최근 진척률로 나눈다. 진척률이 0이면 ETA 는 "추정 불가"로 둔다. 위치가 거꾸로 가는 것도 별도 결함으로 센다. `SRV-REQ-065` 에서 "위치는 뒤로만"을 불변식으로 잡은 것과 같은 결이다.

세 번째 축은 **데드맨 스위치**다. 로그는 일어난 일만 남기니 "아예 안 돌았다"를 말하지 못한다. Prometheus 는 배치 잡의 핵심 지표로 "마지막 성공 시각"을 꼽고, 성공 여부와 상관없이 "마지막 완료 시각"도 내보내라고 한다 ([Prometheus instrumentation](https://prometheus.io/docs/practices/instrumentation/)). healthchecks.io 는 시작 신호 뒤 grace 안에 성공이 오지 않으면 Down 으로 친다. 그러면 "시작했는데 끝나지 않은" 실행이 잡힌다 ([healthchecks.io run time](https://healthchecks.io/docs/measuring_script_run_time/)). 예측 쪽에는 이미 이 모양의 표가 있다. `forecast.job_run`(job · started_at · finished_at · ok · rows · error), `source_status`, `ops_check` 다. **서버 쪽에 같은 표가 없다는 것이 지금 감시의 가장 큰 비대칭이다.** 서버 `/health` 는 DB 도 수집도 보지 않고 고정 `{"status":"ok"}` 만 돌려준다(`healthRouter.ts:9-15`). 프로세스가 떠 있는데 아무것도 모으지 않는 상황은 이 헬스로는 잡을 수 없다.

## 그라파나가 아니라 자체 앱인 이유: 판정이 테스트되는 곳에 있어야 한다

그라파나 OSS 로컬 도입은 생각보다 가볍다. Homebrew bottle 13.3.2(AGPL-3.0-only)로 설치하고 ([Grafana releases](https://github.com/grafana/grafana/releases), [macOS 설치](https://grafana.com/docs/grafana/latest/setup-grafana/installation/mac/)), 최소 권장 자원은 메모리 512MB · CPU 1코어다 ([요구 사항](https://grafana.com/docs/grafana/v13.3/setup-grafana/installation/)). `http_addr=127.0.0.1` 과 익명 Viewer 를 켜면 1인 로컬 구성이 된다 ([익명 인증](https://grafana.com/docs/grafana/latest/setup-grafana/configure-access/configure-authentication/anonymous-auth/)). 수정하지 않고 로컬에서만 쓰면 AGPL 의무도 걸리지 않는다 ([community](https://community.grafana.com/t/modified-grafana-oss-code-changes-rebranding-shipped-to-customers-vs-hosted-by-us/163830)). 패널도 이 용도에 맞는 것이 기본으로 다 있다. State timeline, 연속 값을 병합하지 않아 회차 구멍이 칸으로 보이는 Status history, sparkline 을 붙이는 Stat, colored background 와 gauge 셀이 있는 Table 이다 ([Status history](https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/status-history/), [Table](https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/table/)). 초기 구축 비용은 두 길 모두 1인 기준 2~4일 안팎으로 추정되고 차이가 작다. 근거 있는 수치가 아니라 노트의 추정이다.

차이는 유지보수에서 난다. 걸림돌은 넷이다. 첫째, **판정 로직이 들어갈 자리가 없다.** "회차는 도는데 위치가 그대로면 멈춤", "대기 창을 뺀 ETA", "KRX 휴장일" 은 그라파나 패널 기능이 아니다. 대시보드 JSON 안의 긴 윈도 함수 SQL 로 써야 하고, 그렇게 쓰면 경계 표 테스트를 붙일 수 없다. 장 시간은 mute timing 에, 휴장일은 SQL 표에 따로 적어야 하니 같은 규칙이 두 곳으로 갈라진다. 이 레포가 done-checklist 1절에서 되풀이해 막아 온 사고가 바로 이 모양("원본과 생성물이 갈라짐")이다. 둘째, **OSS 에는 쿼리 캐싱이 없다**(Enterprise · Cloud 전용) ([Query caching](https://grafana.com/docs/grafana/latest/enterprise/query-caching/)). 데이터소스 기본 `maxOpenConns` 는 100 이다 ([Postgres 데이터소스](https://grafana.com/docs/grafana/latest/datasources/postgres/configure/)). 이 DB 는 `max_connections` 100 중 67개가 이미 쓰이고 있고, 장중 연결 풀 고갈로 504 를 낸 이력이 두 번 있다. 패널 수 × 새로 고침 × 알림 규칙만큼 쿼리가 계속 나가니, 무거운 값은 결국 DB 쪽 요약 표로 미리 만들어야 한다. 셋째, **타임존 함정이 있다.** `$__timeFilter` 는 `'…Z'` 리터럴을 넣는다 ([Query editor](https://grafana.com/docs/grafana/latest/datasources/postgres/query-editor/)). 그런데 수집 표 대부분은 `timestamp without time zone` 에 UTC 벽시계를 담고 세션 타임존은 `Asia/Seoul` 이라서, 역할에 `timezone='UTC'` 를 걸지 않으면 9시간 어긋난다(Postgres 변환 규칙에서 나온 추론이고 실측으로 확인하지 않았다). 넷째, "조용한 수집기"를 No Data 상태에 맡기면 `DatasourceNoData` 라는 별도 알림이 생기고, 원래 규칙의 silence 가 걸리지 않을 수 있다 ([No Data and Error](https://grafana.com/docs/grafana/latest/alerting/fundamentals/alert-rule-evaluation/nodata-and-error-states/)).

자체 앱은 이 네 가지를 코드로 가진다. 판정은 TS 함수와 경계 표 테스트로 두고, 같은 함수를 `ops/salt.sh status` 한 줄에서도 다시 쓴다. 무거운 쿼리는 10분 캐시하고, 이력은 서비스 DB 가 아니라 자기 SQLite 에 쌓는다. 한국어 UI 를 쓸 수 있고 AGPL 은 고려하지 않아도 된다. 대신 잃는 것도 있다. 임의 시간 범위 확대, 즉석 탐색, 다채널 알림 라우팅이다. 알림은 macOS `osascript` 알림 한 줄로 충분히 메울 수 있다. 더 큰 위험은 **범위 팽창**이다. 차트, 시간 범위, 패널 편집을 계속 붙이다 보면 작은 그라파나를 다시 만들게 된다. 그래서 FR 에 "하지 않는 것"을 명시한다. 중간 대안은 모두 맞지 않는다. Metabase 는 JVM 2~4GB 를 상주시키는 BI 도구다 ([Metabase](https://www.metabase.com/docs/latest/troubleshooting-guide/running)). Uptime Kuma 와 Healthchecks 는 "핑이 왔나"만 보니 진행률과 ETA 를 그리지 못한다 ([selfhosting 비교](https://selfhosting-sh.pages.dev/compare/uptime-kuma-vs-healthchecks/)). 로그 쪽에서도 Loki 3.7 + Alloy 1.22 를 두는 것보다 실행 원장 표가 낫다. Loki 를 쓰면 데몬이 둘 늘고, 기본 포트 3100 은 이미 웹이 쓰고 있고, 결국 로그 줄 패턴 파싱이라서 형식이 바뀌면 조용히 깨진다. 실행 원장은 자체 앱과 그라파나 **어느 쪽을 고르든 이득**이다. 나중에 범용 탐색이 필요해지면 같은 읽기 전용 역할과 원장 위에 그라파나를 얹으면 되니, 오늘의 선택을 되돌리는 비용도 낮다.

## 화면은 판정 한 줄에서 시작해 수집기 상세로 내려간다

UX 원칙은 공식 지침에서 바로 가져온다. 그라파나는 대시보드가 질문 하나에 답하고, 일반에서 구체로 흐르는 **계층형 드릴다운**이고, **서비스당 한 행을 데이터 흐름 순서로** 놓을 것을 권한다 ([Grafana best practices](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/)). 핵심은 왼쪽 위에 크게 두고, **빨강과 초록만으로 구분하지 않는다** ([Grafana blog 2024](https://grafana.com/blog/2024/07/03/getting-started-with-grafana-best-practices-to-design-your-first-dashboard/)). 새로 고침은 데이터가 바뀌는 속도보다 빠르지 않게 한다. 잡 UI 들의 첫 화면에는 공통 구성이 있다. Airflow DAG 목록은 행마다 다음 실행 시각, 최신 상태, **최근 실행 막대**를 두고 상태 필터를 단다 ([Airflow UI](https://airflow.apache.org/docs/apache-airflow/stable/ui.html)). Dagster 는 구성요소(최근 실행 · 신선도 · 검사) 가운데 **가장 나쁜 상태를 전체 상태**로 올리고 `status:DEGRADED` 로 거른다 ([Dagster asset health](https://dagster.io/docs/guides/observe/asset-health-status)).

이것을 SALT 에 옮기면 화면은 세 층이다. **L0 판정 띠**가 맨 위에 한 줄로 온다. "중단 n · 지연 n · 측정 실패 n · 정상 n (쉼 n) / 백필 진행 n · 멈춤 n · 끝 n", 가장 나쁜 상태의 색, 마지막으로 읽은 시각이 들어간다. 그 옆 작은 띠에는 공통 원인을 둔다. 프로세스 생존(launchd PID), DB 연결, 맥 수면/깸, KIS 한도 상태, 실행 트리(`~/.salt-run`) 뒤처짐이다. Alertmanager 의 inhibition 처럼 ([Alertmanager](https://prometheus.io/docs/alerting/latest/alertmanager/)) 공통 원인이 떠 있으면 그 아래 수집기 줄은 "원인: 서버 다운"으로 묶고 개별로 빨갛게 칠하지 않는다. **L1 수집기 표**는 원천별 묶음(코인 · 국내 · 뉴스/DART · BFF · 예측 · 코치 파생)으로 나누고 데이터 흐름 순서로 놓는다. 각 행은 이름, 상태 배지(아이콘 + 글자), 마지막 성공 "3분 전", 다음 기대 시각, 최근 24칸 회차 띠(Status history 축소판), 오늘 수집량/기대량 막대, 담당 프로세스로 채운다. 기본 정렬은 나쁜 상태 먼저이고, 정상 묶음은 접는다. 백필 9줄은 같은 표 아래 별도 섹션에 두고 목표 대비 위치, 진행 막대, 7일 추이 스파크라인, 마지막 회차 결과, ETA 를 보여 준다. **L2 수집기 상세**는 행을 누르면 열린다. 신선도 이력, 볼륨과 기준선(같은 요일 중앙값), 구멍 목록(종목 × 날), 실패 메시지, 이 줄을 판정한 SQL 원문, 마지막 로그 줄, 그리고 "할 일" 한 줄(예: `ops/salt.sh logs server`, 관련 REQ)이 들어간다. 경보 행마다 할 일을 붙이라는 SRE 원칙을 따른 것이다 ([SRE Workbook](https://sre.google/workbook/data-processing/)). 그 옆 **결함 패널**에는 이미 있는 점검을 그대로 모은다. `ops_check` ✗, `source_status` 실패, 3종 결함, 패널 칸 defect, 본문 덮임 90% 미만이다.

색은 정상=중립/파랑, 지연=노랑, 중단·멈춤=빨강, 쉼·대기=회색으로 정하고 측정 실패 `?` 는 보라 테두리로 따로 센다. 0건과 "데이터 없음"은 서로 다르게 표시한다. 그라파나 Stat 은 빈 값을 기본으로 "-" 로 그리니 둘이 섞이기 쉽다 ([Stat](https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/stat/)). 상태가 오르내리는 깜빡임은 Prometheus 의 `for` 와 `keep_firing_for` 처럼 다룬다. 진입은 2회 연속 위반, 해제는 2회 연속 정상이다 ([alerting rules](https://prometheus.io/docs/prometheus/3.5/configuration/alerting_rules/)). macOS 알림은 상태가 **바뀔 때만** 보낸다.

## Conclusion

이번 조사로 질문 자체가 바뀌었다. "어떤 대시보드 도구를 쓸까"보다 "판정 근거가 재기동 한 번에 사라지지 않게 하려면 어떻게 할까"가 먼저다. 지금 SALT 에서 가장 중요한 신호들(KIS 한도, 3종 결함, 수면/깸, B3 진행)은 `rotatelogs` 파이프 하나에 매달려 있고, 그 파이프는 11-20 부터 사실상 기억을 잃은 상태다. 그래서 순서는 이렇다. 로그 회전 수정(OPS 영역이라 서버 변경 없이 가능)과 서버 실행 원장(서버 변경, 사용자 결정 필요)을 별도 REQ 로 열고, 모니터는 그동안 로그 꼬리를 읽어 자기 SQLite 에 옮겨 두는 우회로 시작한다. 모니터의 핵심은 차트가 아니라 **"쉼을 뺀 뒤에도 멈춘 것"을 가려내는 판정 함수**다. 이 함수를 테스트로 고정하면, 사용자가 Claude 에게 묻던 "백필 돌고 있어?"라는 질문을 화면 한 줄이 대신 답한다.

반대 입장도 짚어 둔다. 그라파나를 고를 이유가 생기는 때는 "임의 기간을 확대해 원인을 탐색하는 일"이 잦아지거나 알림 채널이 여럿 필요해질 때다. 그때도 오늘 만드는 읽기 전용 역할(`timezone UTC` · 연결 2~4 · `statement_timeout 5s`)과 실행 원장을 그대로 쓸 수 있다. 확인하지 못한 것도 남아 있다. `rotatelogs -n` 의 시작 동작, 그라파나 13 의 유휴 메모리, BFF 시세 워커의 정상 회차 신호(지금은 debug 로그라 "돌고 있다"는 흔적이 없다), `kr-realtime` WS 의 연결 상태 지표다. 이것들은 구현 첫 주에 실측으로 닫는다.

---

## 부록 A. OPS-006 개정안 — "전체 수집 모니터"

### 머리

- **id** OPS-006 (유지) · **title** "수집 모니터 — 서비스 밖 로컬 웹 앱 하나로 모든 수집기(실시간 · 백필)가 '들어오나 · 움직이나 · 쉬는 건가 · 언제 끝나나'를 묻지 않고 본다"
- **자리** `ops/backfill-monitor/` → **`ops/collect-monitor/`** · 포트 4090 · `127.0.0.1` · 인증 없음 · launchd `com.salt.collect-monitor`
- **labels** `[ops, local, collection, backfill, F016, F017]`
- **source** 원문 유지 + "그라파나 같은 UX 로 전체 수집기를"(2026-12-02) · 근거 보고서 `requirements/reports/research/reports/SALT 수집 모니터링 대시보드 설계.md`

### 도구 결정 (Notes 로 옮겨 적음)

자체 앱으로 만든다. Node 내장 `http` + `pg`(풀 2) + `better-sqlite3`(또는 JSONL) + 정적 HTML 한 장 + 인라인 SVG 를 쓰고, `@repo/ui` 와 차트 라이브러리는 쓰지 않는다. 그라파나 OSS 는 쓰지 않는다. 판정(대기 창 · 휴장일 · 헛돌기 · ETA)이 대시보드 JSON 의 SQL 문자열로 흩어져 테스트할 수 없고, OSS 에는 쿼리 캐시가 없으며, 타임존과 연결 수 기본값이 이 DB 에 위험하다. 나중에 필요해지면 FR-8 의 읽기 전용 역할과 실행 원장 위에 그라파나를 얹을 수 있다(되돌리기 비용 낮음).

### FR

| FR | 내용 |
|---|---|
| FR-1 | **자리 · 경계** — `ops/collect-monitor/`. `salt-microFe` · `bff` · `salt-server` · `salt-forecast` 코드를 import 하지 않고, 그쪽도 이 앱을 import 하지 않는다. 서비스 빌드 · 배포 · pnpm 워크스페이스 밖에 둔다 |
| FR-2 | **수집기 목록 파일 한 곳** `collectors.yaml`(또는 `.ts`) — 줄마다 id · 묶음(process/coin/kr/news/bff/forecast/derived/backfill) · 이름 · 담당 프로세스(`salt.sh` 이름) · 종류(realtime/daily/backfill/check) · 신호 쿼리(SQL 파일) 또는 로그 패턴 · 기대 주기(cron 또는 간격) · 경고/중단 문턱 · 달력(`crypto24` / `krx` / `bizday` / `none`) · 대기 창 · 할 일 한 줄. **문턱은 복사하지 않는다** — `ops/salt.sh latest()` · `collection-status.sql` · `panel-cells.sql` · `ops_health.py` 의 값을 이 파일로 모으고, `salt.sh` 가 이 파일을 읽게 바꾼다(문턱이 한 곳에만 있게 — 갈라짐 방지). 새 수집 워커는 `salt.sh` 이름 표와 이 파일에 같이 넣는다(`OPS-002`) |
| FR-3 | **기대 시각 기반 신선도** — 나이 = (지금 이전 마지막 기대 시각) − (마지막 데이터 시각). 기대 시각은 달력(`market_holidays` · 장 시간 · 영업일) · 대기 창 · 맥 수면 구간(로그 `💤→☀️` 또는 모니터 자신의 빈 기록)에서 계산한다. 장이 닫혔으면 나이가 자라지 않는다 |
| FR-4 | **상태 판정**(서버 판정 · 화면은 표시만) — 아래 "상태 모델". 롤업은 가장 나쁜 상태 · `?` 는 따로 센다 · 공통 원인이 있으면 그 아래 줄을 억제한다 |
| FR-5 | **백필 진척** — 하트비트(회차)와 워터마크(위치)를 따로 잰다. 회차는 있는데 위치가 기준 시간 넘게 그대로면 `멈춤`(헛돌기), 위치가 거꾸로 가면 `결함`. ETA = 남은 양 ÷ 최근 24시간 진척률(대기 창 · 수면을 뺀 시간 기준) · 진척률이 0이면 "추정 불가" |
| FR-6 | **이력** — 모니터가 매분 판정한 결과 · 위치 · 로그 요약을 자기 저장소(`ops/collect-monitor/data/`, git 제외)에 쌓는다. 보존 30일. **서비스 DB 에는 쓰지 않는다** |
| FR-7 | **로그가 사라져도 남게** — 로그로만 아는 신호(KIS 10분 · 3종 결함 · 수면/깸 · B3 · B4 회차 · 스케줄 중복/실패 · 이벤트 루프 막힘)를 꼬리 읽기로 파싱해 FR-6 에 옮긴다. 파일이 줄어들면(truncate) 재기동으로 본다. 시각 없는 `console.log` 줄(코치 작업)은 바로 앞 winston 줄의 시각을 빌린다. 예측 JSON 로그는 셸이 붙인 `[UTC ISO]` 줄의 시각을 쓴다. **실행 원장(별도 REQ)이 생기면 그 수집기는 원장으로 바꾸고 파서를 지운다** |
| FR-8 | **읽기 전용 · 비용** — 전용 역할 `collect_monitor_ro`: SELECT 만, `default_transaction_read_only=on`, `statement_timeout 5s`, `idle_in_transaction_session_timeout 10s`, `CONNECTION LIMIT 2`, **`timezone 'UTC'`**. 표시는 KST 로 바꾼다. 봉 표(`price_history` 1.5GB · `forecast.price_bar` 12GB)는 `GROUP BY` · `DISTINCT` 로 묻지 않고 종목 목록 LATERAL 로만 묻는다. 무거운 쿼리는 10분마다 돌리고 결과를 다시 쓴다. 가벼운 쿼리는 1분. 버튼으로 수집기를 다시 돌리거나 멈추는 기능은 없다 |
| FR-9 | **화면** — 아래 "화면 구성" L0 → L1 → L2. 1분마다 다시 읽고, 마지막으로 읽은 시각을 보여 준다. 키보드 `/` 로 이름 필터, `p` 로 "문제만" |
| FR-10 | **알림** — 상태가 **바뀔 때만**(정상 → 지연/중단/멈춤, 그리고 회복) macOS 알림(`osascript`). 진입은 2회 연속 위반, 해제는 2회 연속 정상. 쉼 · 대기는 알리지 않는다. 깬 직후 10분은 묶어서 한 번만 보낸다 |
| FR-11 | **기동 · 자기 감시** — `ops/salt.sh` 이름 표에 `collect-monitor`(launchd 상시). `ops/salt.sh status` 맨 아래에 "수집 모니터 http://127.0.0.1:4090 · 중단 n · 멈춤 n · ? n" 한 줄, 모니터가 죽어 있으면 ✗ |
| FR-12 | **하지 않는 것** — 임의 시간 범위 선택기 · 사용자 정의 패널 · 대시보드 편집 · 로그 전문 검색 · 원격 접근 · 쓰기 동작. 이 목록을 넘는 요구가 나오면 그라파나 도입 REQ 로 넘긴다 |

### 상태 모델

| 상태 | 뜻 | 색 · 표식 | 롤업 |
|---|---|---|---|
| `정상` | 기대 시각 기준 나이 ≤ 경고 문턱 | 중립/파랑 · ● | 셈 |
| `지연` | 경고 < 나이 ≤ 중단(대략 1주기 + 여유) · 부분 실패 | 노랑 · ▲ | 셈 |
| `중단` | 나이 > 중단(대략 2주기 + 여유) · 연속 실패 · 시작 뒤 끝나지 않음 | 빨강 · ■ | 셈(최악) |
| `쉼` | 달력상 기대가 없는 시간(장 밖 · 주말 · 휴장 · 맥 수면) | 회색 · ○ | 제외(따로 n) |
| `?` | 판정 쿼리 실패 · 로그 없음(재기동 직후) · 목록 항목 오류 | 보라 테두리 · ? | 따로 셈(숨기지 않음) |
| 백필 `진행` | 기준 시간 안에 위치가 전진 | 파랑 · ▶ | 셈 |
| 백필 `대기` | 정상 대기 창 안이거나 다음 회차 전 | 회색 · ⏸ | 제외 |
| 백필 `멈춤` | 위치가 기준 시간 넘게 그대로(회차가 돌아도) · 회차 기록 없음 · 위치 후퇴 | 빨강 · ■ | 셈(최악) |
| 백필 `끝` | 목표에 닿음 | 옅은 초록 · ✓ | 제외 |

공통 원인(억제): 프로세스 다운(launchd PID 없음) → 그 프로세스 줄 전부 "원인: 프로세스". DB 연결 실패 → 전부 `?` 한 줄. 맥 수면 구간 → 그동안의 회차 구멍은 쉼. KIS 한도 ✗ → 국내 KIS 줄의 지연에 "원인: 한도"를 붙인다.

### 화면 구성 (첫 화면 → 드릴다운)

L0 판정 띠(맨 위 한 줄)에는 최악 상태 색 바탕에 "중단 n · 지연 n · ? n · 정상 n (쉼 n) │ 백필 진행 n · 멈춤 n · 끝 n │ 읽은 시각 14:40:05"를 둔다. 그 아래 공통 원인 칩: 프로세스 10개 생존 · DB 연결(사용/최대) · 수면/깸 마지막 · KIS 초과율 · 실행 트리 뒤처짐.

L1 수집기 표는 묶음 순서 프로세스 → 코인 → 국내 → 뉴스/DART → BFF → 예측 → 코치 파생으로 놓고, 각 묶음 안은 나쁜 상태 먼저 정렬하며 정상만 남은 묶음은 접는다. 열은 상태 · 이름 · 마지막 데이터("3분 전" + KST 시각) · 다음 기대 · 최근 24회차 띠 · 오늘 양/기대 · 담당 프로세스다. 그 아래 백필 섹션(B1~B9)의 열은 상태 · 이름 · 위치/목표 · 진행 막대 · 7일 추이 스파크라인 · 마지막 회차(새 n · 남음 n) · ETA 다. 오른쪽 결함 패널에는 `forecast.ops_check` ✗ · `source_status` 실패(부분 실패와 전체 실패를 구분) · 3종 결함 합 · 패널 칸 defect · 본문 덮임 % 를 둔다.

L2 상세(행 클릭, 같은 페이지 펼침 또는 `/c/<id>`)에는 신선도 이력(7일) · 양과 같은 요일 중앙값 · 구멍 목록(종목 × 날, 상위 20) · 최근 실패 메시지 · 판정 SQL 원문과 파라미터 · 마지막 로그 5줄 · 할 일 한 줄(명령 · 관련 REQ) · 목록 파일 항목 원문이 들어간다.

### 수집기 목록 행 (첫 판 — 문턱은 기존 값)

| id | 이름 | 신호(표.열 또는 로그) | 문턱 · 달력 |
|---|---|---|---|
| P1~P10 | 프로세스 server · platform · news · bff-rest · bff-ws · bff-worker · forecast-daily/live/intraday/backfill | `launchctl list` PID · 종료 코드 · 헬스 셋 | PID 없음 = 중단(주기형은 종료 코드 ≠ 0) |
| P11 | 실행 트리 `~/.salt-run` | `salt.sh run_tree()` | origin/main 뒤처짐 · 손댄 소스 = 지연 |
| C1 | 코인 시세 | `market_assets.price_updated_at`(crypto) | 10분 · crypto24 |
| C2 | 코인 5분봉 상위 50 | `price_history` LATERAL max(timestamp) | 15분 · crypto24 |
| C3 | 코인 5분봉 따라잡기 · 구멍 | `price_fill_mark.filled_through` 20분 밀린 수(상위 50 / 전체) | 상위 50에 1개 이상 = 중단 · 전체는 정보 |
| C4 | 코인 일봉 | `price_history` crypto 1d 최신 | 26시간 |
| C5 | 대형 체결 | `whale_transactions.detected_at` | 30분 · crypto24 |
| C6 | 기술 지표 | `technical_indicators` KRW-BTC m5 · `collection-status` 지표 묵음 | 10분 · 묵음 n |
| C7 | 추적 목록 스냅샷 | `market_universe_snapshot.captured_at` | 26시간 |
| C8 | 마켓 목록 | 로그 `🔁 Market sync completed` | 7시간 |
| K1 | 국내 현재가 | `kr_stock_quotes.price_updated_at` | 장중 5분 · krx |
| K2 | 국내 지수 · 분 기록 | `kr_index_quotes.updated_at` · `kr_index_ticks.at` | 장중 5분 · krx |
| K3 | VI · 시장 조치 | `kr_vi_event.collected_at` | 장중 10분 · krx(행 없음 정상) |
| K4 | 프로그램 매매 | `kr_flow_intraday.collected_at` | 장중 20분 · krx |
| K5 | 업종 지수 | `kr_sector_index_quote.updated_at` | 장중 40분 · krx |
| K6 | 지수 일별 | `kr_sector_index_daily.updated_at` | 4일 |
| K7 | 국내 5분봉(실시간 · 슬롯 밖) | `collection-status` 국내 5분봉 마지막 · (종목, 날) 70봉 미만 수 | 장중 15분 · 구멍 > 0 = 지연 |
| K8 | 국내 오늘 일봉 | `price_history` kr 1d 최신 trade_date | 개장일 16:30 뒤 오늘 봉 없음 = 지연 |
| K9 | 투자자 동향 | `kr_stock_investor_flows.collected_at` | 개장일 기준 30시간 |
| K10 | 국내 시황 제목(실시간) | `kr_news_title.collected_at`(게시 1일 안) | 6시간 · 07~20시 |
| K11 | 국내 마스터 · 로고 | `kr_stock_master.synced_at` | 30시간 |
| K12 | KRX 달력 | `market_holidays` 최신 · 로그 `🗓️ KRX 달력` | 개장일 30시간 |
| K13 | KIS 한도 | 로그 `📊 KIS 10분` 최근 6줄 초과율 | > 1% = 지연 · 연속 실패 > 0 = 중단 |
| K14 | KIS 토큰 · 실시간 WS | `external_api_tokens.issued_at` · 로그 `📡 KIS 실시간 종료` | 하루 발급 > 2회 = 지연 |
| N1 | 뉴스(영문 · 한글) | `news_articles.created_at` | 3시간 |
| N2 | 매체 RSS 피드 | `news_feed_state.polled_at` · status ≠ ok 수 | 30분 |
| N3 | AI 본문(매체) | `news_ai_body.fetched_at`(via ≠ dart, ok) | 12시간 |
| N4 | DART 공시 | `news_ai_body.fetched_at`(via = dart) · `dart_filing.first_seen_at` | 3일 · bizday |
| N5 | DART 실적 | `dart_earnings_sync.synced_at` | 1시간 |
| N6 | 본문 덮임 | `panel-cells.sql` 본문 덮임 | 허용 매체 90% 미만 = 지연 |
| W1 | BFF 시세 워커 | 로그 실패 줄 · `Added N new symbols` (정상 신호 없음) | 실패 줄 10분 n회 = 지연 · 정상 신호가 생길 때까지 `?` 허용 |
| F1 | 예측 작업(작업별) | `forecast.job_run` 마지막 성공 · 실패 · 실행 중 | `ops_health.py`(news 3h · 일일 12개 26h · 주간 8일) |
| F2 | 예측 원천(원천별) | `forecast.source_status` | 마지막 성공 > 26h = 지연 · 성공 NULL 은 `?`(binance 오탐 방지) |
| F3 | 예측 점검 | `forecast.ops_check` 최신 회차 | ✗ 1개 이상 = 중단 |
| F4 | 예측 봉 | `forecast.price_bar` upbit 5m · 1h, kis 5m(BTC · 005930 대표) | 5m 15분 · 1h 2시간 |
| F5 | 예측 산출 | `move_beta` · `base_rate_stat` · `judgment_tier` · `short_horizon_test` as_of | 3일 |
| D1 | 3종 결함 | 로그 `🧩 3종 결함 10분` 합 | 합 > 0 = 중단 |
| D2 | 패널 칸 실측 | `panel_cell_check` 마지막 회차 · defect | 26시간 · defect > 0 = 지연 |
| D3 | LLM 호출 | `llm_call_logs` 24시간 실패율 | > 5% = 지연 |
| D4 | 원인 스냅샷 | `cause_snapshot.captured_at` | 14시간 |
| D5 | 스케줄 · 루프 | 로그 `스케줄 실패` · `스케줄 중복 실행을 건너뛴다` · `이벤트 루프 막힘` | 실패 > 0 = 지연 · 중복 1시간 10회 이상 = 지연(12-02 `kr-quote-poll` 46분 12회) |
| B1 | 국내 제목 1년 | min(`kr_news_title.published_at`) · 로그 위치 | 목표 오늘 − 365일 · 정체 30분(장 밖) / 2시간(장중) |
| B2 | 국내 제목 구멍 | `kr_news_title_gap` 수 | 0 = 끝 |
| B3 | 국내 전 종목 일봉 5년 | 1d 보유 종목 수 / 상장 보통주(12-02: 2,617 / 2,726) · 로그 `남음` | 대기 창: 개장일 08:30~16:00 |
| B4 | 국내 5분봉 큰 백필 · 따라잡기 · 새 종목 | 유니버스 종목별 최초 5분봉 LATERAL · 로그 `🧱` · `🆕` | 대기 창 같음 |
| B5 | DART 공시 1년 | `dart_backfill` 행 / 유니버스 | 57/57 = 끝 |
| B6 | 업비트 5분봉 2024-11~ | `forecast.price_bar` upbit 5m 종목별 최초(10분 캐시) | ≤ 2024-11-01 또는 상장일 |
| B7 | 국내 백테스트(한 번) | `kr-backtest-done.sql` | > 0 = 끝 |
| B8 | 판단 과거 검산(7일) | `signal-skill-stale.sql`(**UTC 비교로 고친 식**) | 7일 |
| B9 | 대형 체결 이력 | `forecast.series_point` binance_vision 일자 범위(10분 캐시) | 1년 |
| — | `market_sentiments` | 11-16 12:01 뒤로 쓰는 곳 없음 | **목록에 넣지 않는다** — 화면 아래 "주인 없는 표"로 한 줄 |

### Acceptance Criteria (개정)

- [ ] `ops/salt.sh up` 뒤 `http://127.0.0.1:4090` 에 위 목록이 모두 나온다. 표본 10줄의 값이 같은 시각에 손으로 친 쿼리 · 로그 값과 같다
- [ ] **상태 경계 표 테스트** — 정상/지연/중단/쉼/`?`, 그리고 백필 진행/대기/멈춤/끝. 장 마감 · 주말 · 휴장일(`market_holidays`) · 맥 수면 구간이 `쉼`이 되는 경계를 포함한다
- [ ] **B1 헛돌기 재현** — 회차는 쌓이는데 위치가 그대로인 픽스처 → `멈춤`, 위치가 전진하면 `진행`, 후퇴하면 결함
- [ ] 공통 원인 억제 — 서버 프로세스가 다운된 픽스처에서 서버 수집기 줄이 개별 `중단`이 아니라 "원인: 프로세스"로 묶인다
- [ ] 쿼리 하나가 실패해도 다른 줄은 나온다(그 줄만 `?`)
- [ ] DB 쓰기 0 — 읽기 전용 역할로 쓰기를 시도하면 실패하는 테스트 · `timezone UTC` 경계 한 건(UTC 벽시계 열 · timestamptz 열 각각)
- [ ] 모니터가 실제로 보낸 SQL 의 실행 계획에 `price_history` · `forecast.price_bar` 전체 스캔이 0
- [ ] 서버를 재기동해 `.log.1` 이 비워진 뒤에도 KIS · 3종 결함 · B3 · B4 마지막 회차가 화면에 남는다
- [ ] 문턱이 `collectors.*` 한 곳에만 있다 — `salt.sh` 와 모니터가 같은 파일을 읽는다(grep 으로 숫자 중복 0)
- [ ] 알림은 상태가 바뀔 때만 간다(같은 상태 10분 지속 → 알림 1회)
- [ ] 서비스 영역과 서로 import 하는 곳 0 · `node scripts/check-done.mjs` 통과 · 실화면(정상 · 지연 · 쉼 · 멈춤 · 끝이 섞인 실제 DB, 장중과 장 밖 각 1회)

### 범위 밖

그라파나 · Loki · Alloy 도입. 원격 접근과 인증. 임의 시간 범위와 패널 편집. 수집기 재실행 · 정지 버튼. `OPS-003` · `OPS-004` 의 터미널 `status` 출력을 없애는 일(남기되 문턱 원본만 공유). 수집 코드 자체의 수정(아래 별도 REQ). `market_sentiments` 정리 여부(아래 확인 항목). 예측 `target_weight_live` 고치기(예측 REQ).

### 별도 REQ 로 열 것

| 새 REQ | 영역 | 내용 | 이 REQ 와의 관계 |
|---|---|---|---|
| **OPS-007 로그 회전 결함** | `ops/**`(서버 코드 변경 아님) | `ops/lib-run.sh:46` `rotatelogs -n 5 … 20M` 아래에서 기준 파일이 11-20 에 멈추고 `.log.1` 이 재기동마다 비워진다. 날짜 기반 회전(`rotatelogs -l …%Y-%m-%d 86400`)이나 재기동 전 보관으로 바꾸고, 소비처 둘(`salt.sh collection()` · `backfill.sh` 3번 게이트)이 새 파일 이름을 따르게 한다. 결함 주입 시험: 재기동 2회 뒤 이전 줄이 남는가. 뉴스 · BFF 로그도 같은 래퍼라 함께 닫힌다. 예측 로그(launchd append, 회전 없음 · JSON 줄에 시각 없음)도 같은 REQ 에서 다룬다 | 닫히면 FR-7 의 "재기동 감지" 우회가 필요 없어진다 |
| **SRV-REQ 실행 원장 `ops.collector_run`** | `salt-server/**` (+ 뉴스 워커) · 사용자 결정 필요 | 스케줄러 래퍼(`shared/infrastructure/scheduler.ts`)에서 회차마다 한 행: `run_id uuid · collector · started_at · heartbeat_at · finished_at · status(running/ok/partial/failed/skipped) · rows_written · cursor_before · cursor_after · remaining · error_class · message · code_version`. 회차당 1행이고 행마다 쓰지 않는다(장중 연결 풀 교훈). 보존 30일. `skipped`(장 닫힘 · 락 · 중복)를 명시해 "안 돌았다"와 "돌 필요가 없었다"를 구분한다. KIS 10분 · 3종 결함 요약도 같은 표나 이웃 표로. 예측 `forecast.job_run` 과 같은 모양으로 맞춘다 | 닫히면 FR-7 파서를 수집기별로 지우고 원장 쿼리로 바꾼다. 그라파나를 나중에 얹을 때도 이 표가 바닥이 된다 |
| 예측 `target_weight_live` `LedgerMismatch` | `salt-forecast/**` | 12-01 08:34 뒤 실패 · `ops_check` ✗ 3(judgment_ledger 7일 없음 포함) | 모니터 F3 가 이것을 첫 `중단`으로 보여 줘야 정상 |
| 예측 `source_status` 부분 실패 기록 | `salt-forecast/**` | binance 미상장 심볼 하나가 원천 전체 실패로 기록되고 `last_success_at` 이 NULL | 고치기 전까지 F2 는 성공 NULL 을 `?` 로 둔다 |
| `market_sentiments` 주인 확인 | `salt-server/**` | 11-16 12:01 뒤 쓰는 곳 없음 — 요청 경로에서 읽는 곳이 있으면 화면이 묵은 값을 보여 준다. 폐기 또는 재연결 | 결정 전까지 "주인 없는 표"로만 표시 |
| 문서 정정 | 루트 `.claude/rules/done-checklist.md` · OPS-006 | "봉 표(10GB)" → `price_history` 1.5GB · `forecast.price_bar` 12GB. `backfill.sh` 3번 게이트의 `count(distinct …)` 를 LATERAL 로. `signal-skill-stale.sql` 의 `localtimestamp` 를 `now() at time zone 'utc'` 로 | 작은 수정 — OPS-007 에 묶어도 된다 |
| BFF 시세 워커 정상 신호 | `bff/**` | 정상 회차가 `logger.debug` 라 "돌고 있다"는 흔적이 없다 — 10분 요약 한 줄(info) 또는 원장 행 | 닫히기 전까지 W1 은 실패 줄만 본다 |
