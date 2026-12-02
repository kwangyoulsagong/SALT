# 운영 모니터링 대시보드 UX 패턴 (Grafana 외) — "전 수집기" 대시보드 설계용

조사일 2026-12-02. 1차 출처(Grafana 공식 문서·블로그, Airflow·Dagster·healthchecks.io·Datadog 문서) 위주. 모든 주장에 URL.

## 1. Grafana 공식 모범 사례 — 방법론 · 성숙도 모델 · 계층 구조

### Takeaway
Grafana는 "질문 하나에 답하는 대시보드", 일반 → 구체로 흐르는 계층(개요 → 드릴다운), 데이터 흐름 순서대로 서비스당 한 행, 변수로 복제 대시보드를 없애는 것을 권한다. 수집기 대시보드라면 "수집기 = 서비스"로 보고 RED(처리량·오류·소요시간) + 신선도(포화 대신)를 쓰는 게 자연스럽다.

### Cited Findings
- **USE**(Utilization, Saturation, Errors)는 하드웨어 자원용으로 "원인"을 보여 주고, **RED**(Rate, Errors, Duration)는 서비스용으로 "사용자 경험의 대리 지표"다. 알림·SLA는 RED 대시보드 기반으로, "원인이 아니라 증상에 알림" — [Grafana best practices](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/)
- **Four Golden Signals**(Latency, Traffic, Errors, Saturation)는 Google SRE 책 출처, RED에 saturation을 더한 형태 — [Grafana best practices](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/)
- **성숙도 모델 Low**: 누구나 수정, 복사·일회성 대시보드 누적, JSON 버전 관리 없음, 맞는 대시보드를 찾는 데 시간 소모 — [같은 문서](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/)
- **Medium**: 템플릿 변수로 노드별 대시보드 복제 방지(데이터 소스도 변수로), 관측 전략 기반 설계, **드릴다운이 있는 계층형 대시보드**, **서비스 계층을 반영해 서비스당 한 행·데이터 흐름 순서로 정렬**, 규모(magnitude)가 다르면 대시보드를 나눠 합계가 중요한 데이터를 가리지 않게, 임계값과 함께 의미 있는 색(예: 파랑=좋음, 빨강=나쁨), 축 정규화(CPU를 코어 대비 %로), 링크로 탐색 유도·알림에서 대시보드로 링크, JSON 버전 관리 — [같은 문서](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/)
- **High**: 스프롤 적극 감축(정기 검토, 승인된 마스터 목록, 사용량 추적), grafonnet/grafanalib로 코드 생성, 브라우저에서 편집하지 않고 보는 사람은 변수로 뷰를 바꿈, 별도 인스턴스에서 시험 후 승격 — [같은 문서](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/)
- 작성 원칙: "이야기를 하거나 질문에 답하라 — 일반에서 구체, 큰 것에서 작은 것으로", "목표 없는 대시보드는 필요 없을 수 있다", 인지 부하 감소(각 그래프가 무엇을 보이는지 노력 없이 알 수 있나), 디자인 가이드 문서화, **새로 고침은 데이터가 바뀌는 속도보다 빠르지 않게**(시간 단위 데이터에 30초 새로 고침 불필요), 단위·범위가 다른 시리즈는 좌우 Y축, Text panel로 목적·사용법·panel description으로 패널 설명, **stacked graph는 데이터를 숨기고 오해를 부르므로 대부분 끔** — [같은 문서](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/)
- 관리: 복사본은 상류 수정을 놓치므로 마스터 대시보드에 URL 파라미터로 링크, "dashboard of dashboards"(Dashboard list panel·Text panel) 유지 — [같은 문서](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/)
- **Repeat**: 다중 값(multi-value) 변수 값마다 panel·row·tab을 자동 생성. 가로 반복은 `Max per row` 설정, 세로 반복은 열로 쌓음 — [Create dashboard](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/create-dashboard/)
- "Time range less than" 규칙으로 대시보드 시간 범위에 따라 panel/row/tab을 숨김(예: 범위 7일 미만이면 주간 통계 패널 숨김) — [Create dashboard](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/create-dashboard/)

### Inferences
- 수집기 대시보드의 계층: (L0) 전체 상태 한 줄 → (L1) 수집기별 행(소스 = KIS / Upbit / DART / 뉴스 …, 데이터 흐름 순 정렬) → (L2) 수집기 상세(종목·칸별 구멍, 실행 로그). 각 수집기는 "Rate(건수 vs 기대치) · Errors(실패 회차) · Duration(소요시간)" + "Freshness(마지막 성공 이후 경과)" 4신호로 통일하면 행마다 같은 모양이 된다.
- 코인(24시간)과 국내(장 시간)처럼 규모·주기가 다른 수집기는 Grafana의 "magnitude가 다르면 분리" 원칙에 따라 같은 축에 합치지 말고 행/정규화(기대치 대비 %)로 다뤄야 한다.

### Gaps
- Grafana 문서에 수집기·배치 잡 전용 레이아웃 가이드는 없다(서비스·인프라 기준).

## 2. 패널 종류와 용도 — 무엇을 어떤 패널로

### Takeaway
"상태가 시간에 따라 어땠나"는 State timeline(연속 값 병합) 또는 Status history(회차마다 칸, 병합 안 함), "지금 숫자 하나"는 Stat(+sparkline, threshold 색), "여러 수집기를 한 표로"는 Table(colored background·sparkline·gauge 셀·data link). 회차가 정해진 수집기의 "구멍"은 Status history의 칸 비어 있음이 가장 직관적이다.

### Cited Findings
- **State timeline**: 상태 변화를 "state region"이라는 막대/띠로 표시. 서버·앱·서비스 상태, 반복 문제 발견용. 문자열·숫자·불리언 상태 지원, 다음 상태 또는 `null`까지 지속 — [State timeline](https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/state-timeline/)
  - 옵션: Value mappings(값·범위·regex·null/NaN에 표시 텍스트+색), Thresholds(숫자 시계열을 이산 색 구간으로), **Merge equal consecutive values**, Show values(Auto=공간 있을 때만), Row height(1=행 가득), **Connect null values**(Never/Always/Threshold), Disconnect values — [같은 문서](https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/state-timeline/)
- **Status history**: 시리즈마다 가로 한 줄의 칸(box), 칸 하나 = 상태 하나. "state timeline과 달리 연속 값을 병합하지 않는다." 옵션: Show values, Row height, Column width, **Page size(시리즈가 많을 때 페이지 나눔)**, 범례에 value mapping/threshold 구간, 툴팁 Single/All/Hidden — [Status history](https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/status-history/)
- **Stat**: "핵심 지표를 한눈에", 기대 범위 밖 값 발견. Graph mode **Area** = 값 뒤에 sparkline(시간 열 필요, 패널이 작으면 자동 숨김). Color mode None / Value / Background Gradient / Background Solid. Text mode Auto/Value/Value and name/Name/None(Name이면 값은 툴팁, 색은 값 기준). Reduce 계산(예: last). **No value 기본 표시는 하이픈(-)** — [Stat](https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/stat/)
- **Thresholds**: 기본값 Base=green, 80=red, Absolute 모드. Absolute(숫자) vs Percentage(min/max 대비). 표시 스타일 Off / lines / lines(dashed) / filled regions / filled regions and lines(time series·bar chart 등). 문서는 green을 "일반적으로 좋음 색"이라 함 — [Configure thresholds](https://grafana.com/docs/grafana/latest/panels-visualizations/configure-thresholds/)
- **Table 셀 타입**: Colored text(up/down 같은 상태 표시), **Colored background(행 전체로 확장 가능)**, Gauge(가로 bar gauge — 범위 대비 비교, Basic/Gradient/Retro LCD), **Sparkline(행별 추세)**, Data links(행마다 이동 링크), JSON View. 열 필터(regex·비교 연산자), 열 제목 클릭 정렬(Cmd/Ctrl 다중 정렬), Footer(합계·평균·min/max·last) — [Table](https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/table/)

### Inferences (수집기 관점 매핑 — 위 문서 기능에서 도출한 설계안)
| 보여 줄 것 | 권장 패널 | 근거 |
|---|---|---|
| 수집기별 지금 상태(정상/지연/중단) | Stat(Background Solid, value mapping으로 텍스트) 또는 Table colored background | Stat·Table 문서 |
| 수집기별 up/down 시간 흐름 | State timeline(상태 지속형) | 병합으로 긴 정상 구간이 한 띠 |
| 회차별 성공/실패·구멍(cron 회차) | **Status history** — 회차 = 칸, 빈 칸 = 구멍 | "병합하지 않음" |
| 신선도(마지막 성공 이후 경과) | Stat(단위 = 시간, threshold: 주기 × 1 → 노랑, 주기 + grace → 빨강) | Thresholds + 아래 healthchecks 모델 |
| 수집량 vs 기대량 | Table gauge 셀 또는 Bar gauge(기대치 대비 %로 정규화) | 축 정규화 원칙 |
| 백필 진행률 | Bar gauge/Table gauge(% 완료) + Stat(남은 기간) | Gauge 셀 "범위 대비 비교" |
| 추세 | Table sparkline 셀 / Stat area | Table·Stat 문서 |

### Gaps
- Bar gauge·Heatmap·Logs panel 문서는 이번에 직접 확인하지 못했다(도구 호출 한도). Heatmap은 "시간 × 버킷 밀도" 용도라는 일반 지식만 있음 — 인용 불가.
- 색맹 친화 팔레트에 대한 Grafana 공식 지침은 thresholds 문서에 없다(아래 3절 블로그 참조).

## 3. 레이아웃 · 색 · 임계 · 시간 · 새로 고침

### Takeaway
가장 중요한 것은 왼쪽 위·크게(Z 패턴), 색은 "데이터 차이"에만 쓰고 빨강-초록 단독 대비는 피하며, 새로 고침은 데이터 주기에 맞추고, 수집 지연이 알려져 있으면 "now delay"로 끝자락의 가짜 구멍을 없앤다.

### Cited Findings
- 사용자는 "왼쪽→오른쪽, 위→아래 Z 패턴"으로 훑으므로 핵심을 왼쪽 위에. "컴포넌트가 클수록 중요하다고 인식" — 큰 Stat 아래 작은 보조 패널. "밝고 채도 높은 색에 눈이 간다" — 색 대비로 위쪽 패널로 시선 회수. **색맹 사용자를 위해 빨강·초록 조합 회피**. "모든 것이 중요하되 똑같이 중요하지는 않다" — [Grafana blog 2024-07-03](https://grafana.com/blog/2024/07/03/getting-started-with-grafana-best-practices-to-design-your-first-dashboard/)
- Grafana 성숙도 모델의 색 예시는 "파랑=좋음, 빨강=나쁨"(빨강-초록 대신) — [Grafana best practices](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/)
- Datadog 색 가이드: 범주형(순서 없음, Classic 6색 반복·접근성 지원), 순차형(0→100% 같은 범위), 발산형(중간점 기준 편차). Semantic 팔레트에서 "빨강은 오류". 사용자 설정에서 protanopia/deuteranopia/tritanopia/고대비/저채도 접근성 색 모드 제공 — [Datadog widget colors](https://docs.datadoghq.com/dashboards/guide/widget_colors/)
- Stephen Few(2차 요약): 대시보드 = 목표 달성에 필요한 가장 중요한 정보를 **한 화면**에 배치, 데이터 아닌 픽셀(테두리·그라데이션·장식) 최소화, 관련 있지만 필수 아닌 정보는 방해, 목표·과거값 같은 맥락 추가, 과한 색 금지·색은 데이터 차이에만, 왼쪽 위가 가장 중요, 관련 요소 묶기 — [Esri "Author effective dashboards"(Few 인용 요약)](https://enterprise.arcgis.com/en/portal/10.6/use/author-effective-dashboards.htm). 원문 PDF: [Few, Why Most Dashboards Fail](https://blogs.ischool.berkeley.edu/i247s13/files/2013/02/WhyMostDashboardsFail.pdf)(텍스트 추출 실패 — 13가지 실수 목록 직접 확인 못함)
- **Graph tooltip**: Default / **Shared crosshair**(한 패널 hover 시 모든 그래프에 십자선) / Shared tooltip(십자선+툴팁 모두) — [Dashboard settings](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/modify-dashboard-settings/)
- Auto refresh 선택지는 쉼표로 구분한 시간 단위로 사용자 정의. Time zone(기본=프로필/조직, Browser, UTC 등 ISO 8601). **Now delay**: 알려진 집계 지연만큼 `now`를 당겨 null 값(가짜 끝 구멍)을 피함. Hide time picker 옵션 — [Dashboard settings](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/modify-dashboard-settings/)
- 시간 범위는 5분~5년 선택 가능 — [Create dashboard](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/create-dashboard/)

### Inferences
- 색 체계 제안: 정상=중립/파랑 계열(또는 저채도 초록), 지연=노랑/주황, 중단=빨강, 쉼(장 마감·주말·의도된 수면)=회색, 데이터 없음=빈칸/패턴. 빨강·초록만으로 구분하지 않도록 아이콘·텍스트(value mapping 텍스트 "정상/지연/중단")를 같이 쓴다.
- "쉼"을 회색으로 따로 두지 않으면 국내 장 마감 시간이 전부 구멍(빨강)으로 보여 경보 피로가 생긴다 — Few의 "맥락 추가" 원칙의 응용.
- 화면 위에 "마지막 갱신 시각"과 새로 고침 주기를 노출하고, 새로 고침은 가장 빠른 수집 주기(예: 1분)보다 빠르지 않게.

### Gaps
- Grafana 다크 테마 기본값의 UX 근거 문서는 찾지 못함.
- "패널 몇 개까지"에 대한 Grafana 공식 수치는 없음(Esri 요약에 "7개 이하" 언급이 있으나 Few 직접 인용 아님 — [Esri](https://enterprise.arcgis.com/en/portal/10.6/use/author-effective-dashboards.htm)).

## 4. 상호작용 — 드릴다운 · 툴팁 · 필터 · 주석

### Takeaway
상태 칸/행 클릭 → 상세(같은 시간 범위 유지)로 가는 data link, 소스 변수 필터, shared crosshair, 재기동·배포 annotation이 기본 세트다.

### Cited Findings
- **Data links**: 패널에서 다른 패널·대시보드·외부로 링크. 변수 `${__value.time}`·`${__value.raw}`·`${__field.name}`·`${__field.labels.X}`, **`${__url_time_range}`로 현재 시간 범위 전달**, `${__data.fields["열"]}`로 같은 행 다른 열 값. **One click**(패널당 링크 하나만 클릭 즉시 이동). Actions(확인 메시지 포함 GET/POST API 호출 — table·time series·state timeline 등) — [Data links](https://grafana.com/docs/grafana/latest/panels-visualizations/configure-data-links/)
- Status history 툴팁 All 모드에서 값 정렬, annotation 다중 행·인접 point annotation 클러스터링 — [Status history](https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/status-history/)
- 대시보드에 Annotation query·Link를 요소로 추가 — [Create dashboard](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/create-dashboard/)
- Airflow Grid: 셀 hover 시 상세, 셀 클릭 → 로그 열기 또는 성공/실패/clear 표시, 위에 "최근 25회" 같은 범위 드롭다운, 이름 필터 — [Airflow UI](https://airflow.apache.org/docs/apache-airflow/stable/ui.html)
- Dagster: 저장된 선택에서 health 상태로 그룹·필터(`and status:DEGRADED`), 상태 변화 알림 — [Dagster asset health](https://dagster.io/docs/guides/observe/asset-health-status)

### Inferences
- 수집기 목록 첫 화면에서 "문제 있는 것만" 필터(Dagster `status:DEGRADED` 패턴)와 소스 변수(KIS/Upbit/DART …)를 같이 두면 스캔 시간이 줄어든다.
- 재기동·배포·`~/.salt-run` 동기화 시각을 annotation으로 겹치면 "구멍이 재기동과 겹치나"를 바로 본다(재기동 뒤 첫 회차 누락 같은 과거 결함 확인에 유효).
- 상호작용은 SALT 웹에서 구현할 경우 Grafana 기능이 아니라 동일 개념(칸 클릭 → 상세 경로, 시간 범위 쿼리 파라미터 유지)으로 옮겨야 한다.

### Gaps
- Row collapse 동작 자체를 설명한 문서(Panel groupings 페이지)는 미확인.

## 5. 파이프라인 · 잡 상태 UI 사례 — 첫 화면에 무엇을 보이나

### Takeaway
잘 된 잡 모니터링 UI는 공통으로 (a) 항목당 한 행 (b) 최신 상태 + 최근 N회 미니 막대/칸 (c) 다음 예정 실행 (d) 문제 우선 필터·정렬을 첫 화면에 둔다. 상태 판정은 "주기 + grace" 모델(healthchecks.io)과 "구성요소 중 최악"(Dagster)이 가장 명확한 규칙이다.

### Cited Findings
- **Airflow DAG 목록**: 행마다 DAG ID, 스케줄·다음 실행 시각, 최신 실행 상태, **최근 실행 막대 차트**, 태그, 일시정지 토글. 상태·스케줄·태그 필터, ⌘+K 검색, "최근 실행 시작 시각" 정렬 — [Airflow UI](https://airflow.apache.org/docs/apache-airflow/stable/ui.html)
- **Airflow Grid view**: "DAG 실행과 태스크 상태를 살피는 주 인터페이스". 행 = 태스크, 열 = 실행(run). 실패·재시도는 색과 툴팁으로 구분. 태스크 인스턴스 행마다 미니 Gantt 타임라인 — [Airflow UI](https://airflow.apache.org/docs/apache-airflow/stable/ui.html)
- **healthchecks.io 상태 모델**: New(핑 없음) / Up(마지막 성공이 제때) / **Late(기한 지났지만 grace 안)** / **Down(grace도 지남 — 이때 알림)** / Paused(수동 중지). 시작 신호만 왔으면 상태 아이콘 아래 "애니메이션 점 3개"(실행 중). 단순 스케줄: 마지막 핑 + period → Late, + grace → Down(예: 1시간 주기·5분 grace·12:00 핑 → 13:00 Late, 13:05 Down). cron 스케줄: 다음 예정 시각에 Late, grace 뒤 Down(`10 * * * *`, grace 5분, 12:30 핑 → 13:10 Late, 13:15 Down). 시작~성공 사이가 grace를 넘으면 실패로 취급 — [healthchecks.io docs](https://healthchecks.io/docs/)
- **Dagster asset health**: Unknown / Healthy / Warning / Degraded. 구성요소 = 최근 materialization · freshness · asset checks, "전체 상태는 구성요소 중 가장 높은(나쁜) 상태". 홈·카탈로그·lineage에 표시 — [Dagster asset health](https://dagster.io/docs/guides/observe/asset-health-status). Freshness policy는 UI 배지를 주지만 신선도 상태 이력은 내장되지 않음, freshness check는 결과 이력 추적 가능 — [Dagster freshness](https://docs.dagster.io/concepts/assets/asset-checks/checking-for-data-freshness)
- Dagster 문서에 핵심 자산 health를 모아 보고하는 예약 자산 패턴 예시 — [Dagster asset health monitoring](https://docs.dagster.io/examples/best-practices/asset-health-monitoring)

### Inferences
- 수집기 상태 규칙 제안: `상태 = max(실행 상태, 신선도 상태, 결함 검사 상태)`(Dagster), 신선도는 `경과 > 주기 → 지연(노랑)`, `경과 > 주기 + grace → 중단(빨강)`(healthchecks), 실행 중은 별도 표식, 장 마감·의도된 수면은 Paused 대응 "쉼"(회색).
- 첫 화면 행 구성 제안(Airflow 목록 모방): 수집기명 · 상태 배지 · 마지막 성공(상대 시각 "3분 전") · 다음 예정 · 최근 N회 칸(Status history 미니) · 오늘 수집량/기대량 gauge · 백필 진행률. 정렬 기본값 = 나쁜 상태 먼저.

### Gaps
- healthchecks.io 대시보드 목록의 실제 레이아웃·정렬, Prefect UI, Grafana Play의 잡 대시보드 데모는 이번에 직접 확인 못함.

## 6. 흔한 안티패턴

### Takeaway
스프롤(복사 대시보드), 목표 없는 대시보드, 그래프 벽, stacked graph, 과도한 색·장식, 빨강-초록 단독 구분, 데이터보다 빠른 새로 고침, 규모가 다른 값을 한 축에 합치기가 공식 문서에 명시된 안티패턴이다.

### Cited Findings
- 스프롤: "대시보드를 복제해 하나만 바꾸는 것이 가장 쉬운 스프롤", 복사본은 상류 수정을 놓침, 복사 시 태그 복사 금지 — [Grafana best practices](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/)
- 목표 없는 대시보드, 인지 부하 큰 그래프, stacked graph, 과한 새로 고침, 합계로 중요한 데이터 가리기 — [Grafana best practices](https://grafana.com/docs/grafana/latest/visualizations/dashboards/build-dashboards/best-practices/)
- 빨강·초록 조합 — [Grafana blog 2024](https://grafana.com/blog/2024/07/03/getting-started-with-grafana-best-practices-to-design-your-first-dashboard/)
- 과한 색·장식 픽셀·필수 아닌 정보 — [Esri(Few 요약)](https://enterprise.arcgis.com/en/portal/10.6/use/author-effective-dashboards.htm)
- 한 대시보드에 패널을 너무 많이 넣지 말 것(Packt 책 요약, 검색 스니펫 기반) — [Packt Observability with Grafana](https://packtpub.com/en-my/product/observability-with-grafana-9781803248004/chapter/chapter-8-displaying-data-with-dashboards-11/section/advanced-dashboard-techniques-ch11lvl1sec64)
- Stat의 빈 값 기본 표시는 "-" — 0과 "데이터 없음"이 섞이지 않게 No value를 명시적으로 설정할 필요 — [Stat](https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/stat/)

### Inferences
- 수집기 대시보드 특유 안티패턴: "쉼"과 "구멍"을 같은 색으로, 0건과 null을 같은 표시로, 신선도를 절대 시각만으로(상대 경과 없이), 단위 없는 숫자.

### Gaps
- Few의 13가지 실수 원문 목록은 PDF 추출 실패로 확인 못함. 단위 표기에 대한 Grafana 공식 지침도 best practices 문서에는 없음.
