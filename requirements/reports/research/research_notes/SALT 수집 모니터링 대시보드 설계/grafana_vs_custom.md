# Grafana OSS 로컬 실행 vs 작은 자체 웹 대시보드 — 수집기 약 15개 · macOS(Apple Silicon) · launchd · Homebrew PostgreSQL 14 `salt_db`

조사일 2026-12-02. 로컬 실측(이 머신) 값은 "로컬 실측"으로 표시하고 명령을 적었다. 그 밖의 사실은 전부 URL을 달았다.

**로컬 실측 요약(2026-12-02)**
- `brew info grafana` → `stable 13.3.2 (bottled)`, `License: AGPL-3.0-only`, 미설치. `brew info loki` → 3.7.11, `brew info grafana-alloy` → 1.22.0
- RAM 48 GB(`sysctl hw.memsize` = 51539607552)
- 리슨 포트(`lsof -iTCP -sTCP:LISTEN`): 4000-4002, 4010, 5000, 7000, 5432(127.0.0.1), 15432, 1883, 5552, 15672/25672/4369/61613(RabbitMQ) 등. 3000은 조사 시점에 리슨 중이 아니었지만 과제 설명상 사용 중으로 본다
- `salt_db`: `show timezone` = **Asia/Seoul**, `max_connections` = **100**, 조사 시점 접속 **67개**, DB 크기 **19 GB**
- `~/Library/Logs` 에 `salt-*.log` · `com.salt.*.launchd.log` 다수(backfill-upbit, forecast-intraday, bff-worker 등)
- 같은 레포에 이미 `requirements/specs/to-do/OPS-006-backfill-monitor-app.md`(2026-12-02, to-do) 초안이 있다 — 자체 앱 `ops/backfill-monitor/`, 포트 4090, `127.0.0.1` 바인드, 인증 없음, `default_transaction_read_only` · 문 시간 상한 5초, 상태 판정(끝·대기·진행·멈춤·?) 서버 판정, 대기 창, ETA, 이력은 자기 SQLite/JSONL, `price_history`(10GB)는 LATERAL로만 묻기. 아래 비교는 이 초안의 FR을 기준선으로 쓴다

## 1. Grafana OSS on macOS — 설치 방식 · 버전 · 라이선스 · 자원 · 포트 · 바인드 · 익명 접근

### Takeaway
Homebrew bottle(13.3.2, AGPL-3.0-only)로 `brew install grafana` + `brew services` 가 가장 가볍다(Docker Desktop VM 불필요). `http_port`/`http_addr` 를 바꿔 `127.0.0.1:3300`류로 묶고 `[auth.anonymous] enabled=true, org_role=Viewer` + 관리자 비밀번호 유지가 로컬 1인용 표준 구성이다. 로컬 전용·무수정 사용이면 AGPL 의무는 사실상 생기지 않는다.

### Cited Findings
- 최신 안정판은 **13.3.2(Latest, 2026-11-24)**, 같은 날 13.2.7 · 13.1.11 · 13.0.14 · 12.4.16 패치 동시 배포 — [GitHub releases](https://github.com/grafana/grafana/releases)
- Homebrew 설치: `brew update && brew install grafana`, 시작 `brew services start grafana`. Apple Silicon 경로: 바이너리 `/opt/homebrew/opt/grafana/bin/grafana`, 설정 `/opt/homebrew/etc/grafana/grafana.ini`, homepath `/opt/homebrew/opt/grafana/share/grafana`, 데이터 `/opt/homebrew/var/lib/grafana`, 플러그인 `/opt/homebrew/var/lib/grafana/plugins`. 관리자 CLI(비밀번호 리셋 등)는 `--configOverrides cfg:default.paths.data=/opt/homebrew/var/lib/grafana` 를 붙여야 한다. 문서에 Docker 언급은 없다 — [Install Grafana on macOS](https://grafana.com/docs/grafana/latest/setup-grafana/installation/mac/)
- Homebrew formula: `stable 13.3.2 (bottled)`, `License: AGPL-3.0-only`; caveat 의 직접 실행 명령 `grafana server --config /opt/homebrew/etc/grafana/grafana.ini --homepath ... --packaging=brew cfg:default.paths.logs=/opt/homebrew/var/log/grafana ...` — 로컬 실측 `brew info grafana`, formula 원본 [homebrew-core grafana.rb](https://github.com/Homebrew/homebrew-core/blob/HEAD/Formula/g/grafana.rb)
- 최소 권장 자원 **메모리 512 MB · CPU 1코어**(서버 프로세스 기준: UI · 데이터소스 프록시 · 알림 엔진 · 이미지 렌더러, 데이터소스 자원 제외) — [Grafana 13.3 installation requirements](https://grafana.com/docs/grafana/v13.3/setup-grafana/installation/)
- 실측 사례: 한 배포에서 Go 할당 메모리 약 251 MB, OS 요청 약 734 MB(유휴 기준선은 아님) — [Last9 blog](https://last9.io/blog/grafana-memory-usage/). 커뮤니티 답변: 일반적으로 메모리를 많이 쓰지 않으며, 서버 측 이미지 렌더링 · 쿼리 캐싱이 사용량을 늘린다 — [community.grafana.com](https://community.grafana.com/t/high-memory-usage-when-running-grafana-in-docker/20156)
- 환경변수 오버라이드 규칙 `GF_<SECTION>_<KEY>`(대문자, `.`·`-` → `_`). `[server] http_addr` 비우면 **모든 인터페이스에 바인드**, `http_port` 기본 **3000** → 즉 `GF_SERVER_HTTP_ADDR=127.0.0.1`, `GF_SERVER_HTTP_PORT=3300` — [Configure Grafana](https://grafana.com/docs/grafana/latest/setup-grafana/configure-grafana/)
- 같은 문서: `[analytics] reporting_enabled` 기본 **true**(24시간마다 익명 사용 카운터 전송), `check_for_updates=false` 로 GitHub 버전 확인 중지; `[security] admin_user`/`admin_password` 기본 `admin`/`admin`(첫 실행 시 설정), `disable_initial_admin_creation` 기본 false; `[auth] disable_login_form` 기본 false — [Configure Grafana](https://grafana.com/docs/grafana/latest/setup-grafana/configure-grafana/)
- 익명 접근 `[auth.anonymous]`: `enabled = true`, `org_name`(조직 이름 바꾸면 같이), `org_role = Viewer`(Editor/Admin 가능), `hide_version`(기본 false), `device_limit`(초과 장치 거부). 문서는 익명 접근을 "초기 공유 방식"이라 하고 공개 대시보드를 더 안전한 대안으로 든다. Enterprise 는 익명 장치 3개 = 활성 사용자 1명으로 셈(OSS는 해당 없음) — [Anonymous authentication](https://grafana.com/docs/grafana/latest/setup-grafana/configure-access/configure-authentication/anonymous-auth/)
- 라이선스: 2021-04-20 Grafana · Loki · Tempo 를 Apache 2.0 → AGPLv3 로 변경(v8부터) — [Grafana blog](https://grafana.com/blog/2021/04/20/grafana-loki-tempo-relicensing-to-agplv3) · [Q&A with CEO](https://grafana.com/blog/qa-with-our-ceo-on-relicensing/) · [Licensing](https://grafana.com/licensing/). 무수정 사용은 상업적으로도 자유, 소스 수정 시 수정분 제공 의무 — [OpenLogic 요약](https://www.openlogic.com/blog/grafana-license-change). 네트워크 조항은 **수정본을 네트워크로 사용자에게 제공할 때** 걸린다 — [community.grafana.com](https://community.grafana.com/t/modified-grafana-oss-code-changes-rebranding-shipped-to-customers-vs-hosted-by-us/163830)

### Inferences
- 포트: 과제의 사용 포트(3000, 3002-3006, 3100, 4000-4002, 4010) + 로컬 실측(5000 · 7000 은 macOS AirPlay 수신기가 흔히 잡는 포트, 1883/5552/15672 등 RabbitMQ)을 피해 **3300** 또는 OPS-006 초안과 같은 4090 대역(예: 4091)을 권한다. 3100 은 Loki 기본 포트라 Loki 를 나중에 넣으면 충돌한다(Loki 기본 3100 은 아래 4절 참고 — 이 레포가 이미 3100 을 쓴다).
- 설치 방식: 48 GB 머신이라 자원은 문제 아님. Docker 는 Docker Desktop(또는 colima) VM 상주 + `host.docker.internal` 로 Postgres 접근 + 바인드 마운트의 파일 감시 문제(아래 3절)가 생겨 **Homebrew 가 우세**. 단 `brew services` 는 자체 plist(`~/Library/LaunchAgents/homebrew.mxcl.grafana.plist`)를 쓰므로, `ops/salt.sh` 의 launchd 이름 표와 통일하려면 Homebrew 바이너리를 레포 소유 plist(`com.salt.grafana`)로 띄우고 `--config` 를 레포 안 `ops/grafana/grafana.ini` 로 가리키는 편이 일관적이다(`brew services` 는 쓰지 않음).
- 비용: 라이선스 0원, 상주 메모리 수백 MB 수준(실측 필요), 디스크는 SQLite 내부 DB 수십 MB. `brew upgrade` 로 메이저(13→14) 업그레이드가 끌려올 수 있으니 `brew pin grafana` 를 권한다.
- 익명 Viewer + `127.0.0.1` 바인드 조합이면 외부 노출 없음. 관리자 비밀번호는 초기 `admin/admin` 그대로 두지 말고 `GF_SECURITY_ADMIN_PASSWORD` 로 지정(익명 Viewer 는 편집 불가이므로 대시보드 수정은 파일 프로비저닝으로만 하게 됨).

### Gaps
- Grafana 13.x 유휴 RSS 공식 수치는 찾지 못했다 — 설치 후 `ps -o rss` 로 실측 필요.
- Grafana 공식 라이선스 FAQ 의 "내부 사용 + 수정" 문구 원문은 확인 못 했다(무수정 로컬 사용이면 무관).
- Docker 이미지 기준 macOS 자원 비교 수치는 찾지 못했다.

## 2. PostgreSQL 데이터소스 — 읽기 전용 역할 · 타임존 · 매크로 · 캐시 · 성능

### Takeaway
전용 역할에 `SELECT` 만 주고, 역할 수준에서 `default_transaction_read_only=on`, `statement_timeout`, **`timezone='UTC'`** 를 걸고, 데이터소스 `maxOpenConns` 를 2~4로 낮춘다(기본 100 — 이 DB는 `max_connections=100` 중 67개가 이미 사용 중). OSS 에는 쿼리 캐싱이 없으므로 무거운 쿼리는 Postgres 쪽(물질화 뷰 · 요약 표)으로 줄여야 한다.

### Cited Findings
- 문서 권장 읽기 전용 사용자: `CREATE USER grafanareader WITH PASSWORD '...'; GRANT USAGE ON SCHEMA schema TO grafanareader; GRANT SELECT ON schema.table TO grafanareader;` — Grafana 는 쿼리 안전성을 검증하지 않으므로 SELECT 만 줄 것 — [PostgreSQL data source · Configure](https://grafana.com/docs/grafana/latest/datasources/postgres/configure/)
- 프로비저닝 YAML 예(플러그인 id `grafana-postgresql-datasource`, `type: postgres` 별칭 유지): `url: localhost:5432`, `user`, `secureJsonData.password`, `jsonData: database, sslmode('disable'|...), maxOpenConns: 100, maxIdleConns: 100, maxIdleConnsAuto: true, connMaxLifetime: 14400, postgresVersion: 1400(=14), timescaledb: false`. `timeInterval` 은 `$__interval` 하한(예 `1m`) — [Configure](https://grafana.com/docs/grafana/latest/datasources/postgres/configure/)
- 매크로: `$__time(col)` → `col AS "time"`; `$__timeFilter(col)` → `col BETWEEN '2020-07-13T20:19:09.254Z' AND '...'`(RFC3339Nano, `Z` 접미); `$__timeFrom()`/`$__timeTo()`; `$__timeGroup(col,'5m'[,0|NULL|previous])` → `floor(extract(epoch from col)/300)*300`; `$__timeGroupAlias`; `$__unixEpochFilter` 등; `$__interval`/`$__interval_ms`. SQL 주석 안 매크로는 확장 안 됨 — [Query editor](https://grafana.com/docs/grafana/latest/datasources/postgres/query-editor/)
- 시계열 형식은 `time` 열(SQL datetime 또는 epoch 초) 필수 · `time` 정렬 필수 · 문자열 열은 라벨(시리즈 분리). 테이블 형식은 임의 SQL. `timeend` 열이 있으면 행이 구간 — [Query editor](https://grafana.com/docs/grafana/latest/datasources/postgres/query-editor/)
- 서버 측 행 제한 `[dataproxy] row_limit` 기본 **1,000,000** — [Configure Grafana](https://grafana.com/docs/grafana/latest/setup-grafana/configure-grafana/); 초과분은 잘림, 좁은 범위 · 큰 `$__timeGroup` · `LIMIT` 로 줄이라고 권고 — [Query editor](https://grafana.com/docs/grafana/latest/datasources/postgres/query-editor/)
- **쿼리 캐싱은 Enterprise · Cloud 전용**("Available in Grafana Enterprise and Grafana Cloud"), 백엔드 in-memory/Redis/Memcached — [Query caching](https://grafana.com/docs/grafana/latest/enterprise/query-caching/)
- 알림 평가 `[unified_alerting] evaluation_timeout` 30s, `max_attempts` 3, `min_interval` 10s — [Configure Grafana](https://grafana.com/docs/grafana/latest/setup-grafana/configure-grafana/)
- 로컬 실측: `salt_db` `timezone=Asia/Seoul`, `max_connections=100`, 접속 67, 19 GB. done-checklist 기록: `price_history` 10GB 를 `GROUP BY`/`DISTINCT` 로 훑어 장중 504 발생(2026-11-17), 행마다 쓰기로 연결 풀 소진(장중 504) — 레포 `.claude/rules/done-checklist.md`

### Inferences
- **타임존 함정(중요)**: `$__timeFilter` 는 `'...Z'` 리터럴을 넣는다. 열이 `timestamp without time zone`(UTC 벽시계)이면 Postgres 는 비교 시 리터럴을 세션 `TimeZone`(이 DB 기본 Asia/Seoul) 기준 벽시계로 바꿔 **9시간 어긋난다**. 해결: `ALTER ROLE grafana_ro SET timezone = 'UTC';` — 그러면 리터럴의 UTC 벽시계와 열의 UTC 벽시계가 일치한다. 반대로 `timestamptz` 열이면 세션 타임존과 무관하게 정확. 대시보드 표시 타임존은 대시보드 설정 `timezone: "Asia/Seoul"`(또는 browser)로 따로 정한다. (Grafana 문서에 이 설명이 없어 Postgres 의 타임존 변환 규칙에서 추론 — 설치 후 경계값 한 건으로 실측 확인 권장.)
- 권장 역할 SQL(추론 · 표준 Postgres 문법):
  ```sql
  CREATE ROLE grafana_ro LOGIN PASSWORD '...' CONNECTION LIMIT 4;
  GRANT CONNECT ON DATABASE salt_db TO grafana_ro;
  GRANT USAGE ON SCHEMA public, forecast TO grafana_ro;
  GRANT SELECT ON ALL TABLES IN SCHEMA public, forecast TO grafana_ro;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public, forecast GRANT SELECT ON TABLES TO grafana_ro; -- 테이블 소유 역할로 실행해야 효과
  ALTER ROLE grafana_ro SET default_transaction_read_only = on;
  ALTER ROLE grafana_ro SET statement_timeout = '5s';
  ALTER ROLE grafana_ro SET idle_in_transaction_session_timeout = '10s';
  ALTER ROLE grafana_ro SET timezone = 'UTC';
  ```
  더 좁히려면 `monitor` 스키마에 뷰만 만들고 그 스키마에만 SELECT 를 준다(뷰 = 계약).
- 데이터소스 `maxOpenConns: 2~4`, `maxIdleConns: 2`, `maxIdleConnsAuto: false` 로 둔다 — 기본 100 은 이 DB 에서 장중 연결 고갈 위험(남은 33개).
- 대시보드 refresh 는 1m 이상, 패널 수 × refresh 빈도 = 쿼리 수. 15 수집기 × 패널 몇 개를 1분마다면 분당 수십 쿼리 — 각 쿼리가 "수집기별 최신 1행"(인덱스 LATERAL)이면 무해, `price_history` 집계면 위험. OSS 에 캐시가 없으므로 무거운 값은 수집기 쪽 요약 표(아래 4절 run ledger)나 물질화 뷰로 미리 만든다. Grafana 알림 규칙도 같은 쿼리를 따로 돈다(대시보드 안 열어도 상시 부하).

### Gaps
- Grafana 가 `timestamp without time zone` 반환 열을 UTC 로 해석하는지에 대한 공식 문구를 찾지 못했다(일반적으로 UTC 로 취급된다고 알려져 있으나 출처 미확보 — 실측 필요).
- 데이터소스 수준 쿼리 타임아웃 설정 키(`queryTimeout` 등)의 OSS 13.x 존재 여부는 확인 못 했다 — 역할의 `statement_timeout` 으로 대신.

## 3. 프로비저닝 · 대시보드 코드화 — YAML + JSON in git, SDK 선택

### Takeaway
모노레포에서 가장 가벼운 길은 **프로비저닝 YAML(데이터소스 · 대시보드 프로바이더 · 알림) + 대시보드 JSON 을 git 에 커밋**하고 `allowUiUpdates: false` 로 UI 편집을 막는 것. 생성 도구가 필요하면 Grafana 공식 **Foundation SDK(TypeScript, npm `@grafana/grafana-foundation-sdk`)** 가 이 레포(Node/TS)와 맞는다. Terraform · grafonnet(Jsonnet)은 새 툴체인이라 과하다.

### Cited Findings
- 디렉터리: `provisioning/datasources`, `provisioning/plugins`, `provisioning/dashboards`; 알림 프로비저닝은 별도 페이지. `[paths] provisioning` 로 위치 지정, 시작 시 적용 — [Provisioning](https://grafana.com/docs/grafana/latest/administration/provisioning/) · [Configure Grafana](https://grafana.com/docs/grafana/latest/setup-grafana/configure-grafana/)
- 대시보드 프로바이더 키: `name`, `orgId`, `folder`/`folderUid`, `type: file`, `disableDeletion`, `updateIntervalSeconds`, `allowUiUpdates`, `options.path`, `options.foldersFromFilesStructure`(4단계까지) — [Provisioning](https://grafana.com/docs/grafana/latest/administration/provisioning/)
- `allowUiUpdates: true` 면 UI 저장은 DB 로만 가고 파일엔 안 돌아감; false 면 "Cannot save provisioned dashboard". 파일이 바뀌면 DB 판을 덮어씀(JSON `version` 무시). 파일 삭제 시 대시보드 삭제(`disableDeletion` 제외). UI 변경은 "Save JSON to file" 로 내보내 커밋(내보낼 때 `id` 제거) — [Provisioning](https://grafana.com/docs/grafana/latest/administration/provisioning/)
- `updateIntervalSeconds ≤ 10` 이면 파일시스템 감시 이벤트에 의존 — 일부 Docker 바인드 마운트 · 네트워크 FS 는 이벤트가 안 와서 10 초과로 폴링 강제 필요 — [Provisioning](https://grafana.com/docs/grafana/latest/administration/provisioning/)
- 데이터소스 YAML 에 `uid` 고정 가능, 환경변수 `$VAR`/`${VAR}` 보간(값에만, 대시보드 JSON 안에선 쓰지 말 것), 비밀번호는 `secureJsonData`. `$` 포함 값은 `$$` 이스케이프 — [Provisioning](https://grafana.com/docs/grafana/latest/administration/provisioning/)
- Foundation SDK: 강타입 빌더 패턴, IDE 자동완성, 결과물은 대시보드 JSON → API · CLI · Git Sync 로 업로드 또는 파일로. npm `@grafana/grafana-foundation-sdk` — [Foundation SDK docs](https://grafana.com/docs/grafana/latest/as-code/foundation-sdk/)

### Inferences
- 권장 레이아웃(추론): `ops/grafana/grafana.ini`, `ops/grafana/provisioning/{datasources/salt.yaml, dashboards/provider.yaml, alerting/*.yaml}`, `ops/grafana/dashboards/collectors.json`. `grafana.ini` 의 `[paths] provisioning = <repo>/ops/grafana/provisioning`. 데이터소스 비밀번호는 `${SALT_GRAFANA_RO_PASSWORD}` 로 보간하고 plist 의 `EnvironmentVariables` 나 git 밖 파일에서 공급.
- JSON 리뷰 가능성: 내보낸 JSON 은 패널 `gridPos` · `id` · `pluginVersion` 잡음이 크다. 대시보드 15~20 패널 1~2장 규모면 손 JSON + `jq -S` 정렬 정도로 충분하고, 패널이 반복적(수집기 15개 × 같은 패널)이면 Foundation SDK 로 TS 스크립트 하나(`ops/grafana/build.ts`)에서 생성 → JSON 커밋(생성물과 원본 둘 다 커밋, 원본-생성물 일치 테스트 — done-checklist 의 "원본(토큰)과 생성물이 갈라짐" 사례와 같은 패턴).
- `allowUiUpdates: false` + 익명 Viewer 로 "UI 에서 고쳐 놓고 커밋 안 함" 사고를 원천 차단.

### Gaps
- grafonnet 의 2026년 현재 유지 상태 · Terraform provider 최신 버전은 이번 조사에서 확인하지 않았다(검색 결과에 비교 자료 없음).

## 4. 로그로만 아는 신호 — Loki + Alloy vs Postgres run-ledger 표

### Takeaway
1인 운영 · 로컬 1대에선 **수집기가 회차마다 Postgres 에 한 행(run ledger)을 쓰는 쪽이 훨씬 단순**하다. Loki(3.7.11) + Alloy(1.22.0)는 데몬 2개 추가 · 포트(Loki 기본 3100 은 이미 사용 중) · 보존 설정 · LogQL 학습이 필요하고, 결국 "로그 줄 패턴 파싱"이라 로그 형식이 바뀌면 조용히 깨진다. 다만 run ledger 는 서비스 코드(`salt-server`, `salt-forecast`) 변경이라 그 REQ 범위가 필요하다.

### Cited Findings
- Homebrew 버전: `loki` 3.7.11, `grafana-alloy` 1.22.0(bottled) — 로컬 실측 `brew info loki`, `brew info grafana-alloy`
- Alloy 로 로컬 파일을 Loki 로 보내는 구성: `local.file_match`(glob) → `loki.source.file`(`tail_from_end` 옵션) → `loki.write`. macOS Homebrew 설정 파일 `$(brew --prefix)/etc/alloy/config.alloy`, 변경 후 `brew services restart` — [Alloy: Send logs to Loki](https://grafana.com/docs/alloy/latest/tutorials/send-logs-to-loki/) · [Monitor logs from file (v1.22)](https://grafana.com/docs/alloy/v1.22/monitor/monitor-logs-from-file/)
- Loki 도 AGPLv3 — [Grafana blog](https://grafana.com/blog/2021/04/20/grafana-loki-tempo-relicensing-to-agplv3)
- 로그 소실 실측: `salt-server.log` 가 11-20 에서 멈추고 `.log.1` 이 재기동마다 새로 시작, 11-20~12-02 서버 로그 없음 — 레포 `requirements/specs/to-do/OPS-006-backfill-monitor-app.md` Background

### Inferences
- run ledger 최소 스키마(추론): `ops.collector_run(id bigserial, collector text, started_at timestamptz, finished_at timestamptz, status text check (status in ('ok','empty','error','skipped')), rows_new int, position text, remaining bigint, message text)` + `(collector, started_at desc)` 인덱스. Grafana 쪽은 State timeline(status) · Stat(마지막 회차 경과) · Table(수집기별 최신 1행) 으로 바로 그린다. 같은 표를 자체 앱도 그대로 읽는다 — **run ledger 는 Grafana/자체 앱 어느 쪽을 택해도 이득**이고 OPS-006 FR-9 가 Notes 로 미뤄 둔 "근본 해결"과 같다.
- 쓰기 비용: 회차당 1행 × 15 수집기 × 분당 1회 ≈ 하루 2만 행, 보존 30일 삭제 잡으로 충분. 장중 DB 부하 교훈(행마다 쓰기 금지)에 걸리지 않는 규모.
- Loki 를 넣을 가치가 있는 경우: "에러 로그 원문 검색"이 자주 필요할 때. 그것도 `rg ~/Library/Logs` 로 대체 가능.

### Gaps
- Loki/Alloy 의 macOS 상주 메모리 실측치는 찾지 못했다.

## 5. Grafana Alerting(OSS) — 로컬 알림 수단 · No Data/Error 처리

### Takeaway
OSS 에 Unified Alerting 이 기본 켜져 있고 Email · Slack · Discord · Telegram · Webhook · Pushover · MQTT 등 23종 contact point 가 있다. macOS 알림센터 직송은 없으므로 Webhook → 로컬 작은 수신기(`osascript`/`terminal-notifier`) 또는 Telegram/Discord 가 현실적. "수집기가 조용함"은 No Data 상태 처리를 의도적으로 설계해야 잡힌다.

### Cited Findings
- contact point 통합 23종: Alertmanager, AWS SNS, Cisco Webex Teams, DingDing, Discord, Email, Google Chat, Grafana IRM, Kafka REST Proxy, Jira, Line, Microsoft Teams, MQTT, Opsgenie, PagerDuty, Pushover, Sensu Go, Slack, Telegram, Threema Gateway, VictorOps, Webhook, WeCom(ntfy 없음) — [Manage contact points](https://grafana.com/docs/grafana/latest/alerting/configure-notifications/manage-contact-points/)
- `[unified_alerting] enabled`/`execute_alerts` 기본 true — [Configure Grafana](https://grafana.com/docs/grafana/latest/setup-grafana/configure-grafana/)
- No Data = 쿼리 성공 · 데이터 없음, Error = 실패(타임아웃 30s · 3회 시도). 처리 옵션: No Data 상태(기본) · Error 상태(기본) · Alerting · Normal · Keep last state. 둘 다 Pending 을 거침(pending 0 이면 즉시). 진입 시 별도 알림 `DatasourceNoData` · `DatasourceError`(라벨 `alertname`, `datasource_uid`, `rulename`) 생성 — 원 규칙의 silence · 정책이 안 걸릴 수 있음. 권장: `alertname=DatasourceError` 정책을 `datasource_uid` 로 그룹 — [No Data and Error states](https://grafana.com/docs/grafana/latest/alerting/fundamentals/alert-rule-evaluation/nodata-and-error-states/)

### Inferences
- "조용한 수집기" 감지는 No Data 에 기대지 말고 쿼리가 항상 값을 내도록 짠다: `SELECT collector, extract(epoch from now() - max(finished_at)) AS age_s FROM ... GROUP BY collector` → 임계(수집기별 기대 주기 × 2) 초과 시 Alerting. 수집기별 임계 · **장 시간 대기 창(국내 08:30~16:00 백필 쉼, 주말, 맥 수면)** 을 Grafana 규칙에 넣으려면 SQL 안에 시간표 표(`ops.collector_schedule`)를 조인하거나 Grafana mute timing(요일 · 시각)을 써야 한다 — 한국 휴장일 달력은 SQL 표로만 가능. 이것이 자체 앱 대비 가장 번거로운 지점.
- 맥 수면 중엔 Grafana 도 자므로 알림이 깨어난 뒤 몰려온다(Keep last state + pending 으로 완화).
- 알림 규칙도 `provisioning/alerting/*.yaml` 로 코드화 가능(별도 문서 "Provision Grafana Alerting resources") — 형식 세부는 이번에 확인하지 않음.

### Gaps
- 알림 프로비저닝 YAML 형식 원문, Webhook 페이로드 형식은 이번 조사에서 가져오지 못했다.

## 6. 수집기 감시에 맞는 OSS 패널

### Takeaway
State timeline(수집기별 회차 상태 띠), Status history(수집기 × 시간 격자), Stat(마지막 회차 경과 · 멈춤 개수), Table(셀 색 · 데이터 링크)이 OSS 기본 패널로 다 있다 — 이 용도엔 플러그인 불필요.

### Cited Findings
- 테이블 형식 쿼리는 임의 열을 표로, `time`+`timeend` 는 구간 행 — State timeline/Status history 의 입력으로 적합 — [Query editor](https://grafana.com/docs/grafana/latest/datasources/postgres/query-editor/)

### Inferences
- 패널 존재 자체는 Grafana 기본 패널 목록에 있는 것으로 알려져 있으나 이번 조사에서 개별 문서 URL 을 확인하지 않았다(Gaps 참조). 권장 대시보드 1장: 상단 Stat 4개(진행·대기·멈춤·끝 개수), 중단 Table(수집기별 최신 회차 · 경과 · 남음 · ETA, 셀 색 임계), 하단 State timeline(최근 24h 수집기별 ok/empty/error), 백필별 time series(위치 추이 7일).
- ETA · "회차는 도는데 위치가 그대로면 멈춤"(OPS-006 FR-4) 같은 판정은 Grafana 패널 기능이 아니라 **SQL 로 써야** 한다(윈도 함수로 24h 속도 → 남은 양/속도). 가능은 하지만 SQL 이 길어지고 테스트 하기 어렵다.

### Gaps
- State timeline · Status history · Table cell coloring · data links 각 패널 문서 URL 을 이번 조사 예산 안에서 가져오지 못했다 — https://grafana.com/docs/grafana/latest/panels-visualizations/visualizations/ 에서 확인 필요.

## 7. 자체 앱(Node http + 정적 HTML + pg)과 중간 대안

### Takeaway
자체 앱은 데몬 1개(Node, 이미 레포 툴체인)로 도메인 판정(장 시간 대기 창 · 휴장일 · 백필 ETA · "헛돌기" 감지 · 한국어 UI)을 **테스트 가능한 코드**로 둘 수 있다. 잃는 것은 시간 범위 선택기 · 범용 패널 · 내장 알림. 중간 대안 중 Metabase/Superset 은 무겁고 BI 용, Uptime Kuma/Healthchecks 는 "핑이 왔나"만 봐서 백필 진행률을 못 그린다.

### Cited Findings
- Metabase: Java 21+, **RAM 최소 2 GB(4 GB+ 권장)**, JVM 기본 힙 = 머신 RAM 1/4, `-Xmx` 로 지정 — [Metabase troubleshooting: memory and JVM](https://www.metabase.com/docs/latest/troubleshooting-guide/running)
- Uptime Kuma 는 능동 폴러(HTTP/TCP/DNS/ping, 상태 페이지), Push 모니터는 주기 안에 HTTP 핑이 없으면 down — 하트비트 간격만, cron 식 없음, 안정된 REST API 없음(경쟁사 블로그 주장이라 검증 필요). Healthchecks 는 수동형(작업이 끝나면 핑), cron 식 · grace period · 핑 로그. 둘 다 감시 대상과 같은 서버에서 돌면 서버가 죽을 때 알림도 죽는다 — [selfhosting.sh 비교](https://selfhosting-sh.pages.dev/compare/uptime-kuma-vs-healthchecks/) · [openalternative 비교](https://openalternative.co/compare/healthchecks/vs/uptime-kuma) · [CronPeek blog(경쟁사)](https://cronpeek.web.app/blog/cronpeek-vs-uptime-kuma-cron-monitoring.html)
- 같은 종류 결함 실측: 국내 제목 1년 백필이 11-20 부터 위치 고정 · 매분 "새 0건"으로 12일 헛돌았다 — 레포 `OPS-006` Background · `SRV-REQ-065`

### Inferences
- **노력 추정(추론)**: OPS-006 FR 기준 Node 내장 `http` + `pg` + 정적 HTML/CSS + 소량 JS, 목록 파일(백필 9 + 수집기 15) · SQL 파일 · 판정 함수 · 경계 표 테스트 · launchd plist · `salt.sh` 연동 — 1인 2~4일. 추이 그래프는 인라인 SVG 스파크라인(라이브러리 없이 1~2시간). Grafana 경로도 설치 · 역할 · 프로비저닝 · 대시보드 · 알림 규칙 · 시간표 SQL 로 1.5~3일이라 **초기 비용 차이는 작다**. 차이는 유지보수: Grafana 는 판정 로직이 대시보드 JSON 안 SQL 문자열에 흩어지고(테스트 불가), 자체 앱은 판정이 TS 함수 + 테스트(done-checklist "기계가 센다" 원칙과 맞음).
- 자체 앱이 잃는 것: 임의 시간 범위 확대 · 패널 드래그 · 즉석 탐색(Explore), 내장 알림 라우팅(→ macOS `osascript -e 'display notification'` 한 줄이나 Telegram 봇 fetch 로 대체 가능, 수십 줄).
- 자체 앱이 얻는 것: 대기 창 · 한국 휴장일 · ETA(대기 창 제외 속도) · "회차는 도는데 위치 고정 = 멈춤" 같은 도메인 판정을 단위 테스트; 한국어 UI; 서비스 DB 에 쓰지 않는 이력(OPS-006 FR-6); `ops/salt.sh status` 와 같은 판정 함수를 CLI 에도 재사용; 데몬 수 +1(Grafana 도 +1 — 동일), AGPL 고려 없음.
- 중간 대안 판정:
  - **Metabase** — 2~4 GB JVM 상주, BI 질문 · 대시보드용. 상태 판정 · 알림(OSS 에서 제한적)에 부적합. ✗
  - **Apache Superset** — Python · Redis · 메타 DB · Celery 구성이 기본이라 로컬 1인 감시엔 과함(이번 조사에서 공식 문서 확인 안 함 — 일반 지식). ✗
  - **Uptime Kuma** — "launchd 프로세스가 살아 있나/HTTP 헬스" 와 Push 하트비트엔 좋지만 진행률 · ETA 불가, 자체 SQLite 에 상태. 수집기 하트비트만 원하면 △
  - **Healthchecks(self-hosted)** — cron 식 · grace 로 "회차가 왔나"는 가장 정확하나 Django + DB 를 하나 더 띄움, 진행률 불가. △
  - **Evidence.dev** — SQL + Markdown 으로 정적 리포트 생성. 빌드형이라 1분 갱신 · 알림이 약하다(이번 조사에서 공식 문서 확인 안 함). ✗

### Gaps
- Superset · Evidence.dev 의 2026 현재 자원 · 기능은 공식 문서로 확인하지 못했다(위 판정은 일반 지식 기반, 출처 없음 — 보고서에서 약하게 다룰 것).
- Uptime Kuma 2.x 의 REST API 현황 공식 확인 못 함.

## 8. 이 경우의 권고와 위험

### Takeaway
**권고: 자체 앱(OPS-006 방향 유지) + run-ledger 표를 공통 바닥으로.** 핵심 요구가 "백필 진행률 · ETA · 장 시간 대기 창 · 헛돌기 감지 · 한국어"라는 도메인 판정이고, 이 레포는 판정을 테스트로 고정하는 문화(`DEV-001`)라 판정이 Grafana JSON 의 SQL 문자열에 흩어지는 것이 가장 큰 비용이다. Grafana 는 "범용 시계열 탐색 · 다채널 알림"이 필요해질 때 같은 run-ledger 와 읽기 전용 역할 위에 나중에 얹을 수 있다(되돌리기 비용 낮음).

### Cited Findings
- OPS-006 초안이 이미 자체 앱 · 포트 4090 · `127.0.0.1` · 읽기 전용 트랜잭션 · 5초 상한 · 서버 판정 · 대기 창 · ETA 를 FR 로 정했다 — 레포 `requirements/specs/to-do/OPS-006-backfill-monitor-app.md`
- Grafana OSS 엔 쿼리 캐시가 없고(Enterprise/Cloud 전용) 데이터소스 기본 `maxOpenConns` 100 — [Query caching](https://grafana.com/docs/grafana/latest/enterprise/query-caching/) · [Configure](https://grafana.com/docs/grafana/latest/datasources/postgres/configure/)
- No Data/Error 는 별도 `DatasourceNoData`/`DatasourceError` 알림을 만들고 원 규칙의 silence 가 안 걸릴 수 있다 — [No Data and Error states](https://grafana.com/docs/grafana/latest/alerting/fundamentals/alert-rule-evaluation/nodata-and-error-states/)

### Inferences
- **Grafana 를 택한다면의 구체 구성(요구사항용)**:
  1. `brew install grafana && brew pin grafana`(13.3.2). `brew services` 대신 레포 소유 plist `com.salt.grafana` 로 `/opt/homebrew/opt/grafana/bin/grafana server --config <repo>/ops/grafana/grafana.ini --homepath /opt/homebrew/opt/grafana/share/grafana` 실행, `ops/salt.sh` 이름 표에 추가
  2. `grafana.ini`: `[server] http_addr=127.0.0.1, http_port=3300`; `[auth.anonymous] enabled=true, org_role=Viewer, hide_version=true`; `[security] admin_password=$__env{...}` 또는 `GF_SECURITY_ADMIN_PASSWORD`; `[analytics] reporting_enabled=false, check_for_updates=false`; `[paths] provisioning=<repo>/ops/grafana/provisioning, data=~/Library/Application Support/salt-grafana`; `[dataproxy] row_limit=100000`
  3. 2절의 `grafana_ro` 역할(SELECT · read_only · `statement_timeout 5s` · **`timezone UTC`** · `CONNECTION LIMIT 4`), 데이터소스 YAML `uid: salt-pg`, `maxOpenConns: 3`, `postgresVersion: 1400`, `sslmode: disable`, `timeInterval: 1m`
  4. 대시보드 프로바이더 `allowUiUpdates: false`, `updateIntervalSeconds: 30`, JSON 커밋(반복 패널이면 Foundation SDK 생성)
  5. 알림: Telegram 또는 Webhook → 로컬 `osascript` 수신기; 규칙은 "경과 > 기대 주기 × 2" 형태로 항상 값이 나오게, No Data → Alerting, Error → Error + `DatasourceError` 정책; 국내 장 시간 · 주말은 mute timing, 휴장일은 SQL 표
  6. 비용: 0원 · 상주 수백 MB · 데몬 +1 · 초기 1.5~3일
- **자체 앱을 택할 때 Grafana 에서 빌려 올 것**: 읽기 전용 역할 설정(같음), 역할 `timezone UTC` 함정 처리, 연결 수 상한(풀 2~3), 무거운 쿼리 10분 캐시(OPS-006 FR-10 — Grafana OSS 엔 없는 기능을 자체 앱은 가짐).
- **위험**
  - 자체 앱: 범위 팽창(차트 · 시간 범위 · 알림을 계속 붙이다 작은 Grafana 를 재발명) → FR 에 "임의 시간 범위 · 사용자 정의 패널은 하지 않는다"를 명시. 모니터 자체가 죽으면 아무도 모름 → `ops/salt.sh status` 에 모니터 생존 한 줄(OPS-006 FR-8 에 있음).
  - Grafana: 판정 SQL 이 JSON 에 숨어 테스트 · 리뷰 불가, 장 시간 · 휴장일을 SQL/mute timing 두 곳에 나눠 적음, `brew upgrade` 로 메이저 변경, 기본 `maxOpenConns 100` · 세션 타임존 Asia/Seoul 을 놓치면 장중 DB 영향 · 9시간 어긋남.
  - 공통: 로그로만 아는 백필(B3 · B4)은 어느 쪽이든 로그 파싱이 깨지기 쉽다 → run-ledger 표(서버 · 예측 코드 변경, 별도 REQ)가 근본 해결. 맥 수면 중엔 감시도 잔다.

### Gaps
- 위 노력 추정(일수)은 출처 없는 추정치다.
- Grafana 13.x 를 이 머신에서 실제로 띄운 RSS · CPU, `grafana_ro` 타임존 경계 동작은 설치 후 실측으로 닫아야 한다.
