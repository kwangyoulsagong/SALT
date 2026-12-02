# 데이터 수집 파이프라인 모니터링(데이터 관측성) 실천법 — 1인 운영 · 로컬 · 수집기 약 15개 · Postgres 하나

> 조사일 2026-12-02. 1차 출처(공식 문서) 우선. 공식 문서에서 확인하지 못한 것은 각 절 Gaps 에 적었다.

## 1. 데이터 관측성 기둥(freshness · volume · completeness/gaps · schema · distribution/quality · lineage) — 정의와 SQL 계산법

### Takeaway
업계 표준 틀은 Monte Carlo 의 "5 기둥"(Freshness · Quality(=distribution) · Volume · Schema · Lineage)이다. 수집기 하나를 볼 때 실제로 SQL 로 셀 수 있는 것은 **freshness(now − max(ts))**, **volume(기간당 행 수 vs 같은 요일 기준선)**, **gap(기대 달력 generate_series 와 anti-join)** 세 가지이고, schema · lineage 는 로컬 단일 DB 에서는 우선순위가 낮다.

### Cited Findings
- Monte Carlo 정의(2026-11-12 갱신판): Freshness = "how up-to-date your data tables are, as well as the cadence at which your tables are updated"; Quality = null 비율 · 유일성 · 허용 범위 등 값 자체; Volume = "the completeness of your data tables"(예: 2억 행 → 500만 행 급감); Schema = 구조 변경은 종종 데이터 파손 신호; Lineage = 어떤 상류 소스와 하류 소비자가 영향받았는지 — [Monte Carlo, What is data observability](https://montecarlo.ai/blog-what-is-data-observability)
- 같은 글은 "tools should use machine learning models to automatically learn your environment" 라고 주장하지만, 학습 주기 · 계절성은 언급하지 않는다 — [Monte Carlo](https://montecarlo.ai/blog-what-is-data-observability)
- 5 기둥 개념은 Monte Carlo CEO Barr Moses 가 처음 정리한 것으로 2차 자료들이 귀속 — [TechTarget](https://www.techtarget.com/news/data-observability/843453/); [Databricks glossary](https://www.databricks.com/glossary/data-observability)
- dbt freshness: `loaded_at_field`(최신 적재 시각 컬럼/식)의 최댓값과 지금의 차이를 `warn_after` · `error_after` 와 비교. v1.10+ 는 `loaded_at_query`(예: `select max(_loaded_at) from {{ this }} where _batch_complete = true`)로 **완료된 배치만** 기준 삼을 수 있음. `filter` 는 freshness 쿼리에만 WHERE 를 붙여 큰 테이블 스캔을 줄임 — [dbt freshness reference](https://docs.getdbt.com/reference/resource-properties/freshness)
- Gap 탐지 정석: `generate_series` 로 기대 타임라인(예: 60초 간격 분봉)을 만들고 실제 테이블과 LEFT JOIN … IS NULL(anti-join) — 주식 분봉 스크레이퍼 사례 — [Stack Overflow 미러: finding gaps in timestamps for a data scraper](https://kiwix.lema.org/stackoverflow.com_en_all_2023-11/questions/54873714/how-can-i-find-gaps-in-timestamps-in-sql-for-a-data-scraper); 인접 행 간 간격이 기대 간격보다 훨씬 크면 결측 의심(LAG 윈도 함수 방식) — [End Point, PostgreSQL finding gaps in time series data](https://endpointdev.com/blog/2020/10/postgresql-finding-gaps-in-time-series-data)
- 주말 제외는 `EXTRACT(DOW …)` 로 생성 시리즈를 거른다. 생성 타임스탬프는 명시적 시간대(UTC 등)로 만들어 세션 시간대 불일치를 피한다 — [OneUptime, How to Generate Time Series Data in PostgreSQL (2026-01)](https://oneuptime.com/blog/post/2026-01-25-postgresql-generate-time-series/view)
- TimescaleDB `time_bucket` 은 데이터가 있는 버킷만 돌려주므로 빈 구간이 **조용히 사라진다** — 생성 시리즈와 join 해야 보인다 — [TigerData, SQL functions for time-series analysis](https://www.tigerdata.com/blog/sql-functions-for-time-series-analysis)
- Volume 이상은 같은 요일끼리 비교: Elementary `seasonality: day_of_week` 는 각 일 버킷을 이전 같은 요일과 비교하고, 학습 기간을 기본 ×7 로 늘린다 — [Elementary, seasonality](https://docs.elementary-data.com/data-tests/anomaly-detection-configuration/seasonality.md); [Elementary, training period](https://docs.elementary-data.com/data-tests/anomaly-detection-configuration/training-period.md)
- 학습 데이터에 사고 구간이 섞이면 임계가 오염된다(이슈), `exclude_detection_period_from_training` 옵션으로 탐지 구간을 학습에서 뺀다 — [elementary GitHub issue #980](https://github.com/elementary-data/elementary/issues/980); [Paradime 미러 anomaly test parameters](https://docs.paradime.io/integrations/elementary-data/anomaly-detection-tests/anomaly-tests-parameters)

### Inferences
- 수집기별 핵심 SQL 3종(예시 형태, 출처 패턴의 응용):
  - freshness: `now() - max(event_ts)` — 단, "완료된 배치" 기준이 있으면 그 조건을 붙인다(dbt `loaded_at_query` 사상).
  - volume: 오늘(또는 최근 N시간) 행 수 / 직전 4~8주 같은 요일 · 같은 시간대 중앙값. 평균 대신 중앙값이 사고 구간 오염에 강하다(Elementary 이슈가 지적한 문제의 대안).
  - gap: `generate_series(기대 세션 시작, 끝, 간격)` anti-join → 결측 버킷 수 · 최장 연속 결측.
- schema 기둥은 단일 운영자가 마이그레이션을 직접 통제하므로 수집 대시보드 1차 범위에서 제외해도 된다. 대신 "값 품질"은 수집기별 1~2개(예: 가격 0/NULL 비율)만.

### Gaps
- Great Expectations(`expect_column_max_to_be_between` 류 freshness 표현) 공식 문서는 이번에 열람하지 못했다.
- Uber · Airbnb · Netflix 데이터 품질 블로그(2022–2026)는 확인하지 못했다.

## 2. Freshness SLO 정의 방식과 일정 · 조용한 시간(장 마감 · 주말 · 휴일) 처리

### Takeaway
도구들은 모두 "최신 타임스탬프의 나이 < 임계"를 **warn/error 두 단**으로 둔다(dbt `warn_after/error_after`, Soda `threshold` + `additional level: warn`). Google SRE 는 "X% 데이터가 Y분 안에 처리" 또는 "가장 오래된 미처리 데이터가 Y 이내" 형식을 권한다. **업무 달력(장 시간 · 휴일)을 이해하는 기본 기능은 어느 도구에도 없어서**, 기대 시각을 달력 표에서 계산하는 것은 직접 만들어야 한다.

### Cited Findings
- dbt: `warn_after: {count: 12, period: hour}` · `error_after: {count: 24, period: hour}`. 둘 다 `count` 와 `period` 가 필요하고, 둘 다 없으면 검사하지 않는다 — [dbt freshness](https://docs.getdbt.com/reference/resource-properties/freshness)
- Soda(v4 contract): `freshness: column: created_at, threshold: {unit: hour, must_be_less_than: 24, additional: {must_be_less_than: 6, level: warn}}` → 6h 미만 pass · 6~24h warn · 24h 이상 fail. 경고 임계는 실패 임계보다 빡빡해야 한다 — [Soda docs (ask 응답, 원문은 Contract Language reference)](https://docs.soda.io/soda-documentation/developer-tools/contract-language-reference.md)
- Google SRE Workbook: freshness SLO 형식 "X% of data processed in Y [seconds, days, minutes]" / "The oldest data is no older than Y". 예: "99% of all user actions … reflected in the scoreboard within 30 minutes". Correctness 는 "golden data"(정답 참조 데이터)와 비교. 고객은 "the SLO for the sum of all stages" 만 신경 쓰므로 **단계별이 아니라 끝에서 끝으로** 잰다. Spotify 사례는 Timeliness(시간 버킷 전달 지연, 우선순위 3단), Skewness(엉뚱한 날 버킷에 들어간 비율), Completeness(발행 이벤트 중 결국 전달된 비율) — [SRE Workbook, Data Processing Pipelines](https://sre.google/workbook/data-processing/)
- Google Cloud SLO 문서: 데이터 처리 서비스는 availability/latency 보다 **correctness 와 freshness** 를 1차 SLI 로. freshness 예: "가장 오래된 처리 중 원소가 100초 미만, 롤링 1시간 중 99%" — [Google Cloud, Data processing services SLI](https://docs.cloud.google.com/stackdriver/docs/solutions/slo-monitoring/sli-metrics/data-proc-metrics)
- Prometheus 실천 지침: 배치 잡은 "page if the batch job has not succeeded recently enough", 임계는 "at least enough time for 2 full runs"(4시간마다 · 1시간 걸리는 잡이면 약 10시간). 한 번 놓치는 것도 안 되면 더 자주 돌려라 — "a single failure should not require human intervention" — [Prometheus, Alerting practices](https://prometheus.io/docs/practices/alerting/)
- healthchecks.io: 단순 주기(period) 모드는 "마지막 ping + period" 가 지나면 late, 거기에 grace 를 더하면 down. **cron 모드**는 벽시계 예정 시각 기준(예: `10 * * * *` + grace 5분 → 13:10 late, 13:15 down). 즉 스케줄 자체를 넣으면 "안 도는 시간"은 자동으로 기대하지 않는다 — [healthchecks.io docs](https://healthchecks.io/docs/)
- Elementary freshness_anomalies 는 일 버킷마다 "업데이트 없는 최장 간격(초)"을 계산해 14일 학습과 비교, 기본 `anomaly_direction: spike`(지연만 경보). 불규칙 일정(주말 공백 등)에 대한 지침은 문서에 없다 — [Elementary freshness anomalies](https://docs.elementary-data.com/data-tests/anomaly-detection-tests/freshness-anomalies.md)
- Prometheus 계측 지침: "Systems with quiet periods … may not need an explicit heartbeat" — 조용한 기간이 있는 시스템은 하트비트 설계가 다르다 — [Prometheus, Instrumentation](https://prometheus.io/docs/practices/instrumentation/)
- 거래소 달력: `exchange_calendars` 는 세션(거래일) · 분(거래 분) 단위 API, 점심 휴장은 닫힌 시간으로 취급, 휴일은 사용자 기여라 누락 가능, v4.0.1 에서 기본 `side="left"` 로 바뀌어 분 선택이 달라짐, v4.2.8 `is_open_at_time` 추가 — [exchange-calendars PyPI](https://pypi.org/project/exchange-calendars/); [GitHub gerrymanoim/exchange_calendars](https://www.github.com/gerrymanoim/exchange_calendars)

### Inferences
- 업무 달력을 고려한 freshness 는 "now − max(ts)" 가 아니라 **"마지막으로 데이터가 있어야 했던 기대 시각 − max(ts)"** 로 계산해야 한다. 기대 시각 = 달력(세션 표)에서 now 이전 가장 최근 "열린" 슬롯. 장이 닫혀 있으면 기대 시각이 멈추므로 나이가 자라지 않아 자동으로 PAUSED/조용함 처리된다. healthchecks.io cron 모드가 같은 사상(예정 시각 기준)이다.
- 임계는 "수집 주기 × 2 + 처리 시간"(Prometheus 2회 규칙)을 기본값으로 두고, warn = 1주기 + 여유, crit = 2주기 + 여유가 합리적인 출발점.
- 코인(24/7) · 국내 주식(장 시간 · 휴일) · 지표(발표 일정) 처럼 달력이 다른 수집기는 수집기 메타 표에 `calendar_id` 를 두어 같은 freshness 쿼리가 달력만 바꿔 쓰게 한다. 휴일 데이터는 라이브러리도 누락 가능하므로 로컬 휴일 표를 수동 보정할 수 있어야 한다.

### Gaps
- dbt · Soda · Monte Carlo 어느 것도 "거래소 달력 인지 freshness" 를 공식 기능으로 문서화한 것을 찾지 못했다.
- `dbt freshness` 의 pass/warn/error/runtime error 정확한 의미는 해당 레퍼런스 페이지에 없었다(명령 레퍼런스 미열람).

## 3. "돌고는 있는데 진척이 없는" 실패(멈춘 백필 · 커서) 탐지

### Takeaway
**하트비트(살아 있음)와 워터마크(진척)를 분리해 둘 다 잰다.** 하트비트는 있는데 워터마크가 평평하면 가장 강한 신호다. 진척률(단위시간당 워터마크 전진)로 ETA 를 계산하고, 진척률 0 이 일정 시간 지속되면 경보한다.

### Cited Findings
- Dataflow: 데이터 워터마크 선이 평평하면 워터마크가 멈춘 것이고, 그와 함께 system lag 가 자라면 파이프라인이 뒤처지는 것 — [OneUptime, Dataflow watermark stuck (2026-02)](https://oneuptime.com/blog/post/2026-02-17-how-to-fix-dataflow-streaming-pipeline-watermark-stuck-and-late-data-not-processing/view)
- Google 은 straggler 를 "a work item that prevents the watermark from advancing for a significant length of time (on the order of minutes)" 로 정의 — [Google Cloud, Troubleshoot stragglers in streaming jobs](https://docs.cloud.google.com/dataflow/docs/guides/troubleshoot-streaming-stragglers)
- Flink: 유휴(idle) 입력이 워터마크 전진을 막을 수 있다 → 유휴 타임아웃 설정 — [Confluent, Why is Flink not producing results](https://confluent.io/blog/why-is-flink-not-producing-results)
- Feast 물질화 가이드: 막연한 "stale" 경보 대신 실패 경계를 이름 붙인 경보(source watermark lag · materialization lag · serving canary lag). 계속 활동해야 하는 뷰에서 "0 rows + 움직이지 않는 타임스탬프"는 강한 경보 신호 — [OneUptime, Feast materialization failure detection (2026-08)](https://oneuptime.com/blog/post/2026-08-15-feast-materialization-failure-detection/view)
- Prometheus: 단계별 "last time something was processed" 는 멈춤 탐지에 유용하지만 "very localised information". 더 나은 방법은 삽입 시각을 담은 더미 항목(heartbeat)을 전 단계로 흘려 보내 끝에서 끝 지연을 재는 것 — [Prometheus, Instrumentation](https://prometheus.io/docs/practices/instrumentation/)
- healthchecks.io: start 신호를 받고 grace 안에 success 가 없으면 down — "시작은 했는데 끝나지 않는" 잡을 잡는다 — [healthchecks.io, Measuring script run time](https://healthchecks.io/docs/measuring_script_run_time/)

### Inferences
- 백필/커서 수집기는 원장에 `cursor_before`, `cursor_after`(또는 워터마크 시각) 을 매 회차 남긴다. 그러면 SQL 로:
  - 진척률 = (최근 N회 cursor 전진량) / (경과 시간)
  - ETA = (목표 커서 − 현재 커서) / 진척률 — 진척률이 0 이면 ETA = ∞ → "멈춤" 상태.
  - 판정: 최근 K 회차가 모두 `status=ok` 인데 `cursor_after = cursor_before` → **헛돌기(running but not progressing)**. 이것은 성공 원장만 보는 대시보드가 가장 잘 놓치는 실패다.
- 커서가 **뒤로** 가는 것도 별도 결함으로 세야 한다(전진만 허용하는 불변식).
- 끝에서 끝 지표(사용자 화면이 실제로 읽는 표의 최신 시각)를 수집기 단 지표와 같이 보여 "수집은 됐는데 하류가 안 갱신" 을 구분한다(SRE Workbook 의 end-to-end 원칙).

### Gaps
- 배치 백필의 ETA 계산 · 진척 정체 판정에 대한 표준화된 공식 문서(도구 레벨)는 찾지 못했다. 위 공식은 출처 패턴을 응용한 추론이다.

## 4. 하트비트 · 데드맨 스위치 · 실행 원장(job_run) 테이블

### Takeaway
"신호가 안 오면 경보"(dead man's switch)가 핵심이다 — 로그는 **일어난 일**만 남기므로 "아예 안 돌았다"를 표현하지 못한다. 실행 원장에는 시작 · 종료 · 상태 · 처리량 · 오류를 run id 로 묶어 남기고, 성공 여부와 무관하게 "마지막 완료 시각"과 "마지막 성공 시각"을 둘 다 추적한다.

### Cited Findings
- healthchecks.io 모델: 잡이 ping URL 로 success / `/start` / `/fail` / `/<exitcode>` 를 보내고, 신호가 제때 안 오면 경보. 상태 New · Up · Late · Down · Paused(수동 중지로 경보 억제). start 신호 뒤엔 "Started" 표시 — [healthchecks.io docs](https://healthchecks.io/docs/)
- 실행 시간 = 인접한 start ~ success 간격(72시간 이내만). 동시 실행이면 어느 success 가 어느 start 짝인지 모르므로 `rid`(UUID) 로 짝짓는다. 겹치는 실행 중 **가장 최근에 시작한 것만** 경보 감시 → 오래 걸린 앞 실행이 경보 없이 지나갈 수 있다(예: 6분 39초 실행이 grace 1분인데도 무경보) — [healthchecks.io, Measuring script run time](https://healthchecks.io/docs/measuring_script_run_time/)
- Prometheus: 배치 잡의 핵심 지표는 "last successful run" 이고, 성공 · 실패와 무관하게 마지막 완료 시각도 내보낸다. 단계별 소요 시간 · 전체 소요 · 처리 레코드 수도 게이지로. 15분보다 자주 도는 잡은 데몬으로 보고 offline processing 지표(들어온 수 · 처리 중 · 마지막 처리 시각 · 나간 수)로 다룬다 — [Prometheus, Instrumentation](https://prometheus.io/docs/practices/instrumentation/)
- SchedulerX: 에이전트 하트비트가 30초 넘게 끊기면 경보, 흔한 원인은 배포 중 재시작 · 에이전트 과부하 — [Alibaba Cloud MSE, alarm FAQ](https://help.aliyun.com/en/mse/support/alarm-faq)

### Inferences
- 권장 원장 스키마(출처 지표들을 표 열로 옮긴 것):
  `job_run(run_id uuid pk, collector text, started_at timestamptz, heartbeat_at timestamptz, finished_at timestamptz null, status text check in ('running','ok','partial','failed','skipped'), rows_in int, rows_written int, cursor_before, cursor_after, error_class text, error_message text, host text, code_version text)`
  - `finished_at IS NULL AND heartbeat_at < now() - grace` → 죽은 실행(크래시 · kill). 로그만으로는 안 보이는 경우.
  - `skipped`(예: 장 닫힘 · 락 못 잡음)를 명시 기록하면 "안 돌았다" 와 "돌 필요가 없었다" 를 구분할 수 있다.
  - `code_version` 은 "어느 코드로 돌았나" 를 남겨 개발 트리 · 실행 트리 혼동을 잡는다.
  - `rows_written = 0` 인 `ok` 가 연속되면 헛돌기 후보(3절).
- 데드맨 스위치는 원장 위에서 SQL 로 구현: 수집기별 기대 주기(cron/달력)로 "직전 예정 시각 + grace 이후 ok 행 없음" 이면 Down.
- healthchecks.io 의 겹침 함정 때문에 원장은 실행마다 독립 행이어야 하고, "가장 최근 실행만" 보지 말고 `running` 상태가 grace 를 넘은 행 전부를 센다.

### Gaps
- "로그만으로 부족하다"를 명시적으로 논증한 1차 출처 글은 찾지 못했다(위 판단은 데드맨 스위치 · Prometheus 지침에서 도출한 추론).

## 5. 상태 모델(OK/WARN/CRIT/UNKNOWN/PAUSED) · 요약 롤업 · 알림 피로 줄이기

### Takeaway
Nagios 계열의 4상태(OK 0 · WARNING 1 · CRITICAL 2 · UNKNOWN 3)에 PAUSED(의도된 중지 — healthchecks.io)를 더하는 것이 사실상 표준이다. 롤업은 **최악값(CRIT > WARN > OK)** 로 하되 UNKNOWN 은 "측정 실패"로 따로 센다. 알림은 증상 · 행동 가능 · 새로운 것만, 그리고 `for`(발화 지연) + `keep_firing_for`(해제 지연)로 히스테리시스를 둔다.

### Cited Findings
- Nagios 플러그인 반환 코드: 0 OK, 1 WARNING(작동하나 주의), 2 CRITICAL(작동 안 함 · 즉시 조치), 3 UNKNOWN(상태를 판단 못 함 — 보통 플러그인 내부 오류 · 잘못된 인자이지 서비스 문제가 아님) — [Monitoring::Plugin::Functions manpage](https://manpages.ubuntu.com/manpages/noble/man3/Monitoring::Plugin::Functions.3pm.html); [Nagios 2nd ed. ch.6](https://oreilly.com/library/view/nagios-2nd-edition/9781593271794/ch06.html)
- 여러 메시지를 합칠 때 CRITICAL > WARNING > OK 순으로 우선 — [Monitoring::Plugin manpage](https://manpages.ubuntu.com/manpages/bionic/man3/Monitoring::Plugin.3pm.html)
- healthchecks.io: Paused = 사용자가 수동으로 감시를 멈춰 경보 억제; Late(유예 중) 와 Down(유예 경과, 경보 발송) 을 구분 — [healthchecks.io docs](https://healthchecks.io/docs/)
- Google SRE: "Every page should be actionable"; "If a page merely merits a robotic response, it shouldn't be a page"; "Pages should be about a novel problem"; 증상 위주로 페이지하고 원인은 디버깅 보조. 모니터링은 단순하게 — 임계를 학습하는 "magic" 시스템을 피한다 — [SRE Book, Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/)
- SRE Workbook: 각 경보 조건에 복구 절차 플레이북 항목을 둔다; 원인보다 증상에 경보하면 감시 공백이 줄어든다; SLO 위반만 믿으면 고객 영향 뒤에 알게 되므로 운영 지표로 미리 잡는다 — [SRE Workbook, Data Processing Pipelines](https://sre.google/workbook/data-processing/)
- Prometheus: "keep alerting simple, alert on symptoms", "pages where there is nothing to do" 를 피한다 — [Prometheus, Alerting practices](https://prometheus.io/docs/practices/alerting/)
- Alertmanager: Grouping(비슷한 경보를 한 알림으로), Inhibition(상위 경보가 떠 있으면 하위 경보 억제 — 예: 클러스터 접속 불가가 그 클러스터의 다른 경보를 억제), Silences(기간 지정 음소거) — [Prometheus Alertmanager](https://prometheus.io/docs/alerting/latest/alertmanager/)
- `for` = 조건이 처음 참이 된 뒤 발화로 칠 때까지 대기; `keep_firing_for`(Prometheus 2.42+) = 조건이 마지막으로 참이었던 뒤에도 지정 시간 동안 발화 유지 — 없으면 처음 거짓이 된 평가에서 바로 해제되어 해제 쪽 flapping 이 생긴다 — [Prometheus alerting rules (3.x)](https://prometheus.io/docs/prometheus/3.5/configuration/alerting_rules/); [prometheus-users, flapping 스레드](https://groups.google.com/g/prometheus-users/c/20vPwVeqveM)
- 트레이드오프: `keep_firing_for` 가 바로 뒤 별개 사고를 가릴 수 있다는 사용자 우려 — [prometheus-users 스레드](https://groups.google.com/g/prometheus-users/c/Ihh1Dk0puQw)

### Inferences
- 1인 로컬 운영용 상태 의미 제안:
  - **OK** 기대대로 들어옴 · **WARN** 1주기 지연/부분 실패(아침에 봐도 됨) · **CRIT** 2주기 이상 지연 · 연속 실패 · 헛돌기(지금 봐야 함) · **UNKNOWN** 점검 쿼리 자체가 실패/메타 누락(감시가 눈멀었음 — CRIT 만큼 위험하므로 숨기지 않는다) · **PAUSED** 달력상 조용한 시간이거나 운영자가 명시 중지(회색, 롤업에서 제외).
- 맨 위 한 줄 요약: "CRIT n · WARN n · UNKNOWN n · OK n / 전체 15 (PAUSED n)" + 최악 상태 색. 그 아래는 CRIT → WARN → UNKNOWN 순 정렬 후 OK 는 접는다.
- Inhibition 대응: DB 연결 실패 · 호스트 수면(sleep) · 공용 API 한도 초과 같은 **공통 원인**이 감지되면 개별 수집기 경보를 억제하고 공통 원인 한 줄만 띄운다.
- 히스테리시스: 진입 = 2회 연속 평가 위반(`for` 사상), 해제 = 2회 연속 정상(`keep_firing_for` 사상). 알림은 상태 **전이**(OK→CRIT, CRIT→OK) 때만 보내 중복을 막는다.
- 경보 행마다 "무엇을 하라"(플레이북 한 줄 · 관련 명령)를 붙여야 SRE 의 actionable 원칙을 지킨다.

### Gaps
- PAUSED 를 롤업에서 어떻게 셀지에 대한 표준 문서는 없다(위는 추론).

## 6. 금융 시장 데이터 피드 특화(거래소 달력 · 틱/봉 결측)

### Takeaway
시장 데이터 결측 탐지의 정석은 **거래소 달력에서 기대 세션/분을 만들어 실제 봉과 비교**하는 것이다. 라이브러리(`exchange_calendars`)가 세션 · 분 · 점심 휴장을 제공하지만 휴일 데이터는 사용자 기여라 누락될 수 있고 버전 간 분 선택 로직이 바뀌었으므로 버전 고정 · 로컬 보정이 필요하다.

### Cited Findings
- `exchange_calendars`: 세션 · 분 튜토리얼 제공, open/close/break 분의 포함 여부를 `side` 로 결정(4.0.1+ 기본 "left"), 점심 휴장은 닫힘, 휴일은 사용자 기여("If a calendar you care about is missing a holiday, please open a PR"), 4.2.3 에서 `sessions_window`/`minutes_window` 의 `count` 의미 변경, 4.2.8 `is_open_at_time` 추가 — [PyPI exchange-calendars](https://pypi.org/project/exchange-calendars/); [PyPI 4.2.8](https://pypi.org/project/exchange-calendars/4.2.8); [PyPI 4.0.1](https://pypi.org/project/exchange-calendars/4.0.1/)
- 분봉 결측: 60초 간격 `generate_series` 와 anti-join — [Stack Overflow 미러(주식 분봉 스크레이퍼)](https://kiwix.lema.org/stackoverflow.com_en_all_2023-11/questions/54873714/how-can-i-find-gaps-in-timestamps-in-sql-for-a-data-scraper)
- QuestDB 는 결측 탐지용 SQL 키워드(SAMPLE BY … FILL 등)를 소개 — 시계열 DB 들은 빈 버킷을 채우는 문법을 별도로 둔다 — [QuestDB, Three SQL keywords for finding missing data](https://questdb.com/blog/three-sql-keywords-for-finding-missing-data/)

### Inferences
- Postgres 하나로 하려면 `market_session(calendar_id, session_date, open_at, close_at, break_start, break_end)` 표를 두고(라이브러리로 채우고 휴일 수동 보정), 봉 결측 = 세션 안 기대 슬롯 anti-join. 코인은 24/7 달력, 국내 주식은 KRX 달력, 지표는 발표 일정 표를 같은 모양으로.
- 거래 정지 · 상장 전/폐지 종목은 "기대하지 않음" 으로 빼야 거짓 결측이 안 난다(종목별 유효 구간).
- 결측 지표는 "결측 슬롯 수" 보다 "**결측이 있는 종목 수 / 기대 종목 수**" 와 "최장 연속 결측" 이 한눈 요약에 낫다.
- 틱 피드는 슬롯이 없으므로 결측 대신 "세션 중 최대 무틱 간격"(Elementary freshness_anomalies 의 '최장 무업데이트 간격' 과 같은 계산)으로 본다.

### Gaps
- 시장 데이터 벤더 · 거래소 수준의 공식 "피드 품질 모니터링" 가이드(2022–2026)는 찾지 못했다. 위 실천법은 일반 시계열 결측 탐지 + 거래소 달력 라이브러리의 조합이다.
- KRX 전용 달력(임시 휴장 · 수능일 개장 지연 등) 처리 사례는 조사하지 못했다.
