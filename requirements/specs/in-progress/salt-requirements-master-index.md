# SALT 요구사항 마스터 인덱스 — 조직이 이것만 보고 다 만들 수 있게

Created: 2026-09-09
Status: In Progress
선행 결정: `requirements/decisions/ADR-001-microfrontend-replacement.md`
제품 정의: `requirements/specs/in-progress/salt-solo-rebuild-global-plan.md`

> **정정 2026-11-06 (서버 S3a, 루트 `requirements/specs/done/MONEY-S3a-identity-shell-slice.md`)** — 온보딩 3스텝(초대 → 첫 보유 기록/계좌 → 적립·목표)과 그 계약(`/api/onboarding/status` · `/api/app/onboarding/status` · 단계 키 `link_account` · `first_holding` · `set_plan` · 건너뛰기)은 **은퇴**했다. 온보딩은 도메인 선택(모으기 · 쓰는 돈 · 투자) → 고른 도메인 첫 기록 하나 → 끝(`FEATURE-015` FR-1 · `SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4). 아래 본문의 해당 줄은 그 자리에 줄을 그었다.

## 0. 이 문서가 하는 일

기능 기획(PM)은 `pm/requirements/specs/**`에 있다. **이 문서는 그 기획을 영역별 실행 문서로 분해한 지도**다. 각 셀이 실제 파일 하나이고, 담당자는 자기 셀만 읽어도 착수할 수 있다.

### F004 · F008 확장 조사 (2026-09-24)

- [AI 투자 심층 조사](../../reports/feature-audits/2026-09-24-ai-investment-deep-research.md): 현재 네 기능의 코드 진단 12건, 투자 연구·데이터 출처, 기존 테스트 255개 및 별도 재현 결과.
- [외부 웹 심층 조사](../../reports/feature-audits/2026-09-24-external-investment-research.md): 논문 철회·장기 성과 검증, 주식/코인 분석, 공식 투자 도구 8종 비교, 기능 10개와 데이터 요구사항.
- [AI 투자 워크벤치 설계](ai-investment-workbench-design.md): 근거 연결 리서치·포트폴리오 위험·비용 후 성과·판단 기록의 기능/계약/수용 기준. **제안·미구현**이며 기존 REQ 완료 상태나 ADR을 변경하지 않는다.
- [1인 펀드매니저 코치 딥리서치](../../reports/research/2026-09-24-fund-manager-coach.md): 잃는 사람 · 버는 사람의 증거(행동 · 사이징 · 사전 약속), 크립토 신호 근거 · 우선순위 10, LLM 실효성, 한국 규제 선(개별성), 기능 20개 · 슬라이스 순서 제안. **제안 · 미구현.**

## 1. 문서 축 — 기능 × 영역 × 종류

### 기능 (9)

| 코드 | 기능 | PM 기획서 |
|---|---|---|
| **F000** | 정리·편집 (죽은 코드 제거 · 자산군 확장 · 초대제 · 기존 화면 수리) | `FEATURE-000-realtime-quote-table-feature.md` |
| ~~**F001**~~ | ~~개입 청구서 (반사실 3트랙 · 거래별 귀속 · 원장 import)~~ — **폐기 2026-09-21 (`ADR-002`)** | 삭제됨 |
| ~~**F002**~~ | ~~세금 마감 콕핏 (자산군 3종 · 손실수확 솔버 · 환율 함정 · 스텝업)~~ — **폐기 2026-09-21 (`ADR-002`)** | 삭제됨 |
| **F003** | 밸류에이션 밴드 적립 (MVRV Z · CAPE · 김프 · 실패 이력) | `FEATURE-003-monthly-accumulation-amount-feature.md` |
| **F004** | AI 코치 추천 (3종 세트 게이트 · 성적표 · 익절 플랜 · preflight) | `FEATURE-004-market-preview-coach-feature.md` |
| **F006** | 코치 대화 & 3탭 IA (대화가 제품의 핵심 · PC MovableGrid) | `FEATURE-006-coach-conversation-ia-feature.md` |
| ~~**F007**~~ | ~~모바일 앱 (React Native · iOS+Android · 푸시 · 번들 MFE)~~ **폐기 2026-11-20 `ADR-012`** — 문서 삭제, F019 가 대체 | ~~`FEATURE-007-mobile-app.md`~~ |
| **F008** | AI 전망 · 인텔리전스 (파이프라인 → 온톨로지 → 에이전트 · 확률 구간 · 채점 · 소유자 전용) — 2026-09-23 `ADR-003` · `ADR-004` | `FEATURE-008-forecast-scoring-feature.md` |
| **F009** | 1인 펀드매니저 코치 (IPS · 리스크 예산 · 사이즈 계산 · 계획 기록 · 준수율 · 행동 미러 · 월간 복기) — 2026-09-24. 통제 · 차단 없음, 수동 입력 전제 | `FEATURE-009-behavior-risk-budget-feature.md` |
| **F011** | 국내 주식 시세 · 분석 연동 (한국투자증권 Open API — 조회 TR 만 · 시세 · 일봉 · 5분봉 누적 · 자산군 분리 채점 · 장 상태 표시) — 2026-09-27 기획, **in-progress** — 2026-10-07 슬라이스 0 · 1(서버 · DB · 실시간) 완료 · 2026-10-08 슬라이스 2(BFF) · 3(화면 — 자산군 탭, 코인과 같은 화면) · 3b(거래 기록 · 보유 평가) · 4(코치 — 자산군 분리 판단 · 리스크 예산 · 사이즈 · 계획 연결) · 5(전망 배치 — 거래일 격자 · 국내 주식 풀, 화면 없음) · 5b(서버 전망 읽기 · 국내 σ, 실력 감사로 화면 보류) 완료 · 2026-10-09 ~ 12 5c P0 · P1 · P2 — 2026-10-12 P2 척도 도전자(`kr-scale@1`)가 1 · 2주 풀링 통과 → 챔피언 교체 · 2026-10-20 P3 `kr-scale@2` 범위 HAR 4기간(선택 보정 · 앞 창) → 챔피언 교체, 국내 4기간 카드 자격 · 2026-10-23 5d 화면(상세 "자세히 — 변동 범위", 소유자만) 완료 · 5e 상태 억제(정리매매 · 정지 · 관리 · 경고/위험 → 상태 문구) 완료 · 5f 수정주가 재작성 · 원천 끊김 완료, 다음 상폐 평가 · 7 나머지 기능 국내 파라미터 · 6 시간외(후순위) | `FEATURE-011-kr-stock-kis-failure-safety.md` |
| **F012** | 저축 목표 (양방향 계산 · 도달 구간 + 적중 이력 · 목표 저울 · 모으는 재미) — 2026-10-30 돈 관리 앱 재정의 | `FEATURE-012-savings-goal-calculator.md` |
| **F013** | 가계부 `household` (3초 입력 · 결제 문자 붙여넣기 · 막지 않는 봉투 예산 · 월말 착지 구간 · 목표 시계) — 2026-10-30 | `FEATURE-013-household-expense-input-feature.md` |
| **F014** | 금융 팁 (공적 제도 설명만 · 유효기한 · 때맞춘 한 줄 · 제도 파라미터 표의 주인) — 2026-10-30, 법무 확인 전 공개 금지 | `FEATURE-014-money-tips-publish-expiry.md` |
| **F015** | 셸 — 홈 요약 카드 · 도메인 선택 온보딩 · 내 데이터 · 4탭 IA(홈 · 저축 · 가계부 · 투자) — 2026-10-30 | `FEATURE-015-shell-onboarding-feature.md` |
| **F016** | 오늘 왜 움직였나 — 등락 분해 · 같은 날 사실 · 근거 인용 한 줄 · 시장 상태 태그(서킷브레이커 · 사이드카 · VI) · 국내 뉴스(제목) · 장중 수급 — 2026-11-06, **투자 동결 위 사용자 요청** · `ADR-009` | `FEATURE-016-why-moved-decomposition-feature.md` |
| **F019** | 휴대폰 PWA — 같은 origin `/m/*` 전용 zone(표면 zone 하나 · 화면은 `domain-*` `mobile` 진입점) · 매니페스트 · 서비스 워커 · 데스크톱 → `/m` 이동 · 오프라인 마지막 화면 · 웹 푸시 — 2026-11-20 · `ADR-012`(RN 폐기) | `FEATURE-019-mobile-pwa-install-login.md` |
| **F018** | 로그인 없이 시세 보기 — 게스트 토큰(서버 발급 · 30분 · httpOnly) · 시장 데이터 전부 공개(국내 포함) · ★ · 포트폴리오 · 거래 · AI 는 로그인(유리막) · 전망은 소유자 — 2026-11-10, **투자 동결 위 사용자 요청** · `ADR-011`(`FEATURE-011` §정책 뒤집음) | `FEATURE-018-public-market-guest-feature.md` |
| **F017** | AI 코치 — 잘 사고 잘 팔기: 늘 보이는 판단 · 해설(4단) · 사기/팔기 점검 · 단타 방향 확률(변동 범위 자리) · 측정 태그 — 2026-11-09 · **개정 2026-11-10** · **v2 같은 날 밤**(맨 위 쉬운 한 줄 + 점검 주인공 · 판단 막지 않고 3종 늘 · 등급 · 국내 단타 · 수집 기본기), **투자 동결 위 사용자 요청** · `ADR-010`(채택 · v2 개정) · `ADR-009` 개정 | `FEATURE-017-stock-detail-coach-panel-feature.md` |

> **2026-10-30 투자 동결** — 투자 기능(F000 투자 FR · F003 · F004 · F006 · F008 · F009 · F010 · F011)은 지금 기획된 것까지만 만든다. 새 투자 FR 추가 0. 남은 목록은 `pm/docs/2026-10-30-money-domains-spec.html` "투자 — 동결 범위". 전 영역 계획은 `requirements/specs/to-do/MONEY-domains-global-plan.md`.

> F005는 결번이다. `FEATURE-005-home-briefing-screen-feature.md`의 5탭 IA는 2026-09-09 결정(탭 축소·대화 중심)으로 **F006이 대체**한다. 홈 블록 요구사항만 F006으로 흡수한다.

### 영역 (5)

| 코드 | 영역 | 경로 | 방법론 |
|---|---|---|---|
| `DB` | 데이터베이스 | `salt-server/prisma/**` | Prisma + PostgreSQL |
| `SRV` | 서버 | `salt-server/src/**` | **DDD (컨텍스트 우선)** |
| `BFF` | BFF | `bff/src/**` | 레이어드 + SSE |
| `FE` | 웹 | `salt-microFe/apps/web`, `apps/web-tax` → 2026-10-30 `ADR-005`: 셸 `apps/web` + 도메인 zone `apps/web-{investment,savings,household,tips}` · 화면 코드 `packages/domain-*`, `web-tax` 삭제 | **FSD** + App Router + Multi-Zones |
| ~~`RN`~~ | ~~모바일 · `salt-microFe/apps/mobile`~~ | **폐기 2026-11-20 `ADR-012`** — 휴대폰은 `FE` 의 PWA zone `apps/web-mobile`(`/m/*`) | — |
| `FC` | 예측 · 데이터 파이프라인 | `salt-forecast/**` | Python 배치 · `import-linter` 층 · DB 스키마 계약 (`ADR-004`) |

### 종류 (4) — 영역마다 같은 자리를 채운다

| 자리 | DB | SRV | BFF | FE | RN |
|---|---|---|---|---|---|
| **형태** | `SCHEMA` 모델·컬럼·인덱스 | `DATA` 컨텍스트·모듈·워커·외부연동 | `UPSTREAM` 서버 호출 계약 | `UI` 화면·컴포넌트·상태·접근성 | `UI` 화면·네이티브·접근성 |
| **기능** | `FUNC` 제약·불변식·정책 | `FUNC` 도메인 로직·엔진 | `FUNC` 조립·격리·폴백 | `FUNC` 기능 규칙·클라이언트 로직 | `FUNC` 기능 규칙·오프라인 |
| **인터페이스** | `MIGRATION` 백필·롤백 | `API` REST 계약 | `API` 프론트 대면 계약 | `API` BFF 호출 계약·훅 | `API` BFF 호출·번들 로딩 |
| **성능** | `PERF` | `PERF` | `PERF` | `PERF` | `PERF` |

## 2. 전체 문서 지도 (145개 · 전부 작성 완료)

번호는 영역 안에서 연속이다. 기존 완료 REQ와 겹치지 않게 시작 번호를 잡았다: `DB` 001부터, `SRV` 006부터(001~005 done), `BFF` 006부터(001~005 done), `FE` 010부터(001~004 done, **005·006은 `feature/repo-ui-component` 브랜치에 done**), `RN` 001부터.

### 아키텍처 전환 (기능 무관 · 최우선)

| ID | 문서 | 내용 |
|---|---|---|
| `FE-REQ-007` | MFE 교체 | `nextjs-mf` 제거 → Multi-Zones 2 zone. 3앱 → `apps/web` + ~~`apps/web-tax`~~(**정정 2026-11-02** — 삭제, zone = 도메인 5 `FE-REQ-052`) |
| `FE-REQ-008` | App Router + 스트리밍 SSR | 라우팅 이관, RSC 경계, Suspense 스트리밍, SSE와 비교 측정 |
| `FE-REQ-009` | FSD 전환 | 레이어 5 + 슬라이스 레지스트리 + layer-check 훅 + `packages/tokens`·`core` 추출 |
| `SRV-REQ-006` | DDD 전환 | 컨텍스트 우선 4층. 현재 `modules/*` → `{context}/{domain,application,infrastructure,presentation}` |
| `SRV-REQ-007` | 서버 정리 (삭제·동면) | 삭제 5건 · 동면 4건 · 410 Gone. **grep 근거 첨부** |
| `BFF-REQ-006` | 레이어 정리 + SSE 기반 | route/controller/service 경계 재정의, 스트리밍 송신 |
| ~~`RN-REQ-001`~~ | ~~RN 앱 신설~~ | ~~`apps/mobile`, Expo prebuild, iOS+Android, FSD, `packages/ui-native`~~ — **삭제 2026-11-20 `ADR-012`** |
| ~~`RN-REQ-002`~~ | ~~RN 마이크로프론트엔드~~ | ~~Shared/Service 번들, ESBuild, CDN, 카나리~~ — **삭제 2026-11-20 `ADR-012`** |
| ~~`RN-REQ-003`~~ | ~~릴리스·스토어~~ | ~~코드 서명, TestFlight/Play 내부 테스트, OTA 정책, 버전 게이트~~ — **삭제 2026-11-20 `ADR-012`** |
| `FE-REQ-051` | 로고 | 소금 물방울(은회색 · 입체 + 단색) · "Salt" · 머리 로고 · zone 5 파비콘 — **done 2026-11-04** |
| `FE-REQ-052` | 도메인 zone (2026-10-30, `ADR-005`) | 규칙 개정 · 레지스트리 5 zone · lint 도메인 축 · `web-tax` 삭제 — **done 2026-11-02** |
| `FE-REQ-053` | 투자 zone 분리 | `domain-invest` + `apps/web-investment`, 동작 변경 0 |
| `FE-REQ-054` | 앱 내비게이션(F2) | `AppNavigation`(~~왼쪽 레일~~ 머리 글자 링크 — 2026-11-09 `FE-REQ-067` · 하단 탭 · 머리) · prerender · 문서 간 전환 · 설정 프리셋 — **done 2026-11-03** |
| ~~`RN-REQ-032`~~ | ~~모바일 도메인 정렬~~ | ~~번들 이름 · 4탭 · 네이티브/웹뷰 경계 · 기존 RN REQ 대체 블록~~ — **삭제 2026-11-20 `ADR-012`** |
| `SRV-REQ-043` | Kotlin 플랫폼 S0 (`ADR-006`) | Gradle 멀티모듈 · Spring Modulith · Compose · 규칙 Kotlin 판 — ~~**in-progress 2026-11-03**~~ **done 2026-11-03**(수용 기준 4/4 · FR-8 인스턴스 연결은 `SRV-REQ-049` S5 로) |
| `SRV-REQ-044` | 도메인 이벤트 | 아웃박스 · RabbitMQ · `contracts/events` · 멱등 구독 — **in-progress 2026-11-03**(서비스 스키마별 아웃박스 · 수용 기준 3/3, 13종은 단계마다) |
| `SRV-REQ-049` | 투자 서비스 이전 S4~S7 | portfolio · market(+수집 프로세스) · coach · Express 종료 — **in-progress 2026-11-26**(S4a 밴드 적립 → Kotlin portfolio, `MONEY-S4a-portfolio-plan-slice.md` · 옛 표 drop 적용) |
| `DB-REQ-036` | 서비스별 스키마 | 스키마 9 · 계정 · Flyway 주인 이전 · export 뷰 — **in-progress 2026-11-03**(계정 스크립트 · 주인 표 41 · 경계 참조 10, 이동은 S1~S6) |
| `BFF-REQ-045` | 스트랭글러 장치 | 라우팅 스위치 · 골든 JSON · 그림자 실행 · 이중 토큰 — **in-progress 2026-11-03**(수용 기준 3/3, 이중 토큰 S3 · 410 이전 S7) |
| `FC-REQ-025` | forecast 스키마 주인 (`ADR-007`) | DDL → `salt-forecast` · public 읽기 → export 뷰 |

### 기능 × 영역 × 종류

| 기능 | DB (SCHEMA/FUNC/MIGRATION/PERF) | SRV (FUNC/API/DATA/PERF) | BFF (FUNC/API/UPSTREAM/PERF) | FE (UI/FUNC/API/PERF) | RN (UI/FUNC/API/PERF) |
|---|---|---|---|---|---|
| **F000** | `DB-001` `DB-002` `DB-003` `DB-004` | `SRV-008` `SRV-009` `SRV-010` `SRV-011` | `BFF-007` `BFF-008` `BFF-009` `BFF-010` | `FE-010` `FE-011` `FE-012` `FE-013` | `RN-004` `RN-005` `RN-006` `RN-007` |
| ~~F001~~ | 결번 (`ADR-002`) | 결번 | 결번 | 결번 | 결번 |
| ~~F002~~ | 결번 (`ADR-002`) | 결번 | 결번 | 결번 | 결번 |
| **F003** | `DB-013` `DB-014` `DB-015` `DB-016` | `SRV-020` `SRV-021` `SRV-022` `SRV-023` | `BFF-019` `BFF-020` `BFF-021` `BFF-022` | `FE-022` `FE-023` `FE-024` `FE-025` | `RN-016` `RN-017` `RN-018` `RN-019` |
| **F004** | `DB-017` `DB-018` `DB-019` `DB-020` | `SRV-024` `SRV-025` `SRV-026` `SRV-027` | `BFF-023` `BFF-024` `BFF-025` `BFF-026` | `FE-026` `FE-027` `FE-028` `FE-029` `FE-034` | `RN-020` `RN-021` `RN-022` `RN-023` |
| **F006** | `DB-021` `DB-022` `DB-023` `DB-024` | `SRV-028` `SRV-029` `SRV-030` `SRV-031` | `BFF-027` `BFF-028` `BFF-029` `BFF-030` | `FE-030` `FE-031` `FE-032` `FE-033` | `RN-024` `RN-025` `RN-026` `RN-027` |
| ~~**F007**~~ (삭제 2026-11-20 `ADR-012`) | `DB-025` `DB-026` `DB-027` `DB-028` | `SRV-032` `SRV-033` `SRV-034` `SRV-035` | `BFF-031` `BFF-032` `BFF-033` `BFF-034` | `FE-043`(웹 좁은 화면 안내) | ~~`RN-028`~`031`~~ |
| **F012** | `DB-037` | `SRV-045` | `BFF-047` | `FE-056` | `RN-033` (+ FC `FC-024`) |
| **F013** | `DB-038` | `SRV-046` | `BFF-048` | `FE-057` | `RN-034` |
| **F014** | `DB-039` | `SRV-047` | `BFF-049` | `FE-058` | (웹뷰) |
| **F015** | `DB-040` | `SRV-048` | `BFF-046` | `FE-054` `FE-055` | `RN-035` |
| **F016** | `DB-041` | `SRV-051`(market) `SRV-052`(coach) | `BFF-051` | `FE-063` | (웹뷰) + FC `FC-027` |
| **F018** | 없음 | `SRV-056` | `BFF-055` | `FE-070` | (웹뷰 — 늘 로그인) |
| **F017** | `DB-043`(v4 FR-8~12) · `DB-044`(v2) · `DB-017` FR-62 | `SRV-053`(coach · market · v4 FR-9~17) · `SRV-058`(AI 본문) · `SRV-057`(v2 수집) · `SRV-040` FR-60 · 61 · 63 재개 | `BFF-052`(v4 FR-6~8) | `FE-064`(v4 FR-8~13) · `FE-063` FR-9 | `RN-032` FR-7~10(v4) + FC `FC-028`(v4 FR-7~12) · `FC-022` FR-13~16 · `FC-026` FR-11~13 · 운영 `OPS-003`(v2) · `OPS-004`(v4) |

F012~F015 는 영역당 한 파일(F011 이후 관례) — 종류는 파일 안 FR 표로 나눈다. F008 온톨로지 · 에이전트는 `FC-REQ-022` · `023`.

파일명 규칙: `<AREA>-REQ-<NNN>-<F기능>-<종류>.md`
예: `DB-REQ-005-F001-SCHEMA.md` · `FE-REQ-026-coach-preview-panel-ui.md`

## 3. 규칙 문서 (하네스)

REQ가 참조하는 권위 문서다. **REQ보다 먼저 읽는다.**

### `salt-microFe/.claude/rules/`

| 문서 | 상태 | 내용 |
|---|---|---|
| `layered-architecture.md` | 신규 | 네 서피스(web · mobile · bff · server)와 슬라이스 레지스트리 |
| `fsd-shared.md` `fsd-entities.md` `fsd-features.md` `fsd-widgets.md` `fsd-pages.md` | 신규 | FSD 레이어별 import 규칙과 구조 |
| `microfrontend.md` | **개정** | `nextjs-mf` → Multi-Zones. zone 경계 기준 |
| `streaming-ssr.md` | 신규 | App Router RSC 경계 · Suspense 스트리밍 · SSE 소비 |
| `rn-architecture.md` | 신규 | RN 앱 구조 · 네이티브 모듈 경계 · 플랫폼 분기 |
| `rn-microfrontend.md` | 신규 | Shared/Service 번들 · ESBuild · CDN · 카나리 |
| `performance-frontend.md` | 신규 | 웹 예산 · RSC/스트리밍 성능 · 가상화 · 번들 |
| `performance-rn.md` | 신규 | 앱 시작 · 프레임 · 번들 로딩 · Hermes · 메모리 |
| `design-system.md` | **개정** | `packages/tokens` 도입, 웹/RN 어댑터 분리 |

### `salt-server/.claude/rules/`

| 문서 | 상태 | 내용 |
|---|---|---|
| `server-architecture.md` | 신규 | 컨텍스트 우선 DDD 4층 (Express + TS) · 컨텍스트 레지스트리 |
| `ddd-shared.md` `ddd-domain.md` `ddd-application.md` `ddd-infrastructure.md` `ddd-presentation.md` | 신규 | 레이어별 import 규칙 |
| `module-architecture.md` | **개정** | 기존 `modules/*` 패턴 → DDD 이관 매핑 |
| `performance-server.md` | 신규 | 예산 · 트랜잭션 · N+1 · 페이징 · 워커 풀 |
| `performance-database.md` | 신규 | 인덱스 · 실행계획 · 락 · Decimal · VACUUM |

### `bff/.claude/rules/`

| 문서 | 상태 | 내용 |
|---|---|---|
| `bff-architecture.md` | 신규 | 레이어 경계 · 뷰모델 소유권 · 부분 실패 격리 |
| `streaming-sse.md` | 신규 | SSE 계약 · 하트비트 · 재연결 · 취소 전파 |
| `performance-bff.md` | 신규 | 예산 · allSettled · 캐시 · WS 구독 정책 |

### 공통

| 문서 | 상태 | 내용 |
|---|---|---|
| `.claude/hooks/layer-check.mjs` | 신규 | 쓰기 시점 레이어 위반 차단 (DevAtlas 이식) |
| `requirements/decisions/ADR-*.md` | 신규 | 되돌리기 비용이 큰 결정 기록 |

## 4. 실행 순서 — 무엇이 무엇을 막는가

```mermaid
flowchart TB
  subgraph P0["P0 아키텍처 (병렬 불가)"]
    A1["FE-007 MFE 교체"] --> A2["FE-008 App Router 스트리밍"] --> A3["FE-009 FSD 전환"]
    B1["SRV-006 DDD 전환"] --> B2["SRV-007 서버 정리"]
    C1["BFF-006 레이어+SSE"]
    D1["DB-001~004 F000 스키마·정책·마이그레이션"]
  end
  subgraph P3["P3 병렬 가능"]
    G["F003 적립"]
    H["F004 코치 추천"]
    I["F006 코치 대화 + 3탭 IA"]
  end
  subgraph P4["P4 모바일"]
    J["F019 PWA /m zone (ADR-012 — RN 폐기)"]
  end
  A3 --> D1
  B2 --> D1
  D1 --> G & H & I
  A3 --> I
  I --> J
```

| 단계 | 내용 | 근거 |
|---|---|---|
| **P0** | 아키텍처 전환 + F000 정리 | 이 위에 100개 문서가 올라간다. 나중에 하면 전부 다시 쓴다 |
| ~~P1 · P2~~ | ~~F001 원장 · F002 세금~~ | **폐기 2026-09-21 (`ADR-002`).** P0 다음이 곧 P3 다 |
| **P3** | F003 · F004 · F006 병렬 | 서로 막지 않는다. F006은 FE-009(FSD) 완료 후 |
| **P4** | ~~RN + F007~~ **F019 PWA `/m`**(2026-11-20 `ADR-012`) | 웹 계약이 확정된 뒤 시작한다 — 같은 BFF 계약 · 같은 웹 코드 |

### 4-1. 지금 우선순위 (2026-10-30 — 결정: 기능 남은 것 · 추가된 기능 먼저, 디자인은 그 뒤)

위 P0~P4 는 전환기 순서이고 P0 은 끝났다. **지금은 이 표 순서대로 한다.** 같은 칸 안은 위에서 아래로.

| 순위 | 묶음 | 항목 | 근거 · 막는 것 |
|---|---|---|---|
| **1** | 진행 중 닫기 | ~~`feat/f004-signal-detail` 머지(F004 FR-33 · 34 판정 근거 상세, 슬라이스 17)~~ **머지 PR #122** | — |
| 1 | 진행 중 닫기 | `QA-001` 로그인 QA — 소유자 실계정으로 화면 확인(주문 전 체크 · 매입가 숨김 · 그래픽 `FE-REQ-044` · 성적 4요소 `FE-REQ-045`) | 체크리스트 70곳의 "로그인 QA" 미검증이 여기 모인다 · **2026-11-17 1회차** Q-1 · 2 · 3 · 5 닫힘, 남은 것 200% 1280 화면(결정) · 30초 사람 측정 · Q-6 · 실기기 |
| **2** | 남은 기능(Must) | ~~F000 FR-40 **종목 검색**(코인 + 국내 한 검색) · FR-41 추적 자산 상한 10~~ **완료 2026-10-30** `feat/f000-asset-search`(`F000-asset-search-slice.md`) | 전역 헤더 검색 상자(`FE-REQ-047` FR-1)가 `/search` 를 쓴다 |
| 2 | 남은 기능(Must) | F004 부분 FR — ~~FR-3 리스크 섹션 자산별 필터~~ **완료 2026-10-30**(슬라이스 20 — 웹에서 닫을 F004 부분 FR 은 이것으로 끝, 나머지는 RN · F006) · ~~FR-12 성향 설정 화면~~ **완료 2026-10-30**(슬라이스 18 `/settings`) · FR-18 모드 스위치 마감 · FR-25~27 상세 Hero · 차트 오버레이(~~FR-27 기간 탭 1주~~ **완료 2026-10-30** 슬라이스 19 — 웹 남은 것 없음, RN 만) · FR-32 코치 탭 진입 | `FEATURE-004` 표의 "부분" 행 |
| 2 | 남은 기능(Must) | ~~F000 FR-1 · 2 레거시 모델 · 중복 워커 제거~~ **완료 2026-10-30**(`chore/f000-legacy-cleanup` — FR-1 drop · FR-2 는 중복이 아니어서 정정, `F000-legacy-cleanup-slice.md`) · FR-14 비활성 경로 410 마무리(2026-11-03 로그) | `SRV-REQ-007` 정리와 같이 |
| 2 | 남은 기능 | ~~F011 FR-14 미래 휴장일~~ **완료 2026-10-30**(`feat/f011-fr14-future-holidays` — KRX 공시 표, `F011-fr14-future-holidays-slice.md`) · 슬라이스 6 남은 확인 — 투자자 18:40 채움 · 10-29 017670 · 042700 15:25 봉 **채워짐 2026-10-30**(77봉), 114800 10-29 2봉은 결함 아님(임시 사용자가 잠깐 보유한 ETF) · ~~FR-41 휴장 사유 이름~~ **완료 2026-10-30**(같은 브랜치) · ~~남은 것: 5분봉 보정 창 끝 날 결함(`SRV-REQ-040`)~~ **닫음 2026-11-02**(`fix/f011-kr-minute-bar-window-edge` — 진단 정정: 원인은 30일 정리. 창이 지워진 날을 다시 받던 낭비를 고침, `F011-minute-bar-window-slice.md`) | `kr-slice6` 확인 목록 |
| 2 | 남은 기능 | ~~F008 FR-44 인용 출처(주소 · 시각) · FR-48 조사 처리~~ **완료 2026-11-02** · ~~FR-49 해설 품질~~ **완료 2026-11-02**(독립 평가자 3 블라인드 2회 — 템플릿 20/20)(`feat/f008-explain-citations`, `F008-explain-citations-slice.md`) | 해설 신뢰 — 화면은 있고 근거가 덜 붙었다 |
| **3** | 추가된 기능 | ~~F008 슬라이스 24 **1단계** — 국내 증시 일정(금통위 · 물가 · 수출입 · 동시만기) · 국내 상세 주요 사건 · 국내 탭 다가오는 일정(`FC-REQ-021` · `DB-REQ-034` · `SRV-REQ-041` · `BFF-REQ-043` · `FE-REQ-046`)~~ **구현 2026-11-02**(`feat/f008-slice24-kr-market-events`, `F008-slice24-kr-market-events-slice.md`) | 2026-10-30 추가 |
| 3 | 추가된 기능 | ~~F008 FR-73 **해설 다듬기 공급자 라우팅** — 로컬 CLI(Claude Code · Codex) / 없거나 모바일이면 Gemini(`SRV-REQ-050` → `BFF-REQ-050` → `FE-REQ-059`)~~ **구현 2026-11-02** + 진짜 스트리밍 · 깊은 분석(`feat/f008-explain-llm-routing`, `F008-explain-llm-routing-slice.md`) | 2026-11-02. 근거: 블라인드 A/B 템플릿 20/20 · Gemini 할당량 소진 |
| 3 | 추가된 기능 | ~~국내 탭 요약을 코인과 같은 정보로(`DB-REQ-035` → `SRV-REQ-042` → `BFF-REQ-044` → `FE-REQ-050`)~~ **구현 2026-11-02**(`feat/kr-market-summary`, `F011-kr-market-summary-slice.md` — 원/달러 칸은 범위에서 뺌: 실전 키 안 씀) | 새 서버 계약(지수 분 기록 · 국내 요약 경로) — 데이터가 먼저라 기능 쪽에 둔다. 띠의 "다가오는 일정" 칸은 바로 위 슬라이스 24 를 쓴다 |
| 3 | 추가된 기능 | ~~F008 슬라이스 24 **2단계** — 종목 실적 공시 · 예상 창~~ **구현 2026-11-17**(`feat/f008-slice24-s2-earnings-window` — 결산마다 첫 실적 공시 · 확정 일정 · 예상 창(워크포워드 채점) · 공시 뒤 반응, 같은 브랜치에서 DART 원문 디코딩 결함 고침) | DART 사용 결정(2026-10-30) — 공시 수집 `FC-REQ-026`(F017 v4 2b 로 풀림) |
| **3a** | 돈 관리 앱 재정의(2026-10-30) | 아키텍처 바탕 — ~~`FE-REQ-052`(F0)~~ **done 2026-11-02**(`feat/fe-req-052-domain-zones`, `MONEY-F0-domain-zones-slice.md`) → ~~`FE-REQ-053` + `FE-REQ-055` + `BFF-REQ-046`(F1, 한 PR)~~ **F1 done 2026-11-02**(`feat/fe-req-053-invest-zone-home-cards`, `MONEY-F1-invest-zone-home-cards-slice.md` — 053 done · 055 · 046 은 S3 몫 남음) → ~~`FE-REQ-054`(F2 AppChrome)~~ **F2 done 2026-11-03**(`feat/fe-req-054-app-navigation`, `MONEY-F2-app-navigation-slice.md` — 이름 `AppNavigation` · ~~prerender 적중 사람 확인~~ 적중 10/10 확인 · ~~공용 청크 캐시 공유 `OPS-001` 남음~~ 캐시 공유 닫음(운영 공용 `/_next`) · 계측 수집처 · 배포 정적 저장소 `OPS-001` FR-12 남음) → ~~서버 S0(`SRV-REQ-043` · `044` · `DB-REQ-036` · `BFF-REQ-045`)~~ **S0 done 2026-11-03**(`feat/srv-req-043-s0-platform`, `MONEY-S0-platform-slice.md` — 빈 서비스 `ping` 종단 · `SRV-REQ-043` done · 044 · `DB-REQ-036` · `BFF-REQ-045` in-progress: 나머지 FR 은 S1~S7 몫) → ~~다음 S1 + F3(`DB-REQ-037` · `SRV-REQ-045` · `FE-REQ-056`)~~ **S1a + F3a done 2026-11-03**(`feat/srv-req-045-s1-savings`, `MONEY-S1a-savings-calculator-slice.md` — Kotlin `savings` 첫 판 · 저축 zone 첫 화면 · 옛 `/api/goals` 은퇴, 4 REQ in-progress) → ~~다음 S1b(저울 · 재미 4종 · 오늘 돈 · 놓친 달 · 비상시 · 공동 목표)~~ **S1b + F3b 구현 2026-11-03**(`feat/srv-req-045-s1b-savings-fun`, `MONEY-S1b-savings-fun-slice.md` — 저울 · 비상시 · 놓친 달 · 장면 · 실물 · 도장 · 엽서. 오늘 돈 · 제도 · 공동은 원천 · 서비스 뒤) → ~~다음 가계부 S1(`SRV-REQ-046`) + F4~~ **가계부 S1a + F4a done 2026-11-04**(`feat/srv-req-046-household-s1`, `MONEY-S1-household-entry-slice.md` — 3초 입력 · 붙여넣기 · 봉투 · 착지 · 목표 시계 · 홈 카드) → ~~다음 가계부 S1b 또는 `FE-REQ-013` FR-80 2단계~~ **가계부 S1b + F4b done 2026-11-04**(`feat/srv-req-046-household-s1b`, `MONEY-S1b-household-month-slice.md` — 반복 템플릿 · 예정 워커 · 월 마감 리뷰 · 할부 띠) → ~~다음 가계부 S1c(재미 · 거울 · 사람 장부 · 고정비) 또는 `FE-REQ-013` FR-80 2단계~~ **가계부 S1c + F4c done 2026-11-04**(`feat/srv-req-046-household-s1c`, `MONEY-S1c-household-mirror-slice.md` — 감정 태그 · 다음 날 만족 거울 · 노동시간 · 무지출 달력) → ~~다음 가계부 S1d(사람 장부 · 챌린지 · 이야기 카드 · 고정비 · 리볼빙 · 통장 쪼개기) 또는 `FE-REQ-013` FR-80 2단계~~ **가계부 S1d + F4d done 2026-11-04**(`feat/srv-req-046-household-s1d`, `MONEY-S1d-household-challenge-slice.md` — 내가 고르는 챌린지 · 한 날 · 아낀 돈 → 저축 목표) → 다음 ~~가계부 S1e(사람 장부 · 이야기 카드 · 고정비 · 리볼빙 · 통장 쪼개기 · 사용자 분류)~~ **S1e done(고정비) · S1f done 2026-11-05(내 분류 · 통장 쪼개기)** → ~~가계부 S1g(사람 장부 · 이야기 카드 · 리볼빙)~~ **S1g done 2026-11-05**(`feat/srv-req-046-household-s1g`, `MONEY-S1g-household-story-slice.md` — 이야기 카드만) → ~~가계부 S1h(사람 장부 · 리볼빙)~~ **S1h done 2026-11-05**(`feat/srv-req-046-household-s1h`, `MONEY-S1h-household-revolving-people-slice.md` — 리볼빙 명세서 6개월 추정 · 사람 장부 · 해 경조사 봉투, 가계부 S1 갈래 끝) → ~~`FE-REQ-013` FR-80 2단계~~ **FR-80 2단계 done 2026-11-05**(`feat/fe-req-013-fr80-cookie-session`, `F000-cookie-session-slice.md` — 토큰 httpOnly 쿠키뿐 · 같은 origin BFF · `BFF-REQ-009` FR-54) → ~~서버 S2(`DB-REQ-039` · `SRV-REQ-047` · notification)~~ **S2a + F5a done 2026-11-05**(`feat/srv-req-047-s2-content`, `MONEY-S2a-tips-content-slice.md` — content 서비스 첫 판 · 금융 팁 공개 zone(공개 플래그 꺼짐 — 법무 확인 전) · 때맞춘 팁 칸, 4 REQ in-progress) → ~~다음 금융 팁 S2b(내 숫자 · 퀴즈 · diff · 홈 카드 · 나머지 트리거) 또는 서버 S2c(notification, `SRV-REQ-048`)~~ **S2b done 2026-11-05**(`feat/srv-req-047-s2b-tips`, `MONEY-S2b-tips-quiz-diff-slice.md` — 읽기 전에 맞혀 보기 · 맞힌 카드 · 줄 diff. 내 숫자 · 나머지 트리거는 S2d, 홈 카드는 S3) → ~~다음 서버 S2c(notification, `SRV-REQ-048`) 또는 금융 팁 S2d(내 숫자 · 나머지 트리거)~~ **S2d done 2026-11-05**(`feat/srv-req-047-s2d-tips-my-numbers`, `MONEY-S2d-tips-my-numbers-slice.md` — 내 숫자로 다시 읽기 넷 · 고정비 증가(주거) → 월세 세액공제. 나머지 트리거는 원천 · 글이 생길 때, 홈 카드는 S3) → ~~다음 서버 S2c(notification, `SRV-REQ-048`)~~ **S2c done 2026-11-06**(`feat/srv-req-048-s2c-notification`, `MONEY-S2c-notification-slice.md` — notification 이전 · 도메인별 설정 기본 꺼짐 · 구독 셋 · coach 발행 창구 · 셸 알림 패널) → ~~다음 서버 S3(identity — `DB-REQ-040` · `SRV-REQ-048` 나머지 · 홈 카드 · 온보딩)~~ **S3a done 2026-11-06**(`feat/srv-req-048-s3a-identity`, `MONEY-S3a-identity-shell-slice.md` — identity 셸 설정 · 도메인 선택 온보딩 · 홈 카드 순서 · 숨김 · 옛 3스텝 은퇴) → ~~다음 서버 S3b(사용자 · 초대 코드 이동 · JWKS) 또는 S3c(내보내기 · 삭제)~~ **S3b 구현 2026-11-12**(`feat/srv-req-048-s3b-identity-users`, `MONEY-S3b-identity-accounts-slice.md` — 사용자 · 초대 코드 identity 이전 · RS256 + JWKS · 이중 검증(옛 HS 끝 11-27) · `UserRegistered` · Express 리소스 서버만. 마이그레이션 적용 11-12 · HS 삭제 11-27) → ~~다음 S3c(내보내기 · 삭제 · 분류 · 계측)~~ **S3c done 2026-11-12**(`feat/srv-req-048-s3c-identity-export-delete`, `MONEY-S3c-identity-my-data-slice.md` — 내 데이터 내려받기 · 계정 삭제 · 서비스마다 사람 행 목록 · 지우기 허가 · 계정 마지막. 분류 · 계측은 S3d 로 나눔) → ~~다음 S3d(분류 · 계측)~~ **S3d done 2026-11-13**(`feat/srv-req-048-s3d-identity-classify-metrics`, `MONEY-S3d-identity-classify-usage-slice.md` — 사람 표 등급 = 표 주석 · 설정 "저장하는 것 · AI 로 가는 것" · 도메인 방문 · 카드 클릭 계측 · `ops/salt.sh usage`) → 다음: S3 남은 것 HS 삭제(11-27) · **S4a 구현 2026-11-26**(`feat/srv-req-049-s4-portfolio`, `MONEY-S4a-portfolio-plan-slice.md` — 밴드 적립 plan → Kotlin `services/portfolio` · 코치 대화 주간 계획은 BFF 헤더 사실 · 옛 Express `plan` 삭제 · 옛 표 drop) → 다음 S4b(보유 · 거래 · 평가) | `ADR-005` · `ADR-006`. 계획 `MONEY-domains-global-plan.md` |
| 3a | 돈 관리 앱 재정의 | F012 저축(S1 · F3) → F013 가계부(S1 · F4) → F014 금융 팁(S2 · F5, 법무 확인 뒤 공개) → F015 나머지(S3) | 투자 남은 작업과 **번갈아** — 투자만 연속으로 잡지 않는다 |
| 3a | 예측 바탕 | `FC-REQ-022` 온톨로지(O1 · O2) → ~~`FC-REQ-023` 에이전트(O3)~~ **O3 구현 2026-11-18**(`feat/fc-req-023-agent-tools`, `F008-O3-agent-tools-slice.md` — 고르기만 하는 에이전트 · 예측 계약 함수 넷 · 기존 검증기 · 블라인드 A/B ① 20:0 ② 3:17 → 14:5 · ③ 원인 분리 대조군 10 : 에이전트 6 → **켜지 않음**, done) · ~~`FC-REQ-024` 개인 재무 채점(S1 과 같이)~~ **O4 구현 2026-11-18**(`feat/fc-req-024-personal-projection-scoring`, `MONEY-O4-personal-projection-scoring-slice.md` — export 뷰 채점 · 커버리지 · ECOS 소비자물가 · 저축 적중 한 줄 · 오늘 돈 · 가계부 쌓인 적중. 첫 실판정은 발행 뒤) | `ADR-007`. F008 FR-25 · FR-41 |
| **3b** | 투자 동결 위 사용자 요청(2026-11-06) | **F016** ~~단계 A 시장 상태 태그~~ **A done 2026-11-06**(`feat/f016-a-market-status-tags`, `F016-A-market-status-tags-slice.md` — VI · 서킷브레이커 추정 · 상태 칩 · 마지막 체결) → ~~B 국내 소식 · 수급~~ **B done 2026-11-06**(`feat/f016-b-kr-news-flows`, `F016-B-kr-news-flows-slice.md` — 시황 제목 · 업종 지수 · 장중 프로그램) → ~~다음 C 분해 · 사실 카드~~ **C done 2026-11-09**(`feat/f016-c-move-breakdown`, `F016-C-move-split-facts-slice.md` — 분해 · 카드 조건 · 같은 날 사실 · 프리뷰 한 줄) → ~~다음 D 한 줄(평가 뒤)~~ **D done 2026-11-12**(`feat/f016-d-move-summary`, `F016-D-move-summary-slice.md` — 같은 날 사실만 인용하는 AI 한 문장 · 설명 3종 게이트 · 스냅샷 · 주간 운영 리포트) — 남은 것은 원천 대기(사이드카 · feed 실시간 · 외국인 · 기관 장중) — ~~`requirements/specs/to-do/F016-why-moved-global-plan.md`~~ `requirements/specs/in-progress/F016-why-moved-global-plan.md` | `ADR-009` · `FEATURE-016` Open Questions 1~6 |
| 3b | 투자 동결 위 사용자 요청(2026-11-10) | ~~**F018** 로그인 없이 시세 보기 — `SRV-REQ-056` → `BFF-REQ-055` → `FE-REQ-070`~~ **done 2026-11-10**(`docs/feature-018-public-market-guest`, `F018-public-market-guest-slice.md` — 게스트 토큰 · 국내 공개 · 유리막 · 실화면 중 본 장중 504 5회차 고침), `requirements/specs/in-progress/F018-public-market-guest-global-plan.md` | `ADR-011` · `FEATURE-018` |
| **3c** | 투자 동결 위 사용자 요청(2026-11-09 · 11-10) | **F017** AI 코치 — ~~기획 끝~~ **11-10 개정(범위 "잘 사고 잘 팔기")** · 단계 0 결함 여섯 **done 2026-11-10**(`feat/f017-ai-coach-best-case`, PR #165 머지) → **v2 순서(11-10 밤, `feat/f017-s1-always-visible` PR #166 머지)**: 1 기본기(막지 않기 · 3종 늘 · 수집 `SRV-057` · `DB-044` · `OPS-003`) — **1a · 1d done**(`feat/f017-s1a-judgment-caveats` · 판단 보임 300/300 · 3종 결함 160 → 1b) → **1b done 2026-11-10**(`feat/f017-s1b-triad-backfill` — 코인 · 국내 단타 과거 검산 `signal-skill@1` · 국내 단타 원장 · `rule-ic-kr@1` · 3종 결함 160 → 6) → **1c done 2026-11-11**(`feat/f017-s1c-collection` — 지표 문턱 · 코인 채운 위치 · 국내 분봉 · 잠 감지 · 스냅샷 · 상태 점검 `OPS-003` done · KIS 초과 ≤ 1% 미충족) → **2 점검 + 쉬운 한 줄 done 2026-11-11**(`feat/f017-s2-checks-plain-line`, PR #170) → **3 해설 늘 done 2026-11-11**(`feat/f017-s3-explain-always` — 미리 만든 해설 · 4단 · 출처 칩 · 국내 상세도) → 4 등급 → 5 단타 확률 → **6 태그 done 2026-11-12**(`feat/f017-s6-measure-tags` — 소식 측정 태그 · 국내 제목 1년 백필) · ~~1 판단 · 해설 늘 보이게 → 2 사기/팔기 점검 → 3 단타 방향 확률 → 시나리오 카드 → 4 측정 태그~~ — `requirements/specs/in-progress/F017-ai-coach-best-case-global-plan.md` · 정리 화면 `pm/docs/2026-11-10-ai-coach-scenario.html` → **v4 한 장 패널(2026-11-13 스펙 끝)** 순서 0 문서 done → 1 있는 데이터로 패널(시나리오 늘 · 원인 근거 결과 · 3종 문장 — 1a~1c done PR #180 · **1d 패널 한 번 응답 · 1e 패널 UI · 1f 해설 스트림 done 2026-11-13** `feat/f017-v4-s1d-coach-panel` — 순서 1 끝) → 2 원천(공시 · 본문 사실 — 루트 슬라이스 `F017-v4-stage2-sources-slice.md` · **순서 2 done 2026-11-14** `feat/f017-v4-s2-disclosure-body` — 2a 기사 본문 AI 경로 · 2b DART 공시 · 2c 사실 추출 · 2d 회사 사정 칸) → 3 장중 기저율 · 반응 창(**3a 구현 2026-11-16** `feat/f017-v4-s3-intraday-base-rate` — `base-rate@3` 5분봉 · 이력 쌓기, 숫자는 백필 뒤 · `F017-v4-stage3-intraday-slice.md` / **3b 구현 2026-11-16** — `event-window@2` · 원인 카드 '미리 움직인 폭' 비교) → 4 예측 실험(H1 `vol-range@1` · H3 `move-news@1` 등록 끝 · **4a · 4b 전진 시험 구현 2026-11-16** `feat/f017-v4-s4-forward-test` — `F017-v4-stage4-experiment-slice.md`, 판정 2027-01-12 ~) → 5 온톨로지 → 6 화면 정리 — `requirements/specs/in-progress/F017-v4-one-panel-global-plan.md` · `pm/docs/2026-11-13-one-panel-research.html` | `ADR-010` · `ADR-009` v4 · 결정 D1~D8 · D19~D26 |
| **4** | 착수 전 기능 | F006 코치 대화 + 3탭 IA(`FE-REQ-030`~`033` · `BFF-REQ-027`~`030`) — **대화 1단계 구현 2026-11-18**(`feat/f006-coach-conversation`, `F006-coach-conversation-slice.md` — 칩 넷 · 규칙 답 · SSE · 대화 저장 · `/coach/chat`) → **대화 2단계 구현 2026-11-18**(`feat/f006-coach-conversation-s2`, 같은 슬라이스 — 답 · 브리핑에 저장 추천 카드(3종 게이트 공용) · 오늘의 브리핑 · 위로 더 읽기 · 새 답 따라가기) → **포지션 1단계 구현 2026-11-18**(`feat/f006-position-overview`, `F006-position-overview-slice.md` — `/portfolio` 위 Hero · 평가금 흐름(그날 실제 수량 · 시간가중 MDD) · 리스크 레이더 4축 · 보유 행 → 상세) → **포지션 2단계 구현 2026-11-18**(`feat/f006-position-trades`, `F006-position-trades-slice.md` — 거래 시트 · 서버 미리보기 · `/portfolio/transactions` 목록 · 수정 · 삭제, 거래일 순서 과매도 거부 · 한 트랜잭션 · 종목 잠금) → **알림 화면 구현 2026-11-18**(`feat/f006-alerts-screen`, `F006-alerts-screen-slice.md` — 모든 zone 머리 벨 · 셸 `/alerts` · 읽음 · 모두 읽음 · 갈 곳 코드 넷 · 이름표 한 벌 `@repo/core/labels`) → **PC 격자 구현 2026-11-19**(`feat/f006-pc-panel-grid`, `F006-pc-panel-grid-slice.md` — `/coach/chat` 1280 이상 칸 셋(대화 · 오늘의 추천 · 포지션 요약) · 칸 메뉴(키보드) · 배치 저장 `panel_layouts`). 다음: **F003 v2 재기획 2026-11-19**(BTC + 코스피 — 결정, `F003-v2-band-accumulation-global-plan.md` · 순서 1 예측 → 2 서버 → 3 화면) → **순서 1 예측 2026-11-19** → **순서 2 서버 2026-11-19**(`feat/f003-v2-s2-plan-server`, `F003-v2-s2-plan-server-slice.md`) → **순서 3 화면 2026-11-19**(`feat/f003-v2-s3-plan-screen`, `F003-v2-s3-plan-screen-slice.md` — 투자 zone `/plan` · 머리 메뉴 "적립" · 홈 투자 카드 한 줄). ~~다음: F003 앱(순위 6) 또는 §4-1 에서 다시~~ ** → **성능 · 마이그레이션 REQ 정리 2026-11-19**(`feat/web-perf-close`, `WEB-perf-req-close-slice.md` — F003 · F004 · F006 · F000 성능 REQ 18개 FR 대조 · 피드백 행이 저장 추천을 가리던 결함 · 생성 기록 보존 · 거래 시트 지연 로딩 · 실측). 다음: 순위 5 디자인(`FE-REQ-047` 틀부터) | 범위가 커서 3 다음. 시작 전에 기획서 재확인 |
| **5** | 디자인 | `FE-REQ-051` 로고 → `FE-REQ-047` 틀(헤더 · 뒤로 · 탭 주소 · **2026-11-04 개정**: 도메인 사이드 · 글자색 대비 · 글꼴 · 모바일 분리) → `FE-REQ-049` 상세 재설계(국내 깨짐 B1~B11 · 탭 제목 실시간 가격) → **`FE-REQ-060` 돈 관리 화면(저축 · 가계부 · 팁, 데스크톱 + 모바일 따로 — 2026-11-04)** → `FE-REQ-048` 홈(카드 홈 데스크톱/모바일로 정정) · 함께 **`FE-REQ-061` 좁은 화면 안내 · `FE-REQ-062` 화면 움직임** — REQ 2026-11-04. ~~**당김 2026-11-04**: 다음 칸 = 디자인 D1 — D1 `FE-REQ-051` 로고 + `FE-REQ-047` 틀 → D2 `FE-REQ-049` 상세 → D3 `FE-REQ-060` 돈 관리 화면 → D4 `FE-REQ-048` 홈 + `FE-REQ-061` 좁은 화면 안내. `FE-REQ-062` 움직임은 단계마다 그 화면에 같이~~ **정정 2026-11-04: 당김 취소** — 디자인은 다시 기능 뒤. ~~`FE-REQ-051` 로고~~ **done 2026-11-04**(`F000-brand-logo-slice.md`) → ~~`FE-REQ-047` 틀~~ **done 2026-11-19**(`feat/fe-req-047-desktop-shell`, `F000-desktop-shell-slice.md` — 본문 패널 · 바탕 · 글자 단 토큰 · 시스템 서체 · 사이드 자리 · 섹션 탭 · 뒤로 · 표 탭 주소. FR-6 → `049` · FR-8 시세 띠 범위 밖). → **`FE-REQ-048` 홈 구현 1차 2026-11-19**(`feat/fe-req-048-home-desktop`, `F000-home-desktop-slice.md` — 카드 2열 · 사용자 3D 아이콘 · 오른쪽 목록 행 · 저축 팁 뺌. FR-9 웹뷰 목록 행 남음) → ~~`FE-REQ-049` 상세~~ **done 2026-11-19**(`feat/fe-req-049-detail-redesign`, `F000-detail-redesign-slice.md`: 개요 = 4블록 · 펼침 → 탭 · 내 거래 고정 열). 다음: `FE-REQ-060` 돈 관리 화면 → **`FE-REQ-060` 1단계 가계부 2026-11-19**(`MONEY-desktop-household-slice.md`) → **2단계 저축 2026-11-19**(`MONEY-desktop-savings-slice.md` — 서버 `SRV-REQ-045` FR-20 요약 띠 합) → **3단계 금융 팁 2026-11-20**(`MONEY-desktop-tips-slice.md` — 목록 행 · 사이드 내게 맞춘 팁 · 서버 페이지 틀 입구 `@repo/web-shared/ui/frame`). ~~다음: 4단계 앱 웹뷰 모바일 배치(FR-M)~~ **4단계 앱 웹뷰 2026-11-20 — `FE-REQ-060` · `FE-REQ-048` done**(`MONEY-webview-mobile-slice.md` — 한 열 · 주인공 숫자 · 목록 행 · 하단 버튼 → 시트, 데스크톱 변화 0) · 같이 **대시보드 홈 2026-11-20**(`feat/fe-req-048-home-card-preview`, `F000-home-dashboard-slice.md` — `FE-REQ-048` FR-12 · 13 카드 미리보기 · 둘째 줄 · `FE-REQ-060` FR-14 · 15 저축 시작 · 가계부 재배치) → **`FE-REQ-062` 화면 움직임 done 2026-11-26**(`feat/fe-req-062-interaction-motion`, `F000-interaction-motion-slice.md` — 호버 · 누름 · 행 등장 바닥값 · 막대 · 차트 · 숫자 · 탭 · 페이지 사이, `transition: all` 180 → 0) | 기능이 화면 칸을 정한 뒤에 틀을 입힌다. 규칙 `salt-microFe/.claude/rules/screen-desktop.md` · 지도 `requirements/specs/to-do/DESIGN-desktop-redesign-plan.md` |
| **6** | 모바일 | ~~F007 RN(`RN-REQ-001`~)~~ **2026-11-20 — RN 폐기(툴체인 무게) → F019 휴대폰 PWA `/m` zone**(`ADR-012` · `F019-mobile-pwa-global-plan.md`): 순서 1 zone 골격 `FE-REQ-071`(**done 2026-11-20** `F019-s1-mobile-zone-slice.md`) → 2 화면 옮기기 · 웹뷰 계약 걷기 `FE-REQ-072`(**done 2026-11-20** `F019-s2-mobile-screens-slice.md`) → 2b 탭 · 상세 안쪽 `FE-REQ-074`(**done 2026-11-20** `F019-s2b-mobile-interiors-slice.md`) → 3 오프라인 마지막 화면 · 설치 안내 `FE-REQ-073`(**done 2026-11-21** `F019-s3-mobile-offline-install-slice.md`) → 3b 배터리 `FE-REQ-077`(**done 2026-11-21** `F019-s3b-mobile-battery-slice.md` — 숨은 화면 소켓 쉼 · 흐림 측정) → 4 웹 푸시 `SRV-REQ-062` · `DB-REQ-046` · `BFF-REQ-056` · `FE-REQ-078`(**done 2026-11-21** `F019-s4-web-push-slice.md` — 기기 구독 · VAPID 회차 · 서비스 워커 push · 실 FCM 왕복). F019 순서 끝 — 실기기 `QA-001` Q-7 · 8 · 9. `screen-mobile.md` 규칙 | 웹 계약 확정 뒤(P4 원칙 그대로) |

**정해진 날짜(작업 아님 · 확인만)**: 2026-11-03 410 로그 · 11-23 규칙 IC 라이브 · 11-25 시장 경고 라이브 통계 · 2027-02-08 뉴스 감성 라이브 통계 · 2027-05-17 도미넌스 라이브 통계.

## 5. 하드 마감 (2026-09-09 기준) — **F002 폐기로 소멸 (2026-09-21, `ADR-002`)**. 기록으로 둔다

| 날짜 | 무엇 | D-Day |
|---|---|---|
| 2026-12-29 (화) | 미국주식 손실 수확 실무 권고 마감 | **D-111** |
| 2026-12-30 (수) | 미국주식 2026 귀속 마지막 매도(12/31 결제) | **D-112** |
| 2026-12-31 (목) | 크립토 비과세 매도 마감 / 의제취득가액 기준일 | **D-113** |
| 2027-01-01 00:10 KST | 크립토 2026-12-31 시가 스냅샷 수집 (1회성, 되돌릴 수 없음) | D-114 |
| 2027-05-01~06-01 | 2026 귀속 해외주식 양도소득세 신고 | — |

## 6. 전 영역 공통 수용 기준

기능별 수용 기준과 별도로, **모든 REQ가 이것을 만족해야 done**이다.

- [ ] 추천을 렌더하는 모든 화면에 **근거 · 과거 적중률 · 실패사례** 3종이 함께 있다. 하나라도 없으면 렌더하지 않는다 (글로벌 플랜 1-3절) — **근거 = 엔진이 이 판단에 실제로 본 사실(관측 값 · 문턱까지 거리) 포함**(`ADR-010`, 2026-11-10 채택 — 관망도 판단).
      **종목 판단은 v2(`ADR-010` v2, 2026-11-10 밤)**: 3종은 늘 다 있어야 하고 **비면 막지 않고 채운다** — 라이브 표본이 모자라면 같은 판단 유형의 과거 시세 검산 성적 · 사례(표시 · 숫자 안 섞음), 그래도 비면 결함(상태 점검이 센다). 부족한 것은 판정 옆 꼬리표. 저장 추천 카드 · 전망은 위 문장 그대로
- [ ] **주문을 실행하는 코드 경로가 없다.** 거래소 API 키를 받지 않는다(계좌 연동은 영구 Non-Goal)
- [ ] 금액 계산은 **서버에서** 한다. 프론트는 표시만, LLM은 문장만
- [ ] 확신 표현("확실", "무조건", "보장", "100%") · 한 점 목표가 · 명령형 매매 지시가 0건이다. 전망은 `ADR-003`(2026-09-23)의 확률 · 구간 + 전망 3종만, 소유자 전용.
      **오늘 등락 설명은 설명 3종**(`ADR-009` §3, 2026-11-12 F016 단계 D 반영) — 숫자 분해 · 같은 날 사실 인용 ≥1 · AI 생성 표시가 다 있어야 AI 한 줄을 렌더하고, 원인 단정어 0(근거 숫자가 있어도)
- [ ] 2인칭 인격 평가가 0건이다. 행동은 **사실 서술**로만 렌더한다
- [ ] 초대 코드 없이 계정이 생성되지 않는다
- [ ] 레이어 위반이 0건이다 (`layer-check` 훅 통과)
- [ ] 해당 영역 `PERF` 문서의 예산을 측정값으로 만족한다
- [ ] 원장 3종(`PortfolioTransaction` · `PortfolioHolding` · `PriceHistory`) row 수가 보존된다

## 7. 상태 추적

### 작성 현황 (2026-09-11)

**요구사항 문서 145개가 전부 작성되었다.** 구현 진행 상황:

| REQ | 상태 | 비고 |
|---|---|---|
| `FE-REQ-007` MFE 교체 | **done** | Multi-Zones 전환(`apps/web` + ~~`apps/web-tax`~~ — **정정 2026-11-02** 삭제, zone = 도메인 5 `FE-REQ-052`). 미충족 6건 중 **2건이 닫혔다** — §4-6(브라우저 확인)은 `FE-REQ-008`, §4-4(레이어 검사 수단)는 `FE-REQ-009`. 남은 4건은 판정 대상(경로·배포 인프라·zone 넘나드는 기능·스트리밍 전제 화면)이 **아직 없어서** 이 REQ 안에서 닫을 방법이 없다. `checklists/FE-REQ-007.md` §4 |
| `FE-REQ-008` App Router + 스트리밍 SSR | **done** | 두 zone 모두 App Router. 스트리밍 게이트 **첫 블록 p95 31.9ms**(기준 300ms), 번들 증가 최대 +16.2 kB gzip(예산 40KB). 미충족 7건 중 **2건이 닫혔다**(§6-1 FSD pages 레이어 → `FE-REQ-009`, §6-7 Codex 미러 → 하네스 제거). ~~**§6-4(인증 토큰이 `localStorage`)는 이 REQ 의 실제 미달**이고 `FE-REQ-013`이 담당한다~~ **§6-4 닫힘 2026-11-05**(`FE-REQ-013` FR-80 2단계 — httpOnly 쿠키). `checklists/FE-REQ-008.md` §6 |
| `FE-REQ-009` FSD 전환 | **done** | 두 zone 모두 6레이어. 슬라이스 8개(`auth`·`goal`·`market`·`portfolio` / `sign-in`·`add-goal` / `home-briefing`·`market-board`). `layer-check` 훅 + `@repo/fsd/layers` lint가 **같은 규칙 표 하나**를 읽는다(차단 8 · 통과 5 테스트). 렌더 동일성 4경로 × 3뷰포트 통과, 공통 청크 증가 **0**. 남은 것은 `checklists/FE-REQ-009.md` §8 — 이 REQ 미달 2건(FR-37 · `/investments` +7kB), 범위 밖 5건 |
| `FE-REQ-052` zone = 도메인(F0) | **done** 2026-11-02 | zone 앱 5(도메인 4 ~~빈 골격~~ — **정정 2026-11-02 F1: 투자 zone 이 투자 화면 서비스(`FE-REQ-053`), 셋은 골격**) · 레지스트리 `registry.json`(TS · CommonJS + 대조 테스트) · `hostedIn`(~~화면은 아직 셸~~ 저축만 셸 — 정정 2026-11-02) · 셸 rewrites 생성(경로 `fallback`) · lint/훅 도메인 축 4 · `web-tax` 삭제. 셸 공용 청크 105 → 105 kB. 남은 것은 `checklists/FE-REQ-052.md` §4 — 화면 이전 `FE-REQ-053` · `056` |
| `FE-REQ-053` 투자 zone 분리(F1) | **done** 2026-11-02 | 투자 슬라이스 25 → `packages/domain-invest`(369 R100) · `apps/web-investment` 서비스 · `invest.hostedIn = web-investment` · shared → `packages/web-shared` · zone 공용 레이아웃(`@repo/web-shared/layout`) · `/coach/settings` · 이동 실측 Chromium 455 · WebKit 447ms(dev). 같이 고친 기존 결함 7 |
| `FE-REQ-054` 앱 내비게이션(F2) | **done** 2026-11-03 | 이름 `AppNavigation` · 왼쪽 레일 72 / 하단 탭 / 머리 52 · 면 글리프(기준 레일 실측) · 탭 한 벌 `@repo/core/navigation` · prerender 규칙(로그인 · 다른 zone 탭) · 문서 간 전환 · `@repo/config-next` · 계측. 남은 것: ~~prerender 적중 · 녹화(`QA-001`)~~(2026-11-03 확인 — 적중 10/10 · 깜빡임 0) · ~~공용 청크 캐시 공유(`OPS-001` — 같은 청크 5개 · 117 KB 다시 받음)~~(같은 날 닫음 — `ADR-005` 규칙 7 개정) · 계측 수집처 · 배포 정적 저장소(`OPS-001` FR-12). `MONEY-F2-app-navigation-slice.md` |
| `FE-REQ-051` 로고 | **done** 2026-11-04 | 소금 물방울(물결) · 은회색 입체 + 단색 두 벌(기준 원본 실측) · "Salt"(Poppins ExtraBold 경로) · `@repo/ui/logo` · 머리 첫 칸 24 · zone 5 `icon.svg` · `apple-icon.png` · `favicon.ico`(`pnpm brand:icons`). 남은 것: ~~`ui-native` 로고(`RN-REQ-001`)~~(RN 폐기 `ADR-012` — PWA 아이콘은 `FE-REQ-071` FR-3) · 상표 검색 · 실기기 홈 아이콘(`QA-001`) |
| `FE-REQ-055` 셸 홈 카드 · `BFF-REQ-046` 홈 계약 | **in-progress** 2026-11-02 | `HomeSummaryCard[]`(BFF 조립 · 글자 대조 테스트 · 카드당 800ms · 401 은 홈 401) · 저축 · 투자 카드(숨김 끔 손익률 / 켬 종목 수 + "오늘 처음 본다면"). 남은 것: 순서 · 숨김 편집 · 온보딩 · 내 데이터 · 알림(S3) |
| `SRV-REQ-043` Kotlin 플랫폼(S0) | **done** 2026-11-03 | `salt-platform/`(Boot 4.1.2 · Kotlin 2.3.21 · Modulith 2.1.2 · JDK 21) · 빈 서비스 `ping` 종단 · 경계 Modulith + ArchUnit(변이 5) · Express 골든 4 · Compose(BFF · Jaeger). FR-8 인스턴스 연결은 `SRV-REQ-049` |
| `SRV-REQ-044` 이벤트 · 아웃박스 | **in-progress** 2026-11-03 | 서비스 스키마별 아웃박스 · 릴레이(포기 · 순서) · 계약 검증 · 멱등 · 데드레터 · 지표. 남은 것: 13종(단계마다) · 프로젝션 · 내부 REST · 경보 |
| `DB-REQ-036` 서비스별 스키마 | **in-progress** 2026-11-03 | 계정 스크립트(로컬 운영 DB 적용) · 되돌리기 · 주인 표 41 · 경계 참조 10. 남은 것: 표 이동 · Flyway 주인 이전 · export 뷰(S1~S6) |
| `BFF-REQ-045` 스트랭글러 장치 | **in-progress** 2026-11-03 | 라우팅 표 · 그림자(읽기만) · 골든 · traceparent · BFF 이미지. 남은 것: 이중 토큰(S3) · 410 이전(S7) |
| `SRV-REQ-045` 저축 서비스(S1) · `DB-REQ-037` | **in-progress** 2026-11-03 | Kotlin `savings` — 양방향 계산 · 적립/나눠 넣기 · 도달 구간(10/90% 분위 · 불변 발행 기록) · 이정표 · 프레임 · 홈 카드 · 이벤트 3. 옛 `/api/goals` 은퇴 + 관리자 가져오기 SQL. **S1b 2026-11-03**: 저울(확정 저장) · 놓친 달 · 비상시 비교 · 장면 단계 · 실물 단위(V2 `item_unit`) · 도장 · 엽서(표 없이). 남은 것: ~~S1b(저울 · 재미 · 오늘 돈 · 놓친 달 · 비상시 · 제도 · 공동 · 가계부 구독)~~ 오늘 돈(물가 원천) · 제도(S2) · 공동(S3) · 가계부 구독(~~가계부 S1~~ 가계부 S1b — S1a 는 조회 `goal-clock` 만, 2026-11-04) · 템플릿 실물 단위 · 채점 사본. **가계부 S1d 2026-11-04**: 챌린지 아낀 돈 적립 경로(`challenge-deposits` · `deposit.source_ref` 하나에 한 번) |
| `SRV-REQ-047` content 서비스(S2) · `DB-REQ-039` | **in-progress** 2026-11-05 | Kotlin `content` — 원문 레포 파일(글 5 · 파라미터 6) · 발행 검사(빌드 + 기동) · 법적 선 · 유효기한 워커 · 제도 파라미터 조회 + `PolicyParamChanged` · 저축 이벤트 구독 → 때맞춘 팁 0~1 · 닫기 · 공개 플래그(기본 꺼짐). ~~남은 것: 내 숫자 · 퀴즈 · 줄 diff · 홈 카드 · 나머지 트리거(S2b)~~ **S2b(2026-11-05)**: 퀴즈(원문 네 칸 · 서버 채점 · `quiz_answer` 카드) · 줄 diff(`body_lines` · LCS). ~~남은 것: 내 숫자 · 나머지 트리거(S2d) · 홈 카드(S3)~~ **S2d(2026-11-05)**: 내 숫자(BFF 가 넘긴 사실 → 파라미터로 계산 · 요건 met · not_met · unknown · 저장 0) · `household.FixedCostIncreased` 구독(주거) · 글 6 · 파라미터 11. 남은 것: 원천 없는 트리거 · 홈 카드(S3) |
| `SRV-REQ-048` notification(S2c) · identity(S3a · S3b) · `DB-REQ-040` FR-1 · 2 · 3 · 5 | **in-progress** 2026-11-12 | Kotlin `notification` — 도메인별 설정(행 없음 = 꺼짐 · 주인 notification) · 구독 셋(`coach.DecisionChanged` · `savings.GoalReached` · `household.FixedCostIncreased`) · 2시간 억제 · 만료 정리 · coach 발행 창구(`coach.outbox` — 행은 Express, 릴레이는 플랫폼) · Express `notification` 은퇴 · 옛 표 drop. BFF `/api/app/me/notifications` · 셸 `/settings` 알림 패널. 남은 것: identity(S3) · 웹 알림 목록(F006) · 앱 푸시 | **S3a 2026-11-06**: Kotlin `identity` 첫 판(셸 설정 `user_domain_pref` — 고른 도메인 · 온보딩 끝 · 홈 순서 · 숨김) · BFF 온보딩 셋 · `PUT /home/layout` · 옛 3스텝 · 저축 `/goals/exists` 은퇴 · 셸 온보딩 · 설정 홈 카드 패널. 남은 것: 사용자 · 초대 코드 이동 · JWKS · `UserRegistered`(S3b) · 내보내기 · 삭제 · 분류 · 계측(S3c) — **S3c 2026-11-12**: FR-3 · 4 done(내 데이터 내려받기 · 계정 삭제 · `DB-REQ-040` FR-4 삭제 기록). 남은 것 ~~FR-6 · 7(S3d)~~ · HS 삭제(11-27) — **S3d 2026-11-13**: FR-6 · 7 done(`DB-REQ-040` FR-6 정정 표 주석 · 새 FR-7 `usage_day`) |
| `BFF-REQ-049` · `FE-REQ-058` 금융 팁 | **in-progress** 2026-11-05 | BFF `/api/app/tips`(공개 · 캐시 · IP 제한 · for-me 1.5초 · 닫기) · 팁 zone `/tips` · `/tips/[slug]`(ISR · `PublicShell` · 메타 다섯 칸 · 확인 필요 · 색인 = 서버 플래그) · 때맞춘 팁 카드(`@repo/ui`) 저축 · 가계부. ~~남은 것: 내 숫자 · 퀴즈 · LCP(S2b · 공개 직전)~~ **S2b(2026-11-05)**: 퀴즈 풀이 `POST /api/app/tips/:slug/quiz`(세션 있으면 기록) · `/tips/cards` 모음 · 바뀐 줄. ~~남은 것: 내 숫자(S2d) · LCP(공개 직전)~~ **S2d(2026-11-05)**: `GET /api/app/tips/:slug/my-numbers`(저축 · 가계부 → content) · 글 아래 내 숫자 칸(로그인일 때만 · 지연 청크). 남은 것: LCP(공개 직전) |
| `SRV-REQ-046` 가계부 서비스(S1) · `DB-REQ-038` | **in-progress** 2026-11-04 | Kotlin `household` — 지출(한 건 · 여러 건) · 한 줄 · 결제 문자 파싱(규칙만 · 원문 0) · 대략 합계 · 봉투(50/30/20 · 봉투) · 착지 구간(오늘 시작 기준 · 불변 발행 · 지난달 적중) · 홈 카드 · 이벤트 2. **S1b 2026-11-04**: 반복 템플릿 · 예정 워커(매시 · ShedLock) · 착지에 예정 · 월 마감(예산 사본 · `MonthClosed`) · 할부 띠. **S1c 2026-11-04**: 감정 태그 · 다음 날 만족 거울 · 노동시간(설정 표) · 무지출 달력 스티커. **S1d 2026-11-04**: 내가 고르는 챌린지(실패 상태 0) · 한 날 스티커 · 아낀 돈 → 저축 목표(출처 하나에 한 번). **S1e 2026-11-04**: 고정비 찾기 · 평소보다 큰 지출 · `FixedCostIncreased`. **S1f 2026-11-05**: 내 분류(만들기 · 고치기 · 보관 — 같은 `category` 열 · 난수 키) · 통장 쪼개기(템플릿 지출 = 급여 통장 · 몫은 서버). **S1g 2026-11-05**: 이야기 카드(달 · 해 — 줄 · 금액 · 몫 · 볼 수 있는 날은 서버, 저장 0 · V7 인덱스 하나). **S1h 2026-11-05**: 리볼빙 명세서 6개월 추정(잔액 × 비율 + 일할 수수료 · 지시 0 · 지출 합 밖) · 사람 장부(사람별 합 · 차액 0 · 이름 민감) · 해 경조사 봉투(V8 표 셋). 남은 것: 공제(S2 뒤). 남은 것: 공제(S2 뒤) · 고정비 · ~~감정~~ · 사람 장부 · ~~챌린지~~ · 이야기 카드 · 리볼빙 · 통장 쪼개기 · 사용자 분류(~~S1c~~ ~~S1d~~ S1e) — **정정 2026-11-04** 고정비 · 이상치(`FixedCostIncreased`)는 S1e 닫힘(`MONEY-S1e-household-fixed-cost-slice.md`), 나머지는 S1f — **정정 2026-11-05** 통장 쪼개기 · 사용자 분류는 S1f 닫힘(`MONEY-S1f-household-categories-accounts-slice.md`), 나머지(사람 장부 · 이야기 카드 · 리볼빙)는 S1g — **정정 2026-11-05** S1g 는 이야기 카드만 닫았다(`MONEY-S1g-household-story-slice.md`), 사람 장부 · 리볼빙은 S1h |
| `BFF-REQ-048` 가계부 뷰모델 · `FE-REQ-057` 가계부 zone(F4a · F4b · F4c · F4d · F4e · F4f · F4g) | **in-progress** 2026-11-04 | `/api/app/household/*` ~~9~~ ~~16~~ ~~23~~ ~~31~~ ~~33~~ ~~37~~ ~~38~~ 48 경로(S1h — 리볼빙 4 · 사람 장부 6)(S1g — 이야기 카드)(S1f — 내 분류 4)(S1e — 고정비 숨기기 · 되돌리기)(S1b 2026-11-04 — 템플릿 · 예정 확인 · 마감 / S1c — 감정 · 다음 날 · 노동시간 · 안 쓴 날 / S1d — 챌린지 · 한 날 · 아낀 돈 · 저축 목표에 보태기) · 저장 응답에 목표 시계(저축 goal-clock · 300ms → pending) · 깨진 JSON 메시지 버림 · 화면 `/household` · `/new` · `/budget` · `/month/[ym]` · `/story/[period]`(S1g) · `/revolving` · `/people`(S1h) · 가계부 탭 눌림 |
| `BFF-REQ-047` 저축 뷰모델 | **in-progress** 2026-11-03 | `/api/app/savings/*` ~~7~~ 12 경로(서버 숫자 그대로 — S1b 저울 · 확정 · 비상시 · 단위 둘) · 홈 저축 카드 원천 교체 · `/api/goals*` 410 은퇴. 남은 것: ~~저울~~ · 공동 · ~~`degraded`~~(S1a 닫힘) |
| `FE-REQ-056` 저축 zone(F3) | **in-progress** 2026-11-03 | `domain-savings` · `/goals` · `/goals/new` · `/goals/[id]` · 탭 활성 · 셸 목표 코드 삭제 · **S1b 2026-11-03**: 저울 · 장면(`ProgressScene`) · 실물 단위 · 비상시 · 놓친 달 · 도장판 · 엽서 · 첫 도장 미리보기. 남은 것: ~~저울 · 장면 · 실물 · 도장 · 엽서~~ 오늘 돈 · 공동 · 팁 카드 · 팬 차트 · ~~서버 렌더(`FE-REQ-013`)~~(닫힘 `0ef25f6b`) |
| `SRV-REQ-006` DDD 전환 | **done** (4/4단계) | `shared` Kernel + `layer-check` 훅·ESLint(1) · `coach/domain/policy` 추출 + 특성화 테스트 23건(2) · `news`·`market`·`portfolio` 이관(3, FR-32a) · **`coach` 통합(4, FR-32)**. 컨텍스트 **4개** · 동사형 유스케이스 **49개** · 공개 API **17개**. `modules` 15 → 12 → **8개**(원문 29파일 3,538줄 삭제). 테스트 18 → 85 → **137건**. 4단계에서 **같은 이름의 값이 경로마다 다르게 정의돼 있던 것**(기술 지표 주기 `m5` vs 무관)이 드러나 통일했다. 그 뒤 **미충족 8건을 닫았다**(§12) — **수익률 예측(`expectedReturn`) 제거**, 외부 호출 타임아웃·지수 백오프(캔들 수집 실패 **다수 → 0건**), `external/` 삭제, 한글 뉴스 언어 필터 복구, 공개 LLM 경로 요청 제한. 테스트 **153건**. 남은 12건은 전부 `ledger`(F001)·`DB-REQ-*`·**FR-33(`SRV-REQ-007`)**·프론트 계약을 기다린다. 상세는 `checklists/SRV-REQ-006.md` §10~§13 |
| `FE-REQ-010` F000 UI | **in-progress** (2026-10-30 FR-33 · 37 · 70~78 · 103 `/search` · 카운터) | 수리 9건(FR-1~9)·표시·접근성·반응형에 이어 **초대 코드·온보딩 3스텝(FR-20~26·64)이 닫혔다**. 슬라이스 셋이 생겼다 — `features/accept-invite` · `widgets/onboarding-flow` · `pages/onboarding`. **회원가입 화면은 구현된 적이 없었다**(경로만 `PUBLIC_PATHS` 에 있었다). 남은 것은 FR-63 과 **브라우저 화면 실측**이다. FR-63 은 `role="tablist"` 대신 `role="group"`+`aria-pressed` 로 갔다(탭이 아니다 — tabpanel 이 없다). `checklists/FE-REQ-010.md` · **홈 보유 아이콘 · 지출 막대 삭제**(2026-09-23, 목 제거) (온보딩 부분 **정정 2026-11-06(서버 S3a)** 옛 3스텝 온보딩 은퇴 — 도메인 선택(`SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4)) |
| `BFF-REQ-007` F000 FUNC | **in-progress** (2026-10-30 H절 FR-70~75 검색 · 409 전달 · 로그 가림) | D·E·F절(뉴스·관심 종목·`period`)에 이어 **G절(온보딩 3라우트·`register` 제거·rate limit)** · **A절 FR-1~5(동면 410, 2026-09-22)** 완료. **B절(홈 조립 — 동면 소스 제거 · `allSettled` · 뷰모델, 2026-10-27)** 완료. **C절(알림 1종 뷰모델 — 1종 필터 · 금액 제거 · 코드만, 2026-10-28)** 완료. A절 FR-6(1주 로그, 2026-09-29) 남음. **테스트 러너가 이 작업에서 처음 생겼다**(23건) |
| `BFF-REQ-008` F000 API | **in-progress** | 신규 **7개 전부** 열렸다(`watchlist` 3 · `news` · `portfolio/summary` · 온보딩 3). 제거 목록도 닫혔다. 동면 경로 410(FR-11)도 2026-09-22 닫혔다. 남은 것은 `packages/core` 타입 공유(FR-13 — `bff` 가 workspace 밖이다) · **보유 요약 `logoUrl` 추가**(2026-09-23) |
| `SRV-REQ-008` F000 FUNC | **in-progress** (2026-10-30 FR-80~87 종목 검색 · 추적 상한 · `HoldingProbe` — FR-87 개정 코인 + 국내) | 관심 목록·뉴스·`period`·포지션 요약에 이어 **초대(FR-1~7)·인증 축소(FR-10~12)·온보딩 상태(FR-13·14)** 완료. `auth` 가 DDD 컨텍스트로 섰고 `modules/auth` 를 지웠다. **알림 1종(FR-20~25, 2026-10-28 — `notification` 컨텍스트 · `kindGate` · 코드만 · 금액 없음)** 완료. `AssetType` 은 `kr_stock` 까지 F011 이 닫음 · `us_stock` · 환율 남음 |
| `SRV-REQ-009` F000 API | **in-progress** (2026-10-30 FR-30 · 32 · 33 검색 경로 · 409 두 수 · `tracked` — FR-30 개정 400 · 30자) | 2026-10-28 모르는 코인 차트도 404(캔들 두 읽기). `/api/portfolio/summary` · `period` 422 에 이어 **초대 2경로 · `/api/onboarding/status` · 제거 3경로(404)** 완료. **시세 개요 기간 7 · 순서 2 가 실제로 동작**(`periodChange` 추가 · 모르는 기간 422). **동면 410(FR-7·8, 2026-10-27 — 8경로 · 라우터 앞에서 가림)** 완료. **알림 1종(FR-12 · 13, 2026-10-28 — 생성은 공개 API 422 · 항목 `messageCode` + `params`)** 완료. 1주 로그(2026-11-03) 남음 (온보딩 부분 **정정 2026-11-06(서버 S3a)** 옛 3스텝 온보딩 은퇴 — 도메인 선택(`SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4)) |
| `SRV-REQ-007` 서버 정리 | **in-progress** 2026-10-27 | 동면 FR-10 · 12 · 13 · 14(등록 해제 · 410 · 코드 · 모델 유지 · 되살리기 1회 200). 되살리기에서 **동면 컨트롤러 셋이 동면 전부터 언제나 500**(라우터 바인딩) 발견 — 되살리는 PR 에서. 알림 FR-11(2026-10-28, `notification` 이관) 완료. **FR-1 레거시 모델 drop · FR-2 정정(중복 아님 — 서버 시세 잡 유지) 2026-10-30.** 삭제 FR-5 README 남음 |
| `FE-REQ-030` F006 웹 UI | **in-progress** 2026-10-27 | FR-3(`/tax` 진입 링크 0건 — 홈 브리핑 링크 제거)만. 나머지(3탭 · 홈 3블록 · 대화 · 포지션 등)는 F006 |
| `FE-REQ-011` F000 FUNC | **in-progress** (2026-10-30 FR-5~7 · 80~84 상한 인라인 · 보유 ★ · 검색어 주소) | **세션(FR-62 · 63)** — 로그인이 MSW 목이었던 것을 실제 계약으로, 401 이면 갱신 1회 후 재시도, 리프레시까지 죽으면 로그인으로(2026-09-23 · `checklists/F000-web-session.md`). 실시간 수신 표시(FR-11~14) — BFF 가 끊기면 헤더가 **"연결 끊김 · 재연결 중"** 이고 기준 시각을 쓰지 않는다. FR-10 은 수신 시각을 `wsClient` 에 두는 것으로 다르게 갔다. `checklists/F000-realtime-reliability.md` |
| `FE-REQ-012` F000 API | **in-progress** (2026-10-28 A FR-2 · E절 FR-40~44 — `ApiError` · 재시도 판정 하나 · 410 경고. 2026-10-30 D-2 FR-60~62 · 65 검색 · 상한 코드. 남은 것 B FR-10 · 12 · 13 · D-2 FR-63 · 64 · 66(북마크 · 목표 수량) · F FR-50 · 53) | 호출 배치에 **`login` · `refresh`** 추가(표에 없던 두 호출, 2026-09-23). WS 절(FR-24~26) — 참조 카운트 구독으로 **떠난 화면의 구독을 해제**한다(원래는 리스너만 뗐다). 재연결 3s→30s 백오프 · **MSW 목 전부 제거 · 목표 조회 BFF 실경로 · 공개 시세 서버 조회**(2026-09-23) |
| `FE-REQ-013` F000 PERF | **in-progress** | 첫 로드 실측(2026-09-23) — 리포트 134 → 109 kB · 상세 134 → 113 kB(목 게이트 제거 · 머리 서버 컴포넌트). ~~쿠키 세션(서버 조회)은 남음~~ **FR-80 쿠키 세션 done 2026-11-05**(1단계 `0ef25f6b` · 2단계 `721063fc`). `checklists/FE-REQ-013.md` |
| `DB-REQ-003` F000 마이그레이션 | **in-progress** 2026-10-30 | M1(`kr_stock`) · M3(초대 코드) · **M4(레거시 drop, 2026-10-30)** 실행. M2 실행 안 함 · M5 미국 주식 착수 때 · M6 미착수 |
| `BFF-REQ-010` F000 PERF | **in-progress** | WS 절 — 측정(FR-15) 18.9건/초. **throttle(FR-11)은 만들지 않는다는 판정.** 시세가 조용히 멈추는 경로 넷을 닫았다. 시세 개요 A절 — 가격 캐시 **히트율 0%** 를 재고 덧씌우기를 걷어냈다(FR-2 는 다르게) |
| `DB-REQ-017` F004 SCHEMA | **in-progress** | 판단 스냅샷 · 성적표 · 게이지 적중률 집계 테이블(슬라이스 1·2). `checklists/F004-symbol-judgment.md` · `F004-zone-gauge.md` |
| `SRV-REQ-024` F004 FUNC | **in-progress** | 종목 판단을 스냅샷으로 남겨 성적표 표본을 쌓는다 · `zone`(내 규칙 가격/관찰 구간) · 게이지 적중률(슬라이스 1·2) · **성적표 그룹 · 수익률 분포 · 적중/실패 동등**(슬라이스 11) · **저장 추천 게이트 · 익절 거리 · 행동 기록 코드**(슬라이스 12) · **재생성 쿨다운**(슬라이스 13) |
| `SRV-REQ-025` F004 API | **in-progress** | `GET /ai-coach` 에 `modes.*`(판단 · `renderable` · `zone`) · `gaugeTrackRecords` · `disclaimer`. `confidence` 없음. explain 인증 · 게이트 먼저 · abort, preflight `stopLossRate` · `maxLossOfTotalRate`(슬라이스 10). **`/api/coach/scoreboard` · `?groupBy=signalType`**(슬라이스 11). **`/api/coach/detail`** · `gapFromCurrent` · `factCode`(슬라이스 12). **`generate` 202 · 쿨다운 429 · `/api/coach/generation-status` · 프로필 영속화 · 기본 모드**(슬라이스 13) · preflight 목표 도달 시 손익 `targetGainAmount` · `targetGainRate`(FR-65) · 자산군을 시세로 · 같은 자산군 분모(FR-66, 2026-10-29) |
| `BFF-REQ-023` F004 FUNC | **in-progress** | `/api/app/ai-coach/detail` = `SymbolCoachViewModel` · 두 모드 한 응답 · 기본 라벨 제거(슬라이스 3). `explain` 인증 뒤로(슬라이스 5). `checklists/F004-bff-symbol-judgment.md` · `F004-bff-upstream-errors.md` · **코치 리포트 · 생성 상태 · 429 본문**(슬라이스 14) |
| `BFF-REQ-024` F004 API | **in-progress** | 모드 블록 `renderable` 판별 union. **FR-30 `packages/core` 닫힘**(`@repo/core/coach`, 사본 — BFF 는 workspace 밖) |
| `BFF-REQ-025` F004 UPSTREAM | **in-progress** | 2026-10-28 `AppError` 선택 `code`. 면책 없으면 502 · 모드 계약 깨지면 `null`. **서버 4xx · `Retry-After` 보존**(main 은 500) · `explain` 토큰 · 20s · 동시 2 · GET 재시도 1회(슬라이스 5). `generate` 1s · 202 는 서버 대기 |
| `BFF-REQ-026` F004 PERF | **in-progress** | p95 32ms · 클라이언트 종료 시 upstream 취소(코드 — 서버 로그 미확인) · `explain` 동시 2 초과 즉시 429(슬라이스 5) |
| `FE-REQ-026` F004 UI | **in-progress** | **L절 화면 마감**(2026-09-23 — 헤더 위계 · 요약 지표 · 카드/표 마감 · 하단 면책 띠). **K절 우측 AI 코치 패널**(슬라이스 4) · **L절 상세 분석 `/investments/[symbol]` + ⑦**(슬라이스 6) — 차트 구간 선 · 코치 카드 · 해설 · 수익 플랜. **주문 전 체크**(슬라이스 16, 2026-10-29 — 상주 카드 · 좁은 폭 바텀시트 · Hero 링크 · 목표 도달 시 손익). **M절 코치 리포트 `/coach/report` · 추천 게이트 카드 · 재생성**(슬라이스 15 — 성적표 표 · 근거 상세 · 피드백 · 성향 남음 → 근거 상세 슬라이스 17 · 성향 슬라이스 18 로 닫힘, 피드백 남음). `checklists/F004-fe-coach-panel.md` · `F004-fe-detail-page.md` · `F004-fe-coach-report.md` · **M절 후속 — 진입 투자 화면 · 행 클릭 · 이름 링크 · 머리 서버 렌더 · 참고 화면 실측 디자인**(FR-119 · 140 개정) **판정 근거 상세 `/coach/signals/[signalType]`**(슬라이스 17, 2026-10-30 — FR-141 · 142). **I절 설정 화면 `/settings`**(슬라이스 18, 2026-10-30 — FR-80 개정 · 81 · 82). **FR-132 기간 탭 6개(1주)**(슬라이스 19, 2026-10-30 — 서버 `week`). **FR-166 주의할 점 종목별 칩**(슬라이스 20, 2026-10-30). |
| `FE-REQ-027` F004 FUNC | **in-progress** | (2026-09-23 to-do 에서 옮김) 게이트 재확인 `renderGate` · 쿨다운 서버 판정 · 폴링 중단 4 · 코드 → 문장 · 부분 실패(슬라이스 15). 패널 · 상세 FR-80~93 은 슬라이스 4 · 6 · FR-95 같은 컴포넌트(판정 근거 상세, 슬라이스 17 · 2026-10-30) |
| `FE-REQ-028` F004 API | **in-progress** | 패널 클라이언트 조회 · 키에 모드 없음 · 취소. 모드 전환은 `history.replaceState`(FR-83 개정) — 실측 요청 0건. 해설 버튼만 · 재시도 0 · 20s · 연타 1건(슬라이스 6). 상세도 클라이언트 조회(FR-84 다르게) · 리포트 조회 · 재생성 202 → `generation-status` 폴링 · 429 남은 시간(슬라이스 15) |
| `FE-REQ-029` F004 PERF | **in-progress** | `/investments` First Load 135 → 136 kB · 취소 6~8/11. 상세 차트 p95 534ms · CLS 0.004(슬라이스 6). 행 선택 p95 · 표 리렌더 미측정 · **상세 113 kB · 리포트 109 kB**(슬라이스 15 후속, 중간 회귀 161 kB 닫음) |
| `FE-REQ-034` F004 CHART | **in-progress** | 상세 분석 차트를 자체 구현 캔버스 차트(`@repo/ui/tradingChart`)로 — 캔들 · 이동평균 4 · 거래량 · 십자선 · 이동/확대 · 실시간. 포인터 이동 0.66ms · 1000봉 다시 그리기 4.1ms · CLS 0.001. 프리뷰 실시간 봉 버그 · 일봉 시각 NaN 수정, `lightweight-charts` 제거. 첫 페인트는 서버 차트 응답 요동에 걸림. `checklists/FE-REQ-034.md` |
| `FE-REQ-035` F004 CLEANUP | **done** | 부채 정리 — axios 직접 호출 0 · `no-restricted-imports` 금지 · 의존성 제거(axios 든 지연 청크 gzip 21.5 KB 제거, First Load 변화 0). 봉 병합 → `@repo/core/market` + vitest 11(슬라이스 8) |
| `FE-REQ-036` F004 ZONE BAND | **done** 2026-10-29(머지 `7bd0da9` · 전수 조사로 이동) | 관찰 구간을 상세 · 패널 차트에 띠 + 이름표(`관찰 구간 … · 예측 아님`)로. 패널 차트 범위 = 캔들만. 상세 차트 버튼 캡슐. 차트 청크 +0.9 KB gzip(슬라이스 9) |
| `SRV-REQ-036` F006 MARKET SUMMARY | **done** | `GET /api/investment/market/summary` — 종목은 설정(`MARKET_SUMMARY_SYMBOLS`), `wide_move` 태그 · 등락 금액은 도메인, 5분봉 1분 캐시 · 부분 실패(F006 슬라이스 1) |
| `BFF-REQ-035` F006 MARKET SUMMARY | **done** | `/api/app/market/summary` 뷰모델(계산 없음) · WS `price_update.change24hAmount`(거래소 값) |
| `BFF-REQ-036` F000 CLEANUP | **done** | 부채 정리 — 서버 4xx 보존을 error middleware 한 곳으로(컨트롤러 8곳, 만료 토큰 500 → 401) · 동면 경로 410 · Upbit 지연 연결 · 규칙 4곳 |
| `FE-REQ-037` F006 MARKET SUMMARY | **done** 2026-10-29(머지 `504c1ff` 외 · 전수 조사로 이동) | 투자 화면 시장 요약 띠 — 대표 1 + 항목 9(3열) + 오늘의 시장(종목 수 · 뉴스), 영역 스파크라인 · 점선 기준선(`@repo/ui` Sparkline 확장). 프론트 종목 상수 0 · First Load 변화 0 |
| 나머지 123개(2026-09-11 기준) | to-do | 2026-10-29 실제 영역 `to-do/` 는 73개(SRV/DB 31 · BFF 12 · FE/RN 30) — 전수 조사로 일부를 in-progress 로 옮겼다 |

**P0 아키텍처 전환 3개(FE)가 끝났다.** `FE-REQ-007`→`008`→`009`.
**셋 다 `done/`이다.** `009`는 수용 기준을 전부 만족했고, `007`·`008`은 남은 항목이
**판정 대상이 존재하지 않아 이 REQ 안에서 닫을 방법이 없는 것들**이다 — 각각 담당 REQ 가
정해져 있고 체크리스트 §미충족 표가 "언제 닫히나"를 명시한다.

> **예외 하나를 숨기지 않는다.** `FE-REQ-008` §6-4 — 인증 토큰이 아직 `localStorage`에 있다.
> 명시된 AC 인데 구현하지 않았고, 사유는 "부를 BFF 가 없다"다. **`FE-REQ-013`이 닫는다.**
**F000 이 시작됐다 (2026-09-18).** 첫 **수직 슬라이스**(관심 종목 탭)를 서버→BFF→프론트로
관통시키고, 이어서 `FE-REQ-010` 의 수리 9건까지 닫았다. 범위와 근거는
`requirements/specs/done/F000-watchlist-tab-slice.md`, 전 영역 통합 검증은
`requirements/reports/checklists/F000-watchlist-tab.md` 에 있다.

> **그 과정에서 죽어 있던 경로 셋이 드러났다** — `ListWatchlist` 가 `Decimal` 을 문자열로
> 내보내고 있었고, `/portfolio/internal/update-prices` 를 **아무도 부르지 않아** 보유
> 평가금액이 영원히 0 이었고, 목표 추가 제출이 `console.log` 두 줄이었다. 셋 다 빌드·
> lint·타입체크를 통과하고 있었다. **소비처가 없는 계약은 검증되지 않는다.**

*~~*두 번째 수직 슬라이스가 끝났다 (2026-09-18).** 초대 코드 · 온보딩 3스텝을 서버→BFF→~~ **정정 2026-11-06(서버 S3a)** 옛 3스텝 온보딩 은퇴 — 도메인 선택(`SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4)
프론트로 관통시켰다. 범위와 근거는 `requirements/specs/done/F000-invite-onboarding-slice.md`,
전 영역 통합 검증은 `requirements/reports/checklists/F000-invite-onboarding.md` 에 있다.

> **공통 수용 기준 하나가 실제로 열려 있었다.** §6 의 "초대 코드 없이 계정이 생성되지
> 않는다"에 대해 `POST /api/auth/register` 가 이메일만 받으면 누구에게나 계정을 주고
> 있었다. 지금은 그 경로가 404 이고, 계정을 만드는 함수가 `InviteCodeStore.redeem`
> 하나인데 그것은 **코드 점유 없이 성공하지 않는다** — 규율이 아니라 구조다.

> **또 하나의 죽은 경로가 드러났다** — `ACCESS_TOKEN_KEY` 를 **읽는 코드만 있고 쓰는
> 코드가 없었다.** 로그인에 성공해도 `authHeader()` 가 빈 객체라 `/api/app/*` 를 부르는
> 화면이 전부 401 이었고, 화면은 그것을 "데이터 없음"으로 그렸다. 빌드·타입체크·lint 를
> 통과한 채였다. **읽는 쪽만 있고 쓰는 쪽이 없는 계약도 검증되지 않는다.**

컨텍스트가 **6개**가 됐다 — `news`·`market`·`portfolio`·`coach` 에 `auth` 와 조합
컨텍스트 `onboarding` 이 더해졌다. `modules` 는 8 → **7개**(`auth` 삭제).

**세 번째 수직 슬라이스 — 실시간 시세 신뢰성 (2026-09-21).** 결정으로
**Investment 쪽을 먼저** 한다. 범위는 `requirements/specs/done/F000-realtime-reliability-slice.md`,
검증은 `requirements/reports/checklists/F000-realtime-reliability.md`.

> **에러 없이 틀린 것을 보여주던 자리 다섯.** 헤더가 멈춘 시세를 초록 점과 기준 시각으로
> 그렸고, BFF 가 WS 연결을 토큰으로 키잉해 **같은 사용자의 두 번째 탭이 첫 탭을 굶겼고**,
> Upbit 가 구독 요청을 **대체** 방식으로 처리하는데 추가분만 보냈고, 서버가 꺼지면 WS 가
> 0건을 보냈고, SIGTERM 을 받은 WS 프로세스가 **40초 넘게 살아서** 옛 코드로 시세를 보냈다.
> 서버는 기동 429 가 985 → **0건**이 됐다 — `SRV-REQ-006` 체크리스트의 "캔들 수집 실패
> 0건"이 한 회차만 본 거짓이었고, 이제 재현된다.

남은 F000 묶음은 **동면 route 410**(`SRV-REQ-009` FR-7·8 · `BFF-REQ-007` A·B절 — **BFF A절은 2026-09-22, 서버 · B절은 2026-10-27 닫힘**, 아래)과
~~**알림 2종**~~ **알림 1종**(`SRV-REQ-008` FR-20~25 · `BFF-REQ-007` C절 — **2026-10-28 닫힘**, 아래)이다. Investment 쪽 다음 후보였던
`AssetType` 3값(`DB-REQ-003` · `SRV-REQ-008` FR-32)은 F011 이 이미 닫았고(`kr_stock` — `us_stock` 은 미국 주식 착수 때), `FE-REQ-012` A절(`period` enum)은
**2026-10-28 에러 정규화와 함께 닫힘**(아래).

**네 번째 수직 슬라이스 — 시세 표 필터 · 기간 변동률 · 레이아웃 (2026-09-21).** 범위는
`requirements/specs/done/F000-market-table-slice.md`, 검증은
`requirements/reports/checklists/F000-market-table.md`.

> **버튼은 반응하는데 목록이 같았다.** 기간 7개는 서버가 `period` 를 읽지 않았고, "오름차순"은
> 빈 문자열이라 내림차순으로 받았다. BFF 는 **다른 프로세스에서만 차는 캐시**를 읽어 히트율
> 0% 로 돌았다. 레이아웃은 2026-09-18 에 375/390/1440 만 보고 닫아 1280 에서 페이지가 가로로
> 밀리던 것을 놓쳤다.

**BFF 부채 정리 슬라이스 (BFF, 2026-09-22)** — `BFF-REQ-036` · `BFF-REQ-007` A절 · `BFF-REQ-008` FR-11. 범위
`F000-bff-cleanup-slice.md`, 검증 `checklists/F000-bff-cleanup.md`. 서버 4xx 를 컨트롤러 8곳이 제각각 옮기거나 500 으로
뭉갰다 — **토큰 만료 401 이 "서버 오류"로 보였다.** error middleware 한 곳으로 모았다. 동면 경로는 규칙만 410 이고
살아 있던 proxy 를 410 으로 바꿨다(서버 쪽 `SRV-REQ-009` FR-7·8 은 2026-10-27 아래 슬라이스에서 닫힘).

**F000 동면 410 · ADR-002 잔재 슬라이스 (서버 · BFF · FE, 2026-10-27, `chore/adr-002-remnants`)**.
범위 `F000-dormant-410-slice.md`, 검증 `checklists/F000-dormant-410.md`. 기획서 상태 정리(10-26)에서 찾은 셋: 서버 동면 경로가
살아 있었고(`SRV-REQ-009` FR-7 · 8 · `SRV-REQ-007` FR-10~14 → 8경로 410), BFF 홈 조립이 그 경로를 `Promise.all` 로 불렀고
(`BFF-REQ-007` B절 → `allSettled` · 뷰모델 — 서버와 한 PR), 홈에 `/tax` 링크가 남아 있었다(`FE-REQ-030` FR-3 · `FEATURE-006` FR-4).
되살리기 테스트가 **동면 셋이 동면 전부터 언제나 500** 이었음을 찾았다 — BFF `/api/app/home` 은 main 에서도 실패하고 있었다(소비처 0건).
남은 것: 1주 로그(2026-11-03) · ~~`apps/web-tax` zone 존속~~ **정정 2026-11-02** — 닫힘: zone 을 도메인으로 다시 긋고(`ADR-005`) `apps/web-tax` 를 지웠다(`FE-REQ-052`).

**F000 알림 1종 슬라이스 (서버 · BFF, 2026-10-28, `feat/f000-notification-kind-gate`)** — 동면 410 다음 F000 마지막 묶음.
범위 `F000-notification-kind-gate-slice.md`, 검증 `checklists/F000-notification-kind-gate.md`. 알림을 만드는 곳(코치 판단 변화)이
테이블에 직접 `decision_change` + 완성 문장을 써서 규칙을 걸 자리가 없었다 → `notification` 컨텍스트 · 공개 API 하나 · 관문 셋
(`kindGate` · 코드 형식 · 금액 인자). 목록 · 안 읽은 수 · 읽음이 `signal_update` 만(F006 `SRV-REQ-028` FR-94 · `DB-REQ-022` FR-81~83 앞당김).
BFF `alerts.viewmodel` 이 한 번 더 거른다 — 실경로에서 서버가 실은 금액 문자열을 막았다. 남은 것: 알림 화면 · i18n(F006).

**F000 웹 API 에러 정규화 슬라이스 (FE, 2026-10-28, `feat/fe-req-012-error-normalize`)**.
범위 `F000-api-error-normalize-slice.md`, 검증 `checklists/F000-api-error-normalize.md`. 슬라이스마다 있던 에러 클래스 9개를 `shared/api`
`ApiError { status, code, retriable }` 하나로(`FE-REQ-012` E절 FR-41~44), 코치 훅 10곳 · 국내 쿼리 · 전역 기본값의 재시도 판정을
`retryWhileRetriable` 하나로 — **전역 기본값이 4xx 를 두 번 더 불러** 상세 차트 404 · 422 가 4.2초 뒤에야 실패로 보였다(실측 요청 4 → 2, 1.0초).
429 는 재시도 대상에서 뺐다(`Retry-After`). `apiFetch` 410 개발 경고 · 코인 차트 `ChartPeriod` enum(A절 FR-2, 서버의 2종). BFF · 서버 변경 없음.
 뒤 같은 브랜치 후속: 실측 중 찾은 서버 **모르는 코인 차트 500 → 404**(`SRV-REQ-009`, `ffc0732` 가 빠뜨린 캔들 두 읽기)
BFF `AppError` 선택 `code`(차트 주기 422 `MARKET_CHART_PERIOD_UNSUPPORTED`, `BFF-REQ-025` · `007`) · `ApiError` 를 `@repo/core/http` 로 옮겨 단위 17건 ·
운영 빌드 재시도(404 요청 1) · 로그인 · 거래 기록 오류 문구 실화면 — 미검증 0.

**로컬 전체 기동 · 상태 `OPS-002` (2026-11-02, 같은 브랜치 `feat/f008-explain-citations`)**.
`ops/salt.sh up | status | down | restart | logs | plist`. 뉴스 워커 · BFF REST · WS · 시세 워커를 서버 · 예측처럼 launchd 상시로. `status` 가 마지막 뉴스 · 시세 시각으로 "떠 있는데 안 모으는" 것을 잡는다.
뉴스 302건 수집 확인(09-29 뒤 처음). launchd 등록 2026-11-02 10:07 — 전부 상시 · 뉴스 · 시세 ok.
새 맥 이전(2026-11-16, `OPS-002-new-mac-setup-slice.md`) — 런타임은 폴더 버전 파일이 정한다 · launchd 에 실제 node 경로 · RabbitMQ brew · Compose 기동 결함 수정.
예측 실행 트리(2026-11-17, `OPS-005` **done**) — launchd 예측 배치는 개발 트리가 아니라 머지된 main 고정 `~/.salt-run` 에서 · 매시 live 끝에 따라감 · `ops/salt.sh sync`.
수집 모니터(2026-12-02, `OPS-006` **in-progress** — 구현 · 장중 실화면 남음) — 서비스 밖 로컬 웹 앱 `ops/collect-monitor/`(127.0.0.1:4090, launchd 상시 · 읽기 전용 역할 `collect_monitor_ro` · 문턱은 `collectors.json` 한 곳 — `salt.sh status` 도 같은 판정). 실시간 수집기 약 40 + 백필 9 를 그라파나 같은 판정 띠 → 묶음 표 → 상세로. 기대 시각 신선도 · 백필 헛돌기 멈춤 · 공통 원인 억제 · 상태가 바뀔 때만 알림. 도구는 자체 앱(그라파나 비교는 `requirements/reports/research/reports/SALT 수집 모니터링 대시보드 설계.md`). 로그 회전 결함은 `OPS-007`(#240 done).
신규 상장 null 가격(2026-12-02, `BFF-REQ-058` in-progress · 서버 짝 `SRV-REQ-067`, 루트 `F000-new-listing-null-price-slice.md`) — 거래 전 티커 가격 null 이 BFF 캐시 · 서버 묶음 갱신(5초마다 500)으로 흘렀다. BFF 는 유한한 가격만 캐시 · 송신.
로그 회전(2026-12-02, `OPS-007` **done**) — `ops/lib-run.sh` 가 날짜 파일(`<이름>.log.YYYY-MM-DD`)에 이어 쓰고 `<이름>.log` 는 오늘 파일 링크 · 보관 14일. 옛 `rotatelogs -n 5 … 20M` 은 재기동마다 `.1` 을 비워 11-20 ~ 12-02 서버 로그가 없었다.
실행 원장(2026-12-02, `SRV-REQ-066` · `DB-REQ-047` in-progress, 루트 `OPS-collector-run-slice.md`) — 서버 스케줄러 락 · 뉴스 워커가 회차마다 `collector_run` 한 행(ok · failed · skipped · 백필 위치 전/후 · 남음). 30초 모아 쓰기 · 30일. 수집 모니터의 바닥.
KIS 한도 초과율(2026-12-02, `SRV-REQ-071` **in-progress** — FR-6 결정 대기, 루트 `OPS-kis-rate-limit-slice.md`) — `SRV-REQ-057` FR-3 ≤ 1% 를 이어받음. 로그 원인(같은 키 다른 프로세스 0 · 평균 속도 무관 · 초과가 몇 초씩 몰림) · 실제 페이서 재생(모형 셋)에서 받는 양 · 대기를 안 깎는 ≤ 1% 안 없음 → 새 신호만 쉬기(손해 0)만 켜고 감속 창은 `KIS_ADAPTIVE_PACING` 스위치(기본 꺼짐). 결정: 지금 그대로 · 1.3초 간격(대기 약 13배) · 동시 2 실측.
국내 5분봉 다시 받기(2026-12-02, `SRV-REQ-073` · `DB-REQ-049` **in-progress** — 마이그레이션 적용 대기, 루트 `OPS-kr-minute-refetch-slice.md`) — 마감 뒤 회차마다 같은 60 종목·일 · 약 231 KIS 호출(오늘 53 · 마감 분봉 없는 날 4 · 거래 정지 3) · 합류 백필 15분마다 오늘. 받음 표 `kr_minute_day_mark` + 규칙 한 곳(DB 봉 ≥ 표 · 마감 분 있음 또는 뒤 날에 받음 → 건너뜀) · 빌린 락 회차 진척을 바깥 스케줄 행에도(모니터 B4). 실 DB 재생: 같은 날 다음 회차 61 → 1 · 마감 뒤 하루 약 1,290 → 240호출.
코인 판단 입력 셋(2026-12-02, `SRV-REQ-067` · `068` · `069` in-progress, 루트 `F010-coin-judgment-inputs-slice.md`) — 시세 일괄 반영이 숫자 아닌 행만 건너뜀(신규 상장 null 하나가 배치 500) · 코인 판단 대상 고정 유니버스(거래대금 상위 30 · 일봉 ≥ 60 · UTC 날 고정 — 원장 코인 행 11-20 뒤 0) · 코인 심리 매시 계산 + 120분 신선도(11-16 뒤 멈춤 · 보름 지난 값이 국면 재료). 운영 반영은 재기동 뒤.
라이브 원장 늦은 봉(2026-12-02, `FC-REQ-030` in-progress, 루트 `F010-ledger-pending-bar-slice.md`) — 모니터 첫 알림 예측 F1 · F2 · F3 의 뿌리. `target_weight_live` 가 수집이 늦은 주를 `missing_bar` 로 불변 원장에 박아 12-01 부터 매일 `LedgerMismatch` → 봉이 들어온 뒤에만 쓴다. 원천 상태 부분 실패 · 바이낸스 선물 전용 종목 현물 400 도 같이. 원장 5행 · `kis_hourly` 삭제는 사용자 손.

**돈 관리 앱 S2d — 금융 팁 내 숫자로 다시 읽기 · 고정비 증가 → 월세 세액공제 (서버 · BFF · FE, 2026-11-05, `feat/srv-req-047-s2d-tips-my-numbers`) — done**. 3a 다음 칸 둘 중 금융 팁 S2d(기능 먼저 — S2b 와 같은 판단). S2b 가 남긴 셋 중 홈 카드(S3)를 뺀 둘.
범위 `MONEY-S2d-tips-my-numbers-slice.md`, 검증 `checklists/MONEY-S2d-tips-my-numbers.md`. 서비스를 넘는 읽기는 BFF 순서(저축 목표 · 가계부 급여 → content 계산 · 저장 0) · 못 읽은 원천 · 앱이 모르는 요건은 늘 "모름" · 숫자는 제도 파라미터 표에서만 · 칸은 로그인일 때만 부르는 지연 청크(글 HTML 은 사람마다 같다). DB 변경 없음.
커밋 `1a85dd2b`(서버) · `633057ad`(BFF) · `c7508e54`(FE). 결함 둘 고침(390 요건 간격 · 조회 훅 +6 kB → 지연 청크 117). 다음 칸 서버 S2c(notification).

**돈 관리 앱 S2c — notification 서비스 이전 · 도메인별 알림 설정 기본 꺼짐 (서버 · DB · BFF · FE, 2026-11-06, `feat/srv-req-048-s2c-notification`) — done**. 3a 다음 칸 서버 S2c — 첫 기존 컨텍스트 이전(은퇴 경로).
범위 `MONEY-S2c-notification-slice.md`, 검증 `checklists/MONEY-S2c-notification.md`. 알림은 켠 도메인에서만(행 없음 = 꺼짐 · 설정 주인 notification — `DB-REQ-040` FR-3 정정) · 세 도메인이 같은 길(이벤트 → notification) · Express coach 는 브로커 없이 `coach.outbox` 행만 · MonthClosed 는 구독하지 않음(사용자가 한 일).
커밋 `9cee4715`(Kotlin) · `33e949e8`(Express 은퇴 · drop) · `2fa68f61`(BFF) · `f1a3c64c`(FE). 실화면 결함 셋 고침(토글 열 · 로그아웃 빈 패널 · 자리 칸 높이). 다음 칸 서버 S3(identity).

**돈 관리 앱 S3a — identity 서비스 첫 판 · 도메인 선택 온보딩 · 홈 카드 순서 · 숨김 (서버 · DB · BFF · FE, 2026-11-06, `feat/srv-req-048-s3a-identity`) — done**. 3a 다음 칸 서버 S3 — 몫이 넓어 셋으로 나눈 첫째(사용자가 보는 셸 기능).
범위 `MONEY-S3a-identity-shell-slice.md`, 검증 `checklists/MONEY-S3a-identity-shell.md`. 고른 것만 묻고(투자를 안 고르면 투자 질문 0) 고른 것만 홈에(저장 전 기본값도 서버) · "끝"은 첫 기록으로 넘어갈 때 사용자가 정한다 · 옛 3스텝(Express 조합 컨텍스트 · 저축 프로브)은 은퇴 · 편집은 `/settings`(홈은 읽기 전용).
커밋 `fc0207cb`(Kotlin identity) · `7f2ba1ed`(은퇴) · `066ba971`(BFF) · `c1baa77a`(FE). 결함 하나(설정 패널이 저장 중 클릭을 버림 — 알림 패널도 같은 원인) 규칙으로 고침. 다음 칸 서버 S3b(사용자 · JWKS) 또는 S3c(내보내기 · 삭제).

**돈 관리 앱 S3b — 사용자 · 초대 코드 identity 이전 · RS256 발급 + JWKS · 이중 검증 · UserRegistered (서버 · DB · BFF, 2026-11-12, `feat/srv-req-048-s3b-identity-users`) — 구현 · 적용 끝(옛 HS 삭제 11-27 남음)**. F016 · F017 · F018 이 끝나 3a 다음 칸.
범위 `MONEY-S3b-identity-accounts-slice.md`, 검증 `checklists/MONEY-S3b-identity-accounts.md`. 토큰 발급자를 Express → Kotlin identity(접근 · 갱신 · 게스트 = 같은 키 · 다른 `aud`) · 옛 HS 는 설정 끝 시각(11-27)까지 · 판정 표 두 벌(플랫폼 · Express) 같은 경계 · Express `auth` · `modules/user` 삭제 · BFF 라우팅 값 둘.
확인 중 결함 여섯 그 자리에서(공개 경로 `Bearer undefined` · 발급 스크립트 둘 · 만료 게스트 문구 · 반쯤 옮긴 상태 FK · 옛 리밸런스 P2002). ~~남은 것: Prisma 마이그레이션 적용(승인)~~ 적용 11-12. 남은 것: HS 삭제(11-27) · 다음 칸 S3c.

**돈 관리 앱 S3c — 내 데이터 내려받기 · 계정 삭제 (서버 · DB · BFF · FE, 2026-11-12, `feat/srv-req-048-s3c-identity-export-delete`) — done**. S3b 머지(#177) 뒤 3a 다음 칸. S3c 를 둘로 나눠 내보내기 · 삭제만(분류 · 계측은 S3d).
범위 `MONEY-S3c-identity-my-data-slice.md`, 검증 `checklists/MONEY-S3c-identity-my-data.md`. 스키마의 모든 표 = 사람 행 목록 또는 이유 있는 개인 데이터 아님(빠지면 시험이 깸) · 접근 토큰 + 지우기 허가(비밀번호 다시, `aud` salt-erase) · BFF 순서 · 계정 마지막 · 삭제 기록 사람 칸 0 · 발행 원장은 허가된 DELETE 만 · 내보내기는 전부 아니면 실패 · 저장 0.
결함 셋 그 자리에서(지운 계정 갱신 · 내보내기 시각 KST · 변이 생존 둘). 변이 8/8 · 실스택 · 실화면. 다음 칸 S3d(분류 · 계측).

**F017 해설 지난 날 — 어제 해설과 그 뒤 · 오늘 해설이 어제를 안다 (서버 · BFF · 웹, 2026-11-26, `feat/ai-commentary-history`) — 구현 중**.
범위 `F017-explanation-days-slice.md`. `SRV-REQ-063`(거래일 지문 · 최근 흐름 재료 `explain-prompt@5` · 보존 5 + 30일 날마다 1 · `GET /api/ai-coach/explanation/history`) · `BFF-REQ-057`(중계) · `FE-REQ-079`(`browse-explanation-days`). 원인 실측: 지문에 가격이 없어 판정 · 관측이 같으면 −9.87% 날(11-25)에도 해설 0 · 재료 등락은 전일 대비 하나.

**F017 코인 회사 사정 결함 — 기사 종목 태그 · 켜진 코인 매체 RSS 를 AI 경로 제목으로 (서버 · ops, 2026-12-02, `fix/srv-req-072-coin-news-coverage`) — 구현 중**.
범위 `F017-coin-news-coverage-slice.md`. `SRV-REQ-072`(태그 규칙 한 곳 `coin-tag@2` — 코인 마스터 사전 · 저장 직전 · 켜진 코인 매체 RSS 항목 → AI 경로 제목 · 원문 주소당 추출 한 번 · 덮임 = 이어진 주소 본문 1시간 안). 원인 실측: 결함 75종목 중 50곳 태그 0 · 옛 태그 `ETF` 390 · `BIT` 311 · 토큰포스트 구글 제목 중앙 +611분(우리 RSS +11분). 결함 종목 켜진 매체 제목 0 → 33 · 정밀도 99/100. 남은 42종목은 원천 공백 — 결정 대기 A~D.
**F017 KIS '인포스탁' 모음 원천 — 켜진 매체 덮임률 분모 바로잡기 (서버 · ops, 2026-12-02, `fix/srv-req-070-infostock-source`) — 구현 · 재기동 실측 남음**.
범위 `F017-infostock-aggregate-source-slice.md`. `SRV-REQ-070` in-progress(KIS 제공처 '인포스탁' 을 매체가 아니라 모음 원천으로 — 인포스탁데일리 RSS 에 있는 기사만 그 매체 행 · 나머지는 매체 없이 unmatched). 켜진 매체 덮임 18%(149/821) → 예상 90%(149/166, 국내 93% · 코인 74%). `OPS-004` 걸침(덮임 줄 `모음` 몫).

**F016 국내 제목 구멍 — 맥이 자는 동안 버려진 제목을 적고 메운다 (서버, 2026-12-01, `fix/kr-news-title-gap`) — 구현 중**.
범위 `F016-kr-news-title-gap-slice.md`. `SRV-REQ-064`(매분 수집이 못 닿은 구간을 `kr_news_title_gap` 에 적음 · `FillKrNewsTitleGaps` 가 백필 회차에서 먼저 메움 · 남으면 1년 백필 건너뜀). 원인 실측: 맥 수면 4일 · 11-30 제목 160건(평일 1,800건 안팎). 2026-12-02 `SRV-REQ-065`(1년 백필이 10-28 에서 2주 헛돎 — 원천이 시각 `000000` 을 그날 맨 끝으로 읽는다 · 자정은 전날 `235959` · 백필 위치는 뒤로만).

**F017 v4 순서 3a — 장중 기저율 1시간 · 4시간 5분봉 · 이력 쌓기 (예측 · 서버 · DB · ops, 2026-11-16, `feat/f017-v4-s3-intraday-base-rate`) — 구현 · 데이터 대기**.
범위 `F017-v4-stage3-intraday-slice.md`, 검증 `checklists/F017-v4-stage3-intraday.md`. 사전등록 `@2`(1시간봉) 실행 전 철회 → `base-rate@3`(5분봉 · 코인 9 · 국내 7 조건). 코인 업비트 5분봉 2024-11 백필(forecast `price_bar`) ·
국내 서버 5분봉 보관 400일 + KIS 일별분봉 1년 밤 백필 · VI 400일 · 뷰 `horizon_unit` · `v_kr_vi_export` · 통계 매일 · 문턱 5분(`forecast-intraday`) · 서버 1h · 4h 칸. 결함 하나(소형 묶음 부동소수 — `@1` 에도 남음, 결정 대기).
남은 것: 코인 실숫자 11-17 아침 · 국내 11-19 전후 · VI 2027-02.
3b 같은 날 — 사건 반응 창 · 선반영 삼분위(`event-window@1` → `@2`: DART 백필 게시 시각 결함) · 국내 ok 41(DART) · 원인 카드 비교 칸 · `@1` 일봉 소형 묶음 결함 고침.

**F017 v4 순서 5 — 원인 스냅샷 · 온톨로지 네 층 · 원인 설명 채점 (서버 · 예측 · DB, 2026-11-16, `feat/f017-v4-s5-ontology-cause-scoring`) — 구현 · 판정 대기**.
범위 `F017-v4-stage5-ontology-slice.md`, 검증 `checklists/F017-v4-stage5-ontology.md`. **5b-2 원천 확대** — 원천 열넷 · 엔티티 3.7만 · 관계 4.3만 · 사실 9.5만 · 3홉 p95 95ms(허브 규칙). 5a 서버가 패널 원인을 결과 전에 `cause_snapshot` 에(국내 장 뒤 · 코인 하루 끝 직전 창 — 화면 '오늘'이 KST 날짜라) · 5b 예측 `ontology_build`(엔티티 4,745 · 관계 1,716 · 후보 71 · 근거 162, 재적재 같음 · 3홉 p95 29ms) · 5c 사전등록 `cause-explain@1`(원인 종류 vs 업종 몫 부호 · 다음 1 · 5봉 Brier · 전진만).
변이 12/12 · 누수 넷. 딥리서치(기업집단 · 내부자 매수 · GNN)는 결정으로 추가 안 함. 화면 변경 0. 판정 2027-01-15 · 02-14 · 03-16.

**F017 v4 순서 4 — 예측 실험 H1 흔들림 · 범위 · H3 큰 움직임 × 소식 전진 시험 (예측 · DB · ops, 2026-11-16, `feat/f017-v4-s4-forward-test`) — 구현 · 판정 대기**.
범위 `F017-v4-stage4-experiment-slice.md`, 검증 `checklists/F017-v4-stage4-experiment.md`. 11-13 사전등록 둘을 실행 — H1 풀링 HAR vs 기준 셋 · QLIKE · DM · Holm · 컨포멀 80 · 95 · 플라시보 · 1차(과거) → 매일 전진 예측 / H3 사건 라벨 전 기록 · 날짜 군집 t · 플라시보 200.
코인 H1 두 칸 1차 통과 → 전진 · 국내 H1 `history_short`(백필 중) · H3 과거는 참고. 표 넷(추가만) · 화면 변경 0. 첫 시험 실행 결함 둘(창 평균 결측 · 컨포멀 연속 일) 고친 뒤 판정 — 회고에 기록. 변이 7/7. 판정 2027-01-12 · 02-11 · 03-13.

**돈 관리 앱 S3d — 개인 데이터 등급 · AI 로 가는 것 · 도메인 사용 계측 (서버 · DB · BFF · FE · ops, 2026-11-13, `feat/srv-req-048-s3d-identity-classify-metrics`) — done** · 계측도 같은 브랜치.
범위 `MONEY-S3d-identity-classify-usage-slice.md`, 검증 `checklists/MONEY-S3d-identity-classify-usage.md`. 등급 원천 = 표 주석 하나(빠지면 시험이 깸) · AI 입력 공개 = 프롬프트가 읽는 칸(시험) · 사람 기록 0(타입) · 계측 하루 한 행 · 사람 칸 해시 · 보기는 `ops/salt.sh usage`.
결함 넷 그 자리에서(경로 겹침 · 구분 기호 · FR 번호 겹침 · `ops/salt.sh` 에 팁 zone 없음). 변이 9/9 · 실스택 · 실화면.

**F016 단계 A — 시장 상태 태그: VI · 서킷브레이커(추정) · 상태 칩 · 마지막 체결 (서버 · DB · BFF · FE, 2026-11-06, `feat/f016-a-market-status-tags`) — done**. 3b F016 첫 칸 — 같은 날 서킷브레이커에 화면이 정지를 몰랐다.
범위 `F016-A-market-status-tags-slice.md`, 검증 `checklists/F016-A-market-status-tags.md`. 서킷브레이커는 지수 분 기록으로 추정(하루치 재계산 — 멱등 · 2026-11-06 재생 09:04~09:34) · 사이드카 · 장운영정보 실시간은 다음 발동일 · 마지막 체결은 값이 멈춘 이유가 있을 때만 · 거래정지 / 임시정지 가름 · BFF 별도 경로 대신 요약 · 상세 응답 칸.
커밋 `a4dee640`(DB) · `a277268e`(서버) · `336b8de4`(BFF) · `2bf229c5`(FE). 결함 하나(상세 "마지막 체결"이 시세 받은 시각) 고침. 다음 칸 F016 단계 B(국내 소식 · 수급).

**F016 단계 B — 국내 소식 · 수급: 시황/공시 제목 · 업종 지수 · 장중 프로그램 매매 (서버 · DB · BFF · FE, 2026-11-06, `feat/f016-b-kr-news-flows`) — done**. 3b F016 둘째 칸.
범위 `F016-B-kr-news-flows-slice.md`, 검증 `checklists/F016-B-kr-news-flows.md`. 시황 제목은 시장 전체 한 번 + 시각 쪽 넘김(실측 — 종목마다 폴링의 약 24분의 1) · 장중 수급은 프로그램만(외국인 · 기관 장중 추정 모의 키 거부) · 업종 지수는 지수 TR 그대로 · 광고성은 표시만 뺌 · 보존 정리(VI 포함).
커밋 `fac8f2be`(DB) · `dfd2022b`(서버) · `9991a415`(BFF) · `3a92970e`(FE) · `158d5940` · `13b5784e`(고침 둘 — 사슬 끝 분 판정이 회차를 버림 · 초과 한 건에 회차가 접힘). 다음 칸 F016 단계 C(분해 · 사실 카드).

**F016 단계 C — 오늘 왜 움직였나: 등락 분해 · 카드 조건 · 같은 날 사실 (예측 · 서버 · DB · BFF · FE, 2026-11-09, `feat/f016-c-move-breakdown`) — done**. 3b F016 셋째 칸.
범위 `F016-C-move-split-facts-slice.md`, 검증 `checklists/F016-C-move-split-facts.md`. β · σ60 은 예측 배치(`move_beta` → export 뷰) · 지수 · 업종 일별 1년은 KIS 기간별 시세(새 TR) · 업종 = 중분류(대분류 제조업 β −3.5 결함) · 카드 k 2.5 · 최소 3%(분포) · 코인 경보는 스냅샷 뷰 · 프리뷰 한 줄 · 국내 프리뷰 소식 · 요약 띠 칸 폭 판정.
커밋 `5d04cb3b`(DB) · `a109816b`(예측) · `78030f51`(서버) · `112c5876`(BFF) · `a18d861d`(FE) · `5d39099f`(요약 띠). 다음 칸 F016 단계 D(③ 한 줄).

**F016 단계 D — 오늘 등락 한 줄(③): 같은 날 사실만 인용하는 AI 한 문장 (DB · 서버 · BFF · FE · 예측, 2026-11-12, `feat/f016-d-move-summary`) — done**. 3b F016 넷째 칸(마지막).
범위 `F016-D-move-summary-slice.md`, 검증 `checklists/F016-D-move-summary.md`. 해설 스냅샷(F017 단계 3) 틀 재사용 — 배치가 카드 날 · 사실 목록이 바뀐 종목만 · 요청 경로 LLM 0 · 문장에 분해 숫자 0 · 원인 단정은 근거 숫자가 있어도 막음 · 조용한 날 서버 문장(저장 0) · 실패 시도도 행 · BFF 가 두 경로 병렬로 합침. 결함 하나(해설 배치가 24시간 LLM 상한 300 을 다 써 한 줄이 굶음 — 한 줄 몫 30 예약).
커밋 `6d4ebe24`(DB) · `9c40bc7a`(서버) · `bfb3d73b`(상한 예약) · `c3b6cad8`(BFF) · `611b13c2`(FE) · `fd9ffcad`(예측). `SRV-REQ-052` · `FC-REQ-027` done.
확인 2회차 결함 다섯 — `32441fd2`(프로그램 사실 id 회차 시각) · `781bbb08`(다시 만들기 60분 간격 · 상한 8) · `c518c96f`(로컬 CLI 게이트 공유) · `9380e0a1`(AI 표시 대비) · `863ba4fc`(status 줄). ADR-009 §5 영향 둘(i18n 원인 단정어 · §6 설명 3종) 반영.

**돈 관리 앱 S2b — 금융 팁 읽기 전에 맞혀 보기 · 맞힌 카드 · 제도 변경 줄 diff (서버 · DB · BFF · FE, 2026-11-05, `feat/srv-req-047-s2b-tips`) — done**. 3a 다음 칸 둘 중 금융 팁 S2b(기능 먼저). S2b 다섯 중 content 안에서 끝나는 둘만 — 내 숫자 · 나머지 트리거는 S2d, 홈 카드는 S3.
범위 `MONEY-S2b-tips-quiz-diff-slice.md`, 검증 `checklists/MONEY-S2b-tips-quiz-diff.md`. 퀴즈는 원문 머리 블록 네 칸(법적 선 검사까지) · 정답은 서버만(공개 채점 기록 0 · 로그인 채점은 처음 맞힌 때 카드) · 재촉 0. 줄 diff 는 이력마다 그 판의 줄 · 모르는 판 `null` · 안 바뀐 판 `[]`. 공개 플래그 꺼진 채.
커밋 `d2d662d4`(서버) · `4b5a294b`(BFF) · `d59efa9c`(FE). 결함 셋 고침(퀴즈 칸 폭 · 이력 UTC 날짜 · 엔티티 배럴의 브라우저 요청이 공개 서버 페이지에 — `/tips` 143 → 147 → 144). 다음 칸 서버 S2c 또는 금융 팁 S2d.

**돈 관리 앱 S2a + F5a — content 서비스 첫 판 · 금융 팁 공개 zone · 때맞춘 팁 칸 (서버 · DB · BFF · FE, 2026-11-05, `feat/srv-req-047-s2-content`) — done**. 3a 다음 칸 서버 S2 의 content 몫(notification 은 S2c — 서비스가 다르다).
범위 `MONEY-S2a-tips-content-slice.md`, 검증 `checklists/MONEY-S2a-tips-content.md`. 원문은 레포 파일(서버 주인) · 발행 검사 빌드 + 기동 · 법적 선(업권 꼬리 · 금리 · 본문 URL · 명령형 · 종목 · 매매 시점 · 확신) · 유효기한 당일까지 · 저축 `GoalCreated`(결혼 · 주거) · `GoalReached` 첫 서비스 간 구독 · 달 트리거 5 · 11 · 12. **공개 플래그 꺼짐**(법무 확인 전) — 색인도 그 값 하나.
커밋 `38e2d16d`(서버 content) · `dd7f536a`(법적 선 꼬리) · `36d1f7b9`(BFF) · `5cc3b415`(@repo/ui 카드) · `6f9cab4b`(lint) · `9e6973ae`(팁 zone) · `5915638f`(때맞춘 팁 칸). 실화면 결함 둘(클라이언트 enum · 404 캐시) 고침 + lint `no-client-enum-export`. 다음 칸 금융 팁 S2b 또는 서버 S2c.

**F000 쿠키 세션 2단계 — 토큰을 브라우저 저장소에서 빼고 httpOnly 쿠키로만 (FE · BFF, 2026-11-05, `feat/fe-req-013-fr80-cookie-session`) — done**. 3a 다음 칸 둘 중 앞(`FE-REQ-013` FR-80 2단계).
범위 `F000-cookie-session-slice.md`, 검증 `checklists/F000-cookie-session.md`. 액세스 · 리프레시 httpOnly(리프레시 경로 `/api/session`) · 셸 Route Handler 셋 · 브라우저는 BFF 를 같은 origin `/api/*`(로컬 셸 rewrites · 운영 `OPS-001` FR-13) · BFF 쿠키 → Authorization(같은 origin · 허용 origin 웹소켓만, `BFF-REQ-009` FR-54) · 웹소켓 인증 거부면 갱신 뒤 한 번 다시 연결.
커밋 `fb9c85b3` · `721063fc`(되돌리기 단위) · `99efcd15`(확인 중 발견 — 머리 계정 메뉴가 홈 카드에 깔림, 기존). `FE-REQ-008` §6-4 · `FE-REQ-011` FR-53 · `FE-REQ-028` FR-80 닫힘. 다음 칸 서버 S2.

**돈 관리 앱 가계부 S1h + F4h — 리볼빙 명세서 6개월 추정 · 사람 장부 · 해 경조사 봉투 (서버 · DB · BFF · FE, 2026-11-05, `feat/srv-req-046-household-s1h`) — done**. 3a 다음 칸(같은 칸 `FE-REQ-013` 2단계 대신 — "기능부터").
범위 `MONEY-S1h-household-revolving-people-slice.md`, 검증 `checklists/MONEY-S1h-household-revolving-people.md`. S1g 가 넘긴 두 갈래를 둘 다: 리볼빙은 규정 대조 먼저(비율 10~100 · 연 20% · 일할 ÷ 365/366 · 이름 "리볼빙(일부결제금액이월약정)") — 명세서 한 장으로 6개월 추정 · 가정 문장 늘 · "언제 다 갚나" · 지시 0 · 지출 합 밖.
사람 장부는 사람별 준 · 받은 합(차액 0 · 이름 민감 — 이벤트 · 로그 0) · 해 경조사 봉투(넘어도 같은 색). V8 표 셋 · 월 쿼리 23. 커밋 `d782ecdf` · `f998f36d` · `c7843c5a` · `38ed6518` · `57121a0c`(확인 단계 — 사람 장부 줄 버튼 이름). 가계부 S1 갈래 끝 — 남은 것 공제(S2) · 영수증(Could).

**돈 관리 앱 가계부 S1g + F4g — 이야기 카드(달 · 해) (서버 · DB · BFF · FE, 2026-11-05, `feat/srv-req-046-household-s1g`) — done**. 3a 다음 칸(같은 칸 `FE-REQ-013` 2단계 대신 — "기능부터").
범위 `MONEY-S1g-household-story-slice.md`, 검증 `checklists/MONEY-S1g-household-story.md`. 셋(사람 장부 · 이야기 카드 · 리볼빙) 중 Should 인 이야기 카드만: 줄은 사실만(쓴 돈 · 가장 많이 쓴 분류 몫 · 가장 많이 쓴 달 · 안 쓴 날 · 챌린지 한 날 · 아낀 돈 · 기분 남긴 수 — 점수 · 비교 0) · 값이 없으면 빠짐 ·
볼 수 있는 날 = 월 마감 규칙 · 카드는 저장하지 않는다(쿼리 6 · V7 인덱스 하나). 공유는 "금액 보이기"를 꺼진 채 시작 · 화면 카드와 이미지가 같은 문장(`storyText`) · 이미지는 누를 때 화면 밖 캔버스. 커밋 `2c31ce55` · `05c5d19c` · `1c46db88` · `ef543fd4` · `eb9dc877`(확인 단계 — 공유 시트 거절 → 저장). 사람 장부 · 리볼빙은 S1h.

**돈 관리 앱 가계부 S1f + F4f — 내 분류 · 통장 쪼개기 이름표 (서버 · DB · BFF · FE, 2026-11-05, `feat/srv-req-046-household-s1f`) — done**. 3a 다음 칸(같은 칸 `FE-REQ-013` 2단계 대신 — "기능부터").
범위 `MONEY-S1f-household-categories-accounts-slice.md`, 검증 `checklists/MONEY-S1f-household-categories-accounts.md`. "분류와 예산 칸을 내 방식대로": 내 분류는 기본 12 와 같은 `expense.category` 열에 난수 키(`u_` + 12자리) · 이름 · 묶음은 새 표 · 지우기는 보관(지난 지출 이름 그대로) · 상한 20 · 같은 이름은 넣는 문장 안에서 ·
통장 쪼개기는 이름표 넷 — 반복 템플릿 지출 = 급여 통장, 나머지 = 생활비 통장, 급여 몫 = 소득 − 셋(서버). 묶음 · 고를 수 있나는 `CategoryBook` 한 곳 · 화면 이름은 `useCategoryLabel` 한 곳(월 화면은 서버 HTML 부터). 커밋 `96c7c5b4` · `d6085b85` · `3269eef3`. 사람 장부 · 이야기 카드 · 리볼빙은 S1g. **정정 2026-11-05** S1g 는 이야기 카드만 닫았고 사람 장부 · 리볼빙은 S1h(`MONEY-S1g-household-story-slice.md`).

**돈 관리 앱 가계부 S1e + F4e — 고정비 찾기 · 오르면 한 번 알림 · 평소보다 큰 지출 (서버 · DB · BFF · FE, 2026-11-04, `feat/srv-req-046-household-s1e`) — done**. 3a 다음 칸(같은 칸 `FE-REQ-013` 2단계 대신 — "기능부터").
범위 `MONEY-S1e-household-fixed-cost-slice.md`, 검증 `checklists/MONEY-S1e-household-fixed-cost.md`. "적은 지출에서 매달 나가는 돈을 찾아 보여 주고, 오르면 한 번만 알린다": 후보는 저장하지 않고 표본에서(세 번 · 25~35일 · 이웃 금액 30% 안 · 앞 고리 = 비슷한 금액의 바로 앞 — 매주 카페 0) ·
매달 적기로(템플릿) · 아니에요(숨김 · 되돌리기) · 오르면(5%) `household.FixedCostIncreased` 가맹점 · 달마다 한 번(본문 가맹점 0) · 평소보다 큼 = 그달 앞 90일 분류 중앙값 3배. 나머지 다섯 갈래(사람 장부 · 이야기 카드 · 리볼빙 · 통장 쪼개기 · 사용자 분류)는 S1f. **정정 2026-11-05** 통장 쪼개기 · 사용자 분류는 S1f 닫힘(`MONEY-S1f-household-categories-accounts-slice.md`), 나머지(사람 장부 · 이야기 카드 · 리볼빙)는 S1g. **정정 2026-11-05** S1g 는 이야기 카드만 닫았고 사람 장부 · 리볼빙은 S1h(`MONEY-S1g-household-story-slice.md`).

**돈 관리 앱 가계부 S1d + F4d — 내가 고르는 챌린지 · 한 날 · 아낀 돈 → 저축 목표 (서버 · DB · BFF · FE, 2026-11-04, `feat/srv-req-046-household-s1d`) — done**. 3a 다음 칸(같은 칸 `FE-REQ-013` 2단계 대신 — "기능부터").
범위 `MONEY-S1d-household-challenge-slice.md`, 검증 `checklists/MONEY-S1d-household-challenge.md`. "해 보고 싶은 걸 내가 고르고, 한 날만 표시하고, 아낀 돈은 저축 목표에 보탠다": 상태 둘(실패 0 — DB CHECK) · 단계는 서버 ·
"한 날"은 표시한 날만(`challenge_day` · 연속 0 · 달력 동그라미) · 아낀 돈은 기록, 보태면 저축이 `saved_by_challenge` 로 적립 — BFF 가 순서를 정하고 저축이 출처 id 로 한 번만(가계부 · 저축 첫 두 서비스 쓰기). 나머지 여섯 갈래는 ~~S1e~~ **정정 2026-11-04** 고정비 · 이상치는 S1e(닫힘), 나머지 다섯은 S1f(**정정 2026-11-05** S1f 는 통장 쪼개기 · 사용자 분류를 닫았고 사람 장부 · 이야기 카드 · 리볼빙은 S1g). **정정 2026-11-05** S1g 는 이야기 카드만 닫았고 사람 장부 · 리볼빙은 S1h(`MONEY-S1g-household-story-slice.md`).

**돈 관리 앱 가계부 S1c + F4c — 감정 태그 · 다음 날 만족 · 노동시간 · 무지출 달력 (서버 · DB · BFF · FE, 2026-11-04, `feat/srv-req-046-household-s1c`) — done**. 3a 다음 칸(같은 칸 `FE-REQ-013` 2단계 대신 — "기능부터").
범위 `MONEY-S1c-household-mirror-slice.md`, 검증 `checklists/MONEY-S1c-household-mirror.md`. "쓴 돈을 숫자 말고 다른 눈으로": 그때 기분 + 다음 날 한 번 묻는 만족(건수만 · 평가 0) · 근무 시간 환산(시급 · 월급) ·
사용자가 표시하는 안 쓴 날 달력(기록 없음 ≠ 안 쓴 날 · 연속 일수 0). 감정 · 만족 · 급여는 민감 정보(이벤트 · 로그 0). 사람 장부 · 챌린지 · 이야기 카드 · 고정비 · 리볼빙 · 통장 쪼개기는 S1d. **정정 2026-11-04** 챌린지만 S1d, 나머지는 S1e. **정정 2026-11-04** 고정비 · 이상치(`FixedCostIncreased`)는 S1e 닫힘(`MONEY-S1e-household-fixed-cost-slice.md`), 나머지는 S1f. **정정 2026-11-05** 통장 쪼개기 · 사용자 분류는 S1f 닫힘(`MONEY-S1f-household-categories-accounts-slice.md`), 나머지(사람 장부 · 이야기 카드 · 리볼빙)는 S1g. **정정 2026-11-05** S1g 는 이야기 카드만 닫았고 사람 장부 · 리볼빙은 S1h(`MONEY-S1g-household-story-slice.md`).

**돈 관리 앱 가계부 S1b + F4b — 반복 · 마감 · 할부 (서버 · DB · BFF · FE, 2026-11-04, `feat/srv-req-046-household-s1b`) — done**. 3a 다음 칸(같은 칸 `FE-REQ-013` 2단계 대신 — "기능부터").
범위 `MONEY-S1b-household-month-slice.md`, 검증 `checklists/MONEY-S1b-household-month.md`. "매달 나가는 돈은 한 번만 적고, 달을 닫으며 돌아본다": 템플릿 · 예정 행 · 매시 워커 · 착지에 예정 몫(표본에서 템플릿 지출 뺌) ·
월 마감 3문항(예산 사본 · `MonthClosed`) · 할부 띠(계산만). ~~재미 · 거울 · 사람 장부 · 고정비 · 리볼빙은 S1c~~ **정정 2026-11-04** 거울(감정 · 노동시간 · 무지출 달력)은 S1c, ~~사람 장부 · 챌린지 · 이야기 카드 · 고정비 · 리볼빙은 S1d~~ 챌린지는 S1d, 사람 장부 · 이야기 카드 · 고정비 · 리볼빙은 S1e(**정정 2026-11-04**). 공제는 S2 content 뒤. **정정 2026-11-04** 고정비 · 이상치(`FixedCostIncreased`)는 S1e 닫힘(`MONEY-S1e-household-fixed-cost-slice.md`), 나머지는 S1f(**정정 2026-11-05** S1f 는 통장 쪼개기 · 사용자 분류를 닫았고 사람 장부 · 이야기 카드 · 리볼빙은 S1g). **정정 2026-11-05** S1g 는 이야기 카드만 닫았고 사람 장부 · 리볼빙은 S1h(`MONEY-S1g-household-story-slice.md`).

**F000 로고 (FE, 2026-11-04, `feat/fe-req-051-brand-logo`) — done** → 디자인 D1 착수 중 "기능부터 만들어야지" · "로고는 필요하니까 진행". 틀(`FE-REQ-047`)은 빼고 로고만. 큐브 · 알갱이 셋 · 평면 시안이 거절된 뒤 실제 로고 SVG 19개(그라데이션 0 · 색 1~2 · 덩어리 하나)와 사용자가 준 기준 심볼 원본(.ai = 렌더 이미지 · 색상만 옮기는 입체 · 입체 + 단색 두 벌)을 재고 다섯째 후보 페이지에서 골랐다 — 소금 물방울 · 은회색 · "Salt". 모양 `@repo/tokens` `BRAND_MARK` · 색 `colors.brand.mark` 한 곳, 정적 아이콘은 토큰에서 생성(`pnpm brand:icons --check`). `25f182f6`. 루트 `requirements/specs/done/F000-brand-logo-slice.md` · 체크리스트 · 회고.

**돈 관리 앱 F0 — zone = 도메인 (FE, 2026-11-02, `feat/fe-req-052-domain-zones`)**. §4-1 순위 3 넷째 줄(슬라이스 24 2단계)은 공시 수집 `FC-REQ-026` 뒤라 막혀 3a 첫 줄 `FE-REQ-052`.
범위 `MONEY-F0-domain-zones-slice.md`, 검증 `checklists/MONEY-F0-domain-zones.md`. `ADR-005` 를 실행되는 코드로: 레지스트리 `registry.json` 한 곳(TS · CommonJS 가 읽고 대조 테스트) ·
셸 rewrites 생성(`ZONE_<ID>_ORIGIN`, 경로 `fallback` — 셸에 남은 화면이 이긴다) · zone lint 가 레지스트리 전체 · 훅/lint 도메인 축 4(도메인 간 · 셸 → 도메인 · 남의 도메인 · 얇은 zone) ·
빈 zone 앱 4 · `apps/web-tax` 삭제. 화면은 옮기지 않았다 — 레지스트리 `hostedIn` 이 "지금 서비스하는 앱"을 적어 셸 안 투자 링크는 그대로 `<Link>`. 화면 이전은 `FE-REQ-053`(투자) · `056`(저축).

**돈 관리 앱 S1b + F3b — 목표 저울 · 비상시 비교 · 놓친 달 · 모으는 재미 (서버 · DB · BFF · FE · UI, 2026-11-03, `feat/srv-req-045-s1b-savings-fun`)**. 3a 다음 칸 S1b.
범위 `MONEY-S1b-savings-fun-slice.md`, 검증 `checklists/MONEY-S1b-savings-fun.md`. "목표 사이를 비교하고, 기록이 쌓이는 게 보인다": 저울(표본마다 Δ 로 경험 구간도 옮김 · 확정만 저장 · 기한 판정은 사실로) ·
비상시(꺼내기 vs 사용자 금리 원리금 균등 · 두 줄 같은 무게) · 놓친 달(달 단위) · 장면 10칸 · 실물 사용자 단위 · 도장 · 엽서는 **표 없이** 적립 · 목표에서 센다. 오늘 돈 · 제도 · 공동 · 가계부 구독 · 채점은 원천 · 서비스가 먼저라 범위 밖. 독립 리뷰(high) 10건 전부 수정.

**돈 관리 앱 S1a + F3a — 저축 서비스 첫 판 · 저축 zone 첫 화면 (서버 · DB · BFF · FE · 운영, 2026-11-03, `feat/srv-req-045-s1-savings`)**. 3a 다음 칸 S1 + F3.
범위 `MONEY-S1a-savings-calculator-slice.md`, 검증 `checklists/MONEY-S1a-savings-calculator.md`. 네 REQ 의 FR 50여 개를 두 슬라이스로 — 이번은 "목표가 계산기가 된다": Kotlin `savings`(계산은 도메인 순수 함수 · 구간은 상태가 바뀔 때만 발행 · 목록 쿼리 3회) ·
저축 zone 첫 화면 3 · 옛 `/api/goals` 를 Kotlin 으로 다시 만들지 않고 **은퇴**(소비처 셋을 같은 슬라이스에서 옮김 — 스트랭글러 ①~③ 생략 조건을 `msa-services.md` §7 에). 기준선 숫자는 원문 대조 전이라 비움. 실측이 결함 넷(실제 DB 열 이름 · 운영 빌드 함수 prop · `<main>` 중첩 · 막대 ÷100)을 찾았다.

**돈 관리 앱 S0 — Kotlin 플랫폼 (서버 · BFF · DB, 2026-11-03, `feat/srv-req-043-s0-platform`) — done**. 3a 다음 칸 서버 S0(F3 저축이 S1 을, S1 이 S0 을 기다린다).
범위 `MONEY-S0-platform-slice.md`, 검증 `checklists/MONEY-S0-platform.md`. 새 디렉터리 `salt-platform/`(Boot 4.1.2 · Kotlin 2.3.21 · Modulith 2.1.2 · JDK 21) — 빈 서비스 `ping` 이 서비스 계정 DB → 아웃박스 →
RabbitMQ → 멱등 구독 → 같은 추적 ID 를 Testcontainers · Compose 둘 다에서 통과. 아웃박스는 Modulith 발행 기록 대신 서비스 스키마마다(`SRV-REQ-044` FR-1 정정). 오류 바디 = Express 골든 4 바이트 일치.
BFF 는 서버 호출 한 곳에 라우팅 표 · 그림자(읽기만) · 골든 · traceparent — 기본 표는 `/platform` 만, 화면 경로 무변경. 사용자 질문(Kafka?)에 RabbitMQ 유지. Compose 실측이 실행 jar 결함(`kotlin-reflect` 누락)을 찾았다.

**돈 관리 앱 F2 — 앱 내비게이션 (FE, 2026-11-03, `feat/fe-req-054-app-navigation`) — done**. 3a 다음 칸 `FE-REQ-054`.
범위 `MONEY-F2-app-navigation-slice.md`, 검증 `checklists/MONEY-F2-app-navigation.md`. 결정 2: 이름 `AppNavigation` · 탭은 왼쪽 레일 + 면 채운 단색 글리프(기준 증권 웹 아이콘 레일 실측). **정정 2026-11-09** — 1024+ 탭은 머리 글자 링크(`FE-REQ-067` D1 안 B). 면 글리프는 하단 탭(768~1023)에 남는다.
탭 · 머리를 zone 공용 레이아웃이 놓는다(화면별 프로필 메뉴 삭제). ~~prerender 적중은 자동화 브라우저에서 꺼져 사람 확인~~ **정정: 같은 날 적중 10/10 확인(DevTools 세션을 끊고 잼) · 계측 결함 1 수정**, ~~공용 청크는 해시는 같지만 URL 이 달라 캐시 공유 없음(`OPS-001`)~~ **정정: 운영 빌드 공용 `/_next` + 정적 파일 합치기로 캐시 공유(`ADR-005` 규칙 7 개정)**. 사용자 재보고 기존 결함(로그인 화면 비침)을 반쪽 세션으로 재현해 고쳤다.

**돈 관리 앱 F1 — 투자 zone 분리 · 셸 홈 카드 (FE · BFF · 서버, 2026-11-02, `feat/fe-req-053-invest-zone-home-cards`)**. 3a 다음 칸.
범위 `MONEY-F1-invest-zone-home-cards-slice.md`, 검증 `checklists/MONEY-F1-invest-zone-home-cards.md`. 결정 2: 공용 코드 = `packages/web-shared`(core · ui 로 쪼개지 않음) · 코치 설정 = 투자 zone `/coach/settings`.
투자 화면이 투자 zone 에서 서비스된다(셸은 투자 코드를 import 하지 않는다). 홈은 도메인 요약 카드. 실화면 대조 중 기존 결함 7 · 이번 변경의 퇴행 3(매입가 숨김 효과 · "오늘 처음 본다면" 줄 · 보유 목록 — 리포트 맨 위 "내 보유"로)을 찾아 같은 브랜치에서 고쳤다.

**F011 국내 탭 요약 띠 (DB · 서버 · BFF · FE, 2026-11-02, `feat/kr-market-summary`)**(§4-1 순위 3 셋째 줄).
범위 `F011-kr-market-summary-slice.md`, 검증 `checklists/F011-kr-market-summary.md`. 국내 탭 머리의 코스피 · 코스닥 상자 둘을 코인과 **같은 띠 컴포넌트**로(대표 코스피 · 코스닥 +
유니버스 앞 8종목 · 오늘의 시장 상승 · 보합 · 하락 + 다가오는 일정 3). 지수 장중 선은 새 분 기록(`DB-REQ-035`), 지수 고가 · 저가 · 거래대금은 KIS 가 이미 주던 값을 읽었다.
머리 띠 국내판(성적표 `kr_stock` 만 · 목표 비중 칸 없음 · 위험은 보유 전체). 띠 아래 일정 줄(`FE-REQ-046` FR-5)은 상자와 겹쳐 지웠다. 원/달러 칸은 KIS 환율 TR 이 모의 키를 거부해 **범위에서 뺐다**(실전 키 안 씀).

**F008 O3 후속 — 해설 근거 줄 A/B · 작성기 공통 결함 셋 (서버, 2026-11-18, `feat/srv-req-060-explain-reason-line`) — done** — O3 원인 분리가 남긴 단서(작성 프롬프트 한 줄)를 운영 해설 상대로 변수 하나만 다르게 쟀다: 근거 줄 8 : 지금 7 · 같음 4 · 갈림 1(opus 8:8 · sonnet 8:6 · haiku 9:9) → **차이 없음, 켜지 않음**(지시 · 옵션 지움, 측정 커밋 `40b94d71` 에 남음). 같은 평가지에서 O3 때와 같은 작성기 공통 결함 셋 — 입력이 말하지 않은 "마감"(운영 8건) · 주의 칸 내부 문구(8건 → 칸을 비움) · 원인 단계 '없음'의 뒤집기("평소 범위 안이라 소식이 없어요" 18건 → 원인 줄은 서버 문장). 프롬프트 @4 · 검증기 @5 → 배치가 전 종목 해설을 다시 만든다. `SRV-REQ-060`, 루트 `requirements/specs/done/F008-O3-agent-tools-slice.md` 후속 절.

**F008 O3 — 해설 에이전트 도구 (예측 · DB · 서버, 2026-11-18, `feat/fc-req-023-agent-tools`) — done(켜지 않음)**(§4-1 3a 예측 바탕 남은 칸 `FC-REQ-023`). 모델은 도구(전망 카드 · 이웃 · 사건 반응 · 문서)를 고르기만 하고 서버가 예측 계약(`DB-REQ-045` 함수 넷 · 뷰)을 불러 결과 줄을 해설 입력에 붙인다 — 기존 작성기 · 검증기 그대로(도구 결과에 없는 숫자 탈락). 블라인드 A/B(평가자 셋): 템플릿 대비 20:0 · 운영 해설 대비 1회차 3:17(오늘 없는 사건의 과거 통계) → 규칙 고침 뒤 14:5 → 원인 분리(같은 프롬프트 줄 · 도구 사실 0 대조군) 10 : 6 으로 에이전트가 짐 — 승리는 프롬프트 한 줄 덕, **켜지 않음**. 같은 원인으로 깨져 있던 `f_neighbors` 3홉 p95(2.4초) 고침. 서버 `SRV-REQ-059`. 루트 `requirements/specs/done/F008-O3-agent-tools-slice.md`.

**F008 이웃 함수 허브 성능 (예측 · DB, 2026-12-02, `fix/fc-req-031-hub-neighbors-perf`) — done** — 실 DB 허브 성능 시험이 데이터 증가로 깨짐(비트코인 2홉 290ms). EXPLAIN: 점 집합 CTE 를 LATERAL 반복 안에서 다시 훑어 541만 행(인덱스 문제 아님). `FC-REQ-031` · `DB-REQ-048` — `f_agent_neighbors` · `f_neighbors` 본문만 `CREATE OR REPLACE`(펼침 MATERIALIZED 뒤 한 번 조인 · 걸음은 마지막 홉 앞까지). 허브 2홉 p95 291 → 82ms · `f_neighbors` 허브 3홉 2,251 → 295ms · 결과 diff 0 · 서버 계약 변경 0. 루트 `requirements/specs/done/F008-hub-neighbors-perf-slice.md`.

**돈 관리 O4 — 개인 재무 구간 채점 + 소비자물가 (예측 · DB · 서버 · BFF · FE, 2026-11-18, `feat/fc-req-024-personal-projection-scoring`) — 구현**(§4-1 순위 3 끝 → 3a 예측 바탕 `FC-REQ-024`). 예측이 저축 · 가계부 export 뷰(사람 해시 · 날짜 · 판정만, 금액 0)를 읽어 발행 사본 · 판정 · 3 · 6개월 커버리지 · 운영 점검을 만들고, 한국은행 ECOS 소비자물가를 국가데이터처 보도 시각으로 받는다 → 저축 목표 상세 적중 한 줄 · 오늘 돈, 가계부 월 화면 쌓인 적중 한 줄. 이벤트 구독 대신 export 뷰로 정정(`ADR-007` §3). 실 DB 발행 0 — 첫 실판정은 발행 뒤. 루트 `MONEY-O4-personal-projection-scoring-slice.md`.

**F008 슬라이스 24 2단계 — 종목 실적 공시 · 예상 창 (서버 · 예측 · DB · BFF · FE, 2026-11-17, `feat/f008-slice24-s2-earnings-window`) — 구현**(F017 v4 끝 → §4-1 순위 3 넷째 줄). 서버가 유니버스 51종목 실적 공시를 2016~ 받고(회사 사정 목록과 다른 표) IR · 예고 본문에서 확정 일정을 규칙으로 읽는다 → 예측이 결산마다 첫 공시(월간 공시 제외) · 같은 유형 일수 예상 창 + 워크포워드 적중 · 빗나간 결산 · 법정 기한 · 공시 뒤 반응(공시일 전 거래일 종가 기준) → 국내 상세 '이 종목 일정' 맨 앞 줄. 같은 브랜치에서 DART 원문 디코딩 결함(본문 634건 한글 깨짐) 고침 · 다시 받기. 루트 `F008-slice24-kr-market-events-slice.md` 2단계 판단 11~15.

**F008 슬라이스 24 1단계 — 국내 증시 일정 (예측 · DB · 서버 · BFF · FE, 2026-11-02, `feat/f008-slice24-kr-market-events`)**(§4-1 순위 3 첫 줄).
범위 `F008-slice24-kr-market-events-slice.md`, 검증 `checklists/F008-slice24-kr-market-events.md`. 일정 4종을 수동 입력 없이(한국은행 회의 페이지 · 국가데이터처 보도계획 + 게시판 ·
수출입 매월 1일 규칙 · 동시만기 규칙) 쌓고, 코인용 반응 함수에 국내 일봉(16:00 KST 마감 · 끊김 제외)과 시장 대용 동일가중 `KR-EW` 를 넣었다. 사건 키에 종목(`DB-REQ-034`) ·
공개 일정 경로 `/api/market/kr/schedule`(소유자 · 키 검사 없음) · 국내 상세 카드 · 국내 탭 일정 줄. 화면상 일정 줄은 국내 탭 정책 때문에 소유자만 본다. **정정 2026-11-02: 국내 탭 일정 줄은 국내 요약 띠의 오늘의 시장 상자로 옮겼다**(`FE-REQ-050` FR-4 · FR-8).

**F008 해설 공급자 라우팅 슬라이스 (서버 · BFF · FE · 운영, 2026-11-02, `feat/f008-explain-llm-routing`)**(§4-1 순위 3 FR-73 줄)
+ 구현 중 "스트리밍 제대로 — 정보가 짝 나와" · "클로드 코덱스가 들어왔으니 더 정확하게". 범위 `F008-explain-llm-routing-slice.md`, 검증 `checklists/F008-explain-llm-routing.md`.
로컬 Claude(허용 사용자 · 웹) / Gemini(모바일 · 그 밖) 라우팅 · CLI 격리(stdin · 도구 0 · env 허용 목록 · 그룹 종료) · 원장 provider. 토큰 스트림을 문장마다 검사해 즉시 흘린다(FR-47 개정) ·
분석 프롬프트 · 검증기 문장 단위. 실스택: 첫 문장 1.85초 · 실화면 4.7~16초 계속 흐름. 블라인드 평가 Claude 대 템플릿 1회 1:16(평가지 결함) → 2회 16:1 → 3회 17:3. launchd PATH 에 `~/.local/bin`.

**F008 해설 근거 슬라이스 (서버 · FE, 2026-11-02, `feat/f008-explain-citations`)**(§4-1 순위 2 F008 줄).
범위 `F008-explain-citations-slice.md`, 검증 `checklists/F008-explain-citations.md`. FR-44 인용 칩이 원문 링크 + 게시 시각(서버는 주소 · 시각을 갖고 있었고 ACL 이 버렸다) ·
FR-48 조사(`es-hangul` + 영문 · 숫자 래퍼, "SOL는" → "SOL은") · FR-49 픽스처 50건 자동 지표 + 블라인드 A/B 평가지(사람 평가 남음). 측정이 검증기 빈틈(부정 명령 · `-세요`)을 찾아
명령형 규칙 문장 6개를 고침 — `SRV-REQ-024` FR-108 "행동 서술이라 유지" 정정. BFF 무변경. 발견: 뉴스 수집 09-29 부터 멈춤(별도 프로세스) → 바로 위 `OPS-002`(같은 브랜치).

**F011 5분봉 보정 창 슬라이스 (서버, 2026-11-02, `fix/f011-kr-minute-bar-window-edge`)**(§4-1 순위 2 F011 줄 마지막).
범위 `F011-minute-bar-window-slice.md`, 검증 `checklists/F011-minute-bar-window.md`. 10-30 결함 기록("창 끝 날 실패가 영영 남는다")은 **진단 오류** — 09-29 0봉은 30일 정리가
전 종목에서 지운 것. 진짜 낭비 둘: 창이 이미 지워진 `오늘 − 30` 을 넣어 회차 호출 절반을 버림(창 29일) · KIS 에 종가 1분봉이 없는 날을 30일 내내 다시 받음(최근 개장일 5일까지만).
미검증은 시각 주입 dry-run(실 DB) · KIS 직접 조회로 닫음. BFF · FE · 예측 무변경.

**F011 미래 휴장일 슬라이스 (서버 · 예측, 2026-10-30, `feat/f011-fr14-future-holidays`)**(§4-1 순위 2).
범위 `F011-fr14-future-holidays-slice.md`, 검증 `checklists/F011-fr14-future-holidays.md`. KIS 휴장일 조회가 모의 키로 거부라 미래 휴장을 몰랐다 — 연휴 전날 다음 개장이
휴장일로, 평일 아침마다 `calendarKnown=false`. KRX 연간 휴장일 공시를 서버 상수 표 `krx_notice`(~2027-01-01)로 두고, 실제 체결 출처(역산 · 관측)가 우선한다.
2026 지난 15줄이 역산과 같다(실측). 예측이 같은 표를 읽어 **미래 행이 원천 멈춤 감지를 끈다** — 같은 PR 에서 읽기를 실행 날짜까지 잘랐다(`FC-REQ-009` FR-3). ~~BFF · FE 무변경.~~
후속: 휴장 사유 이름(FR-41, "완료(S3)" 였지만 이름이 없었다) `holidayName` 서버 · BFF · 장 상태 줄 "휴장일(성탄절)". 평일 아침 · 성탄절 화면은 시각 주입 유스케이스 + 실화면으로 확인.

**F000 레거시 모델 drop · 중복 워커 정정 슬라이스 (서버 · DB, 2026-10-30, `chore/f000-legacy-cleanup`)**(§4-1 순위 2).
범위 `F000-legacy-cleanup-slice.md`, 검증 `checklists/F000-legacy-cleanup.md`. FR-1 = `AIAnalysis*` 모델 2 · enum 2 drop(`DB-REQ-003` M4, 행 0 · 스냅샷 복원 1회 · 원장 3종 동일).
**FR-2 는 구현하지 않고 정정했다** — 서버 `market-price-update` 는 `market_assets`(코치 판정 가격 신선도), BFF 워커는 관심 목록 · 보유 가격을 써서 같은 쓰기가 없었다.
지웠으면 판정이 stale 로 조용히 막혔다. 같은 전제를 복사한 7개 문서(SRV-007 · 010 · 011 · DB-004 · BFF-009 · 010 · 글로벌 플랜)를 정정. BFF 무변경.

**F000 종목 검색 · 추적 자산 상한 슬라이스 (서버 · BFF · FE, 2026-10-30, `feat/f000-asset-search`)**(§4-1 순위 2 첫 줄).
범위 `F000-asset-search-slice.md`, 검증 `checklists/F000-asset-search.md`. 스펙은 09-21 감사 때 4영역에 있었고 코드 0건 — Q2 가 닫혀 검색을
**코인 + 국내(소유자만)** 로 넓혔다(`SRV-REQ-008` FR-87 개정). 상한 = 보유가 아닌 관심 수 < `TRACKED_ASSET_LIMIT`(10), 보유는 늘 추적 · ★ 해제 불가.
409 두 수는 Shared Kernel `DomainError.details`. `/search`(위젯 `asset-search`) · 투자 화면 머리 진입 · 카운터 · 자산군 칩 · 최근 검색(기기). 실화면에서
**별이 "제거"로 굳는 결함**(행 `memoKey`)과 BFF 접근 로그가 전부 `/` 로 찍히던 기존 결함을 같이 고쳤다. 계약 추가만 — `SRV-REQ-009` FR-30 개정(400 · 30자 · `changeRate`).

~~**다음은 투자 화면 우측 AI 코치 패널의 요구사항이다.**~~ 2026-09-21 REQ 로 내렸고(스토리보드 갭 감사)
F004 슬라이스 1~4 로 서버 → BFF → 프론트까지 이었다(아래).

**F004 수직 슬라이스 1~4 — 투자 우측 AI 코치 패널 (2026-09-21 ~ 22).** 서버가 판단을 스냅샷으로
남겨 성적표 표본을 쌓고(1) `zone` · 게이지 적중률을 내고(2), BFF 가 `renderable` 판별 union 뷰모델로
접고(3), 프론트가 시세 프리뷰 슬롯에 ①②③ · 게이지 한 줄을 그린다(4). 범위 ·
검증은 `requirements/specs/in-progress/F004-*-slice.md` · `requirements/reports/checklists/F004-*.md`.

> **지금은 전부 막혀 있고 그게 정상이다.** 판단 유형당 표본 20건 전에는 `insufficient_sample` 이라
> 패널의 주 화면이 `BlockedNotice` 다. 판단이 열린 화면은 실데이터로 본 적이 없다.

**슬라이스 5 (BFF, 2026-09-22)** — BFF 가 서버 4xx 를 전부 500 으로 바꾸던 것을 고치고(`Retry-After`
포함), `explain` 을 인증 뒤로(20s · 동시 2), 조회 GET 재시도 1회를 넣었다. `/coach/report` ·
`scoreboard` · `generation-status` · `generate` 202 는 **부를 서버 엔드포인트가 없어** 서버 선행이다. (2026-09-23: `scoreboard` · `detail` 은 열렸다 — 슬라이스 11 · 12)

**슬라이스 6 (FE, 2026-09-22)** — 패널 ⑦ 이 가는 상세 분석 `/investments/[symbol]`. 같은 뷰모델로 차트 구간 선 ·
코치 카드(근거 · 위험 · 3종) · 수익 플랜을 그리고 [해설 보기]를 눌러야 `explain` 을 부른다. 주문 전 체크는
서버가 손절 % · 총자산 대비 손실을 주지 않아 **서버 선행**이고, 화면을 떠나도 **서버 Gemini 호출은 끝까지 돈다**
(서버 `explain` 에 abort 가 없다).

**슬라이스 7 (FE, 2026-09-22)** — 상세 차트를 자체 구현 캔버스 차트(`@repo/ui/tradingChart`, `FE-REQ-034`)로
바꿨다. 패널은 프리뷰 그대로. 만들다 기존 버그 둘을 고쳤다 — 프리뷰 실시간 봉이 틱마다 붙던 것, 서버 일봉 시각 키가
`date` 라 1일 탭 시각이 NaN 이던 것. 첫 페인트는 **서버 차트 응답 요동**(0.02~2.9초)에 걸려 있다.

**슬라이스 8 (FE, 2026-09-22)** — 부채 정리(`FE-REQ-035`). 화면 동작은 그대로. axios 직접 호출 둘을 `apiFetch` 로
옮기고 import 를 lint 로 막았다(번들 회귀 3회의 원인). 봉 시각 · 병합을 `@repo/core/market` 으로 옮기고 vitest 를
붙였다 — 이 레포 첫 `@repo/core` 단위 테스트이고 루트 `pnpm test` 가 생겼다.

**슬라이스 9 (FE, 2026-09-22)** — 관찰 구간을 차트 띠로(`FE-REQ-036`). 패널 차트에 구간이 처음 들어갔다. 참고 화면의
"스마트 바이 존" 이름표는 금지 문구(`FEATURE-004` FR-21)라 **"관찰 구간 · 예측 아님"** 으로 그렸다. 상세 차트 버튼을
캡슐 하나로 묶었다.

**F006 슬라이스 1 (서버 · BFF · FE, 2026-09-22)** — 투자 화면 시장 요약 띠(`SRV-REQ-036` · `BFF-REQ-035` · `FE-REQ-037`).
처음엔 프론트가 종목 · 임계를 정했는데 **무엇을 요약할지는 서버 설정**으로 옮겼다 — 그 덕에 등락 금액이 서버 계산으로
들어왔다. 태그는 방향을 말하지 않는다(`변동 큼`). 디자인은 참고 화면을 실측한 치수다.

**슬라이스 10 (서버 · FE, 2026-09-22)** — explain · preflight(`SRV-REQ-025`). 즉석 해설이 인증 뒤로 갔고, 판단이 막히면
**LLM 을 부르지 않으며**, 화면을 떠나면 끊는다. 주문 전 체크가 손절 칩(%)을 받아 서버가 가격으로 환산한다 — 프론트
FR-150~156 을 막던 계약이 풀렸다. 해설 응답이 합 타입이 돼 프론트가 짝으로 바뀌었다.

**슬라이스 11 (서버, 2026-09-23)** — 판단 성적표 그룹(`SRV-REQ-025` FR-15 · 53). `GET /api/coach/scoreboard` 와
`signal-performance?groupBy=signalType` 이 같은 표를 준다 — FE 추천 근거 상세와 BFF 성적표가 이걸 기다리고 있었다.
분포 기간을 **30 고정에서 그룹의 관찰 기간으로 고쳤다**(단타 표본은 24시간이라 30일이라고 쓰면 거짓이다).
함께 넣은 `npm run judgments:seed` 로 표본 20건 게이트가 로컬에서 처음 열려, 슬라이스 10 이 남긴
**LLM 렌더 경로 미검증 2건이 닫혔다**.

**슬라이스 12 (서버, 2026-09-23)** — 코치 상세(`SRV-REQ-025` FR-1~9 · 16~18). `GET /api/coach/detail` 이 저장 추천 ·
성적 · 익절 계획 · 행동 기록 코드 · 국내 주식 제외 사실을 한 응답으로 준다. **저장 추천에 종목 판단 성적을
빌려 오지 않는다** — 실패사례 출처(`IndicatorTrackRecord`, F003)가 생길 때까지 추천 블록은 `failure_cases_missing`
으로 막히고 그것이 스펙이 정한 정상이다(`DB-REQ-019` FR-45). 나머지 블록은 그대로 간다.

**슬라이스 13 (서버, 2026-09-23)** — 쿨다운 · 프로필(`SRV-REQ-025` FR-10 · 13 · 48 · `DB-REQ-017` FR-13~15 · 20~22).
수동 재생성이 **202 로 바로 돌아오고** 뒤에서 생성한다(BREAKING — 본문 없음, 소비처는 BFF 프록시뿐). 5분 안에 다시 누르면
429 + 남은 초, 상태는 `generation-status`. 프로필의 기본 모드가 저장되고 종목 판단이 그것을 따른다. 마이그레이션 2개 · 추가뿐.
**서버 F004 계약은 FR-19(부분) · 31 · 54 만 남았다.**

**슬라이스 14 (BFF, 2026-09-23)** — 코치 리포트(`BFF-REQ-023` FR-10~14 · 60~63). `/api/app/coach/report` 가 서버 상세를
화면 계약으로 접는다 — 막힌 추천은 사유와 표본 수만 남기고 행동 · 종목 · 점수를 떨군다. 재생성 202 · 429 가 **본문까지**
전달된다(에러 미들웨어가 `retryAfterSeconds` 를 떨구고 있었다). 서버 12 · 13 의 인증 HTTP 미검증이 BFF 경유 실측으로 닫혔다.

**슬라이스 15 (FE, 2026-09-23)** — 코치 리포트 `/coach/report`(`FE-REQ-026` M · A~J 카드 본체). 서버 저장 추천이 전부
막혀 있어(실패사례 출처 F003) **첫 화면은 "표본이 쌓이는 중" + 막힘 사유**다 — 오류가 아니라 정상 상태로 그린다(FR-143).
재생성은 202 뒤 `generation-status` 를 2초 · 최대 15회 폴링하고 429 는 남은 시간으로 보인다. **후보 목록은 그리지 않는다**
(3종 세트 없는 추천 — 공통 수용 기준 1). 24시간 임계를 프론트에 두지 않았다. 로그인 상태 실측은 사용자 스크린샷 대기.

**슬라이스 15 후속 (FE · BFF, 2026-09-23, 같은 브랜치)** — 사용자 검수 왕복. 참고 화면 12페이지를 Playwright 로 열어
계산된 스타일을 뽑아 상세 · 리포트를 다시 만들었다(회색 바탕 · 흰 패널 · 헤어라인 · 종목 로고 — 로고는 종목이 나오는
모든 자리). 리포트 진입은 투자 화면, 상세 이동은 표 행 클릭 · 종목 이름 링크(패널 버튼 삭제). **MSW 목을 전부 지웠다** —
목표 조회는 BFF 실경로로, 서버에 데이터가 없는 지출 막대는 삭제(`FE-REQ-012`). **공개 페이지 SEO** — 상세 머리 서버 렌더 ·
페이지별 메타데이터 · JSON-LD · sitemap(290) · robots, 개인 페이지 noindex. 그 과정의 번들 회귀(161 kB)를 서버 컴포넌트 ·
배럴 규칙으로 닫았다(상세 113 kB). BFF 는 보유 요약 `logoUrl` 추가뿐(`BFF-REQ-008`). 이동 · 뒤로 가기 간헐 실패는 QA 단계.

다음 F004 는 주문 전 체크 화면과 성적표 · 추천 근거 상세(BFF 성적표 그룹 먼저)다. — 2026-10-29 · 10-30 둘 다 닫힘(슬라이스 16 · 17).

**슬라이스 16 (FE, 2026-10-29) — 주문 전 체크.** 서버 · BFF 가 끝나 있던 `/trade-preflight` 에 화면을 붙였다(`FE-REQ-026` FR-50~54 · 131 · 150~156).
상세 분석 오른쪽 열 수익 플랜 다음 상주 카드, 좁은 폭(앱 웹뷰)은 바텀시트, Hero 는 해시 링크 하나(머리 JS 0). 금액 칩 · 손절 칩(비율 그대로 전송) ·
목표가 빈칸 · 결과 전부 서버 값 · 상한 초과는 배지만. 같은 페이지 거래 기록 사이즈 계산과는 **따로 둔다**. 목표 도달 시 손익은 승인으로
서버 필드를 더해 같은 날 닫았다(`SRV-REQ-025` FR-65, 부호 그대로). 후속으로 국내 주식 상세에도 같은 카드(서버 FR-66 자산군 · `FE-REQ-041` FR-35). 남은 것: 소유자 실계정 화면(`QA-001`). 범위 · 검증은 `requirements/specs/done/F004-fe-preflight-check-slice.md` · `reports/checklists/F004-fe-preflight-check.md`.

**슬라이스 17 (BFF · FE, 2026-10-30) — 판정 근거 상세.**. 서버가 슬라이스 11 부터 주던 성적표 그룹의 관찰 기간 수익률 분포를 BFF 가 버리고 있었다 → `BFF-REQ-039` FR-8 로 옮기고(구간 6개가 다 와야, 아니면 `null` — 0 으로 채우지 않는다) `/coach/signals/[signalType]`(`FE-REQ-026` FR-141 · 142): 성적 4칸 · 분포 6구간 가로 막대 + 표 · 맞았던 때/틀렸던 때를 같은 컴포넌트로 나란히. 성적표와 같은 응답에서 그룹을 고른다(추가 요청 0). 진입은 리포트 성적표 그룹 링크(`FE-REQ-040`). 서버 무변경(`SRV-REQ-025`). F004 FR-33 · 34 완료(웹). 국내 주식 그룹 화면은 같은 날 닫음(임시 사용자 토큰에 소유자 이메일 · 서버 집계 독립 재계산 같음 · 비소유자 노출 0). 남은 것: RN push(앱 미착수). 범위 · 검증은 `requirements/specs/done/F004-fe-signal-evidence-slice.md` · `reports/checklists/F004-fe-signal-evidence.md`.

**슬라이스 18 (FE, 2026-10-30) — 설정 화면.**(§4-1 순위 2 F004 부분 FR 의 FR-12). 서버 · BFF 는 9월부터 있었고 헤더 프로필 메뉴 "설정"이 "준비 중"으로 비활성이었다 → `/settings`(`FE-REQ-026` I절): 기본 모드(종목 판단 첫 관점) · 매도 돌아보는 기간(리포트 "최근 행동") · 매입가 숨김 · 내 기준 링크(한 종목 상한은 리포트에서). **결정**: 서버가 저장만 하고 읽지 않는 `riskTolerance` · `rebalanceBand` · `notificationLevel` 은 칸을 두지 않는다(FR-80 개정). 저장 뒤 판단 · 리포트 무효화(FE-027 FR-62 · FE-028 FR-51 은 `router.refresh()` 대신 — 조회가 클라이언트). 토글 저장이 설정 캐시를 덮던 구조를 매퍼 하나로. 서버 · BFF 무변경. F004 FR-12 완료(웹). 범위 · 검증은 `requirements/specs/done/F004-fe-coach-profile-settings-slice.md` · `reports/checklists/F004-fe-coach-profile-settings.md`.

**슬라이스 19 (서버 · BFF · FE, 2026-10-30) — 상세 차트 1주 탭.**(§4-1 순위 2 F004 부분 FR 의 FR-27). 기간 탭이 5개였던 이유는 서버 차트가 `minute` · `day` 만 줬기 때문 → 서버 `week`(Upbit 주봉, 응답 모양 = 일봉) · BFF `CHART_PERIODS` 3종 · 프론트 `1w` 탭. `month` 는 소비 화면이 없어 열지 않는다(422 그대로). 계약 변경이라 영역 3개 한 PR, 커밋은 영역별. 서버 주석 4곳의 잘못된 REQ 인용(`FE-REQ-010` → `SRV-REQ-008`)을 따로 정정. 국내 상세 차트(`1d` · `5m`)는 `FE-REQ-049` FR-10 으로. F004 FR-27 완료(웹). 범위 · 검증은 `requirements/specs/done/F004-chart-week-tab-slice.md` · `reports/checklists/F004-chart-week-tab.md`.

**슬라이스 20 (FE, 2026-10-30) — 코치 리포트 주의할 점 종목별 칩.**(§4-1 순위 2 F004 부분 FR 의 FR-3). 칩은 목록에 나온 종목만 · 종목 없는 주의는 "전체"에서만 · 종목 하나면 칩 없음. FR 이 화면 REQ 에 없어 `FE-REQ-026` FR-166 을 새로 둠. 서버 · BFF 무변경. 이로써 웹에서 닫을 F004 부분 FR 은 끝(FR-18 · 25 · 26 은 RN, FR-32 는 F006). 범위 · 검증은 `requirements/specs/done/F004-risk-asset-filter-slice.md` · `reports/checklists/F004-risk-asset-filter.md`.

**세션 슬라이스 (FE, 2026-09-23)**고 했고 원인은 코치가 아니었다.
**로그인이 MSW 목**(`POST /api/v1/auth/login` → `token: "mock-jwt-token"`)이었고 화면은 그 문자열을
세션으로 저장했다 — `/api/app/*` 가 전부 401 이고 화면은 그것을 "데이터 없음"으로 그렸다.
실제 계약(`POST /api/auth/login`)에 붙이고 목을 지웠으며, 액세스 토큰 15분에 맞춰 **401 이면
`apiFetch` 가 갱신하고 한 번 다시 보낸다**(`FE-REQ-011` FR-62 · 63). 규칙은 `@repo/core/auth` 에
테스트와 함께 있다. **목이 남아 있으면 그것이 계약이 된다** — 이 레포에서 세 번째 같은 모양이다
(관심 목록 · `ACCESS_TOKEN_KEY` 미저장 · 이번 로그인 목).

세션을 고쳐 화면이 실제로 뜨자 **디자인이 드러났다.** 같은 브랜치에서 로그인 · 상세 분석을 다시
세우고(`FE-REQ-011` FR-63 · `FE-REQ-026` FR-131 · L), 관찰 구간 띠를 보이게 하고(`FE-REQ-036` FR-1 —
채움 9%→14% + 경계선, 상세 · 패널 동시), 상세에서 돌아오면 표 · 패널이 잘리던 것을 닫았다
(`FE-REQ-010` FR-53 — 상자 높이는 뷰포트 기준인데 위치가 문서 기준이었다). `@repo/ui` 에
`TextField` **`filled` 변형**이 생겼다. 근거 `checklists/F000-web-session.md`.

**레이어 규칙은 이제 실행된다.** 새 프론트 작업은 쓰기 시점에 `layer-check` 훅을 통과해야 한다.
새 슬라이스는 `layered-architecture.md` §4 표 → `packages/eslint-plugin-fsd/layer-rules.cjs`의
`REGISTRY` 순서로 추가한다. 표만 고치면 훅이 막는다.

> 2026-10-29: 지금 서버 컨텍스트는 7개(`auth` · `coach` · `market` · `news` · `notification` · `onboarding` · `portfolio`)이고 남은 이관은 `goal` · 동면 `modules/*` 뿐(`SRV-REQ-007` FR-15). 아래 두 단락은 2026-09 기록이다.

**서버는 4단계까지 왔다.** `SRV-REQ-006`의 `shared` Kernel과 강제 수단 위에 **컨텍스트 4개가
실제로 섰다** — `news`·`market`·`portfolio`·`coach`. 점수 엔진·추천·행동 분석·주문 전 계산·
성적표가 한 컨텍스트로 모였고, 코치가 남의 테이블을 직접 뒤지던 조회 여섯 곳이 **공개 API +
ACL** 로 바뀌었다. 남은 것은 FR-33(`auth`·`goal`·`notification`·동면 4종)이고 `SRV-REQ-007` 이다.
새 서버 작업도 쓰기 시점에 `layer-check` 훅을 통과해야 한다.

**조립 지점은 `src/composition.ts` 하나다.** 레이어 규칙상 구현을 아는 코드를 컨텍스트 안에 둘
자리가 없어서 나온 답이고(1단계 Open Question), DI 컨테이너를 쓰지 않는다 — 조립 순서가 곧
컨텍스트 의존 방향이다. 규칙은 `server-architecture.md` §5.

**스트리밍 판정은 화면 단위다.** `FE-REQ-008`이 통과시킨 것은 프레임워크와 측정 방법이고,
홈 5블록·세금 콕핏·청구서의 판정은 그 화면이 생길 때(`FE-REQ-030`~`033` · `018`~`021` · `014`~`017`)
`salt-microFe/apps/web/scripts/measure-streaming.mjs`로 다시 한다. 기준 미달이면 **1콜 집계로 되돌린다.**

배포 대상은 **자체 호스팅**으로 확정했다(FE-REQ-007 FR-21). cross-zone 전환 지점은
`apps/web/src/components/Zone/CrossZoneLink.tsx` 한 파일로 가둬 두었다.

| 영역 | 개수 | 범위 | 위치 |
|---|---|---|---|
| `DB` | 28 | 001~028 | `salt-server/requirements/specs/to-do/` |
| `SRV` | 30 | 006~035 (2개 ARCH) | `salt-server/requirements/specs/to-do/` |
| `BFF` | 29 | 006~034 (1개 ARCH) | `bff/requirements/specs/to-do/` |
| `FE` | 27 | 007~033 (3개 ARCH) | `salt-microFe/requirements/specs/to-do/` |
| `RN` | 31 | 001~031 (3개 ARCH) | `salt-microFe/requirements/specs/to-do/` |
| **합계** | **145** | 아키텍처 9 + 기능 매트릭스 136 | |

기능 매트릭스 136 = F000·F001·F002·F003·F004·F006 각 20 + **F007 16**(F007은 웹 화면이 없으므로 FE 사분면 결번).

부속 산출물: `.claude/rules/` 24개(전부 200줄 이하) · `requirements/decisions/ADR-001-microfrontend-replacement.md` · PM `FEATURE-006` · `FEATURE-007`.

### F008 AI 전망 · 인텔리전스 (2026-09-23)

| REQ | 상태 | 비고 |
|---|---|---|
| `DB-REQ-029` F008 SCHEMA | **done** 2026-10-29(FR-1~25 전부 마이그레이션 · 남은 범위 밖 2 — 전수 조사로 이동) | `forecast` 스키마 — SQL 전용 마이그레이션 7건(차트 일봉 뷰 · 주요 사건 3테이블 + 뷰, 2026-09-24 · 쏠림 신호 2테이블 + 뷰 2, 2026-09-27). `checklists/DB-REQ-029.md` |
| `FC-REQ-001` 기준 모델 · 채점 | **done** 2026-10-29(FR-1~11 완료 · cron 은 `ops/daily.sh` — 전수 조사로 이동) | 90% 구간 커버리지 90.0~90.7%, 기준 대비 +0.7~1% — 예측력 거의 없음(정상). 방향 적중은 기저율과 같았다 → `direction_base_rate` |
| `FC-REQ-004` 수집 · 트리거 | **done** | 바이낸스 224종목 · FRED 8 · DefiLlama. launchd 실패(macOS 권한) → 서버 부팅 트리거 |
| `SRV-REQ-037` F008 전망 API | **done** | `GET /api/coach/forecast`(2026-11-12 삭제 — 화면 소비처 0, F017 단계 5) · `/events` · 소유자 404 · 원화 환산 · 3종 게이트 · 해설 말투 · 숫자 검증기 · 템플릿 · **해설 SSE**(템플릿 먼저 → 검증 통과 LLM 교체, 2026-09-24) · 인용 주소 · 시각 · 조사 · 검증기 부정 명령 · 품질 픽스처 50 · A/B 평가지(FR-12~15, 2026-11-02 — 블라인드 평가 완료 · 템플릿 20/20(Gemini)) · 2026-11-02 토큰 스트림 공급자는 문장 단위 흘림(`SRV-REQ-050` FR-13) |
| `BFF-REQ-037` F008 전망 중계 | **done** | 404 그대로 · 전망 3종 막기 · 기간 4개 · 해설 SSE 중계 · 주요 사건 뷰모델 |
| `FE-REQ-038` F008 변동 범위 카드 | **done** | 상세 분석 우측 — 선 + 부채꼴 차트 · 실시간 점 · 해설 스트림 · 주요 사건 카드. 소유자만. 2026-09-27 판단이 막힌 모드에도 해설 자리 · 이유 · 표본 수를 남기고 해설을 거래 기록 폼 위로(FR-7) · 2026-11-02 출처 칩이 원문 링크 + 게시 시각(FR-7) |
| `SRV-REQ-050` · `BFF-REQ-050` · `FE-REQ-059` 해설 공급자 라우팅 · 진짜 스트리밍 | **done** 2026-11-02 | FR-73 — 로컬 Claude(허용 사용자 · 웹) / Gemini(모바일 · 그 밖) · CLI 격리 · 원장 provider · 문장마다 검사해 즉시 흘림(FR-47 개정) · 깊은 분석 · `X-Salt-Client` · 공급자 문구. 블라인드 3회 다수결 17:3 |
| `FC-REQ-005` 주요 사건(거시 일정) | **done** | 슬라이스 22 를 코인으로 좁힘 — FOMC · CPI · 고용보고서 일정 · 선반영도 · 1 · 5 · 20일 반응 분포(워크포워드) · 평소 대비. BTC 9조합 전부 게이트 통과(표본 33 · 48). 발표일 움직임 평소의 1.25~1.48배, 5일 뒤엔 0.98~1.07배 |
| `FC-REQ-030` 라이브 원장 늦은 봉 · 소스 부분 실패 · 바이낸스 현물 대상 | **in-progress** 2026-12-02 — 코드 done · 사용자 DB 정리 대기 | 원장 결과는 봉이 t+7 에 닿은 뒤에만(as_of 까지의 봉으로 판정 — 진짜 구멍만 `missing_bar`) · `source_status` 는 전부 실패일 때만 실패(`domain/source_status` · `mark_attempts` 다섯 곳) · 현물 일봉 = 업비트 ∩ 선물 ∩ 현물 거래 중(234 → 189, 실패 0). 루트 `F010-ledger-pending-bar-slice.md` |
| `FC-REQ-022` 온톨로지 · 원인 설명 채점 | **in-progress** 2026-11-16 — F017 v4 순서 5 | 네 층(사실 · 근거 · 원인 후보 · 결과) · 원천 열다섯(수급 포함) · 별칭 · 식별자 해소(O2 관문 통과 · 사람 검수 대기) · as-of 함수 셋 · `cause-explain@1` 전진(판정 2027-01-15 ~). 딥리서치 후보 둘 추가 안 함 |
| `FC-REQ-031` · `DB-REQ-048` 이웃 함수 허브 성능 | **done** 2026-12-02(`fix/fc-req-031-hub-neighbors-perf`) | 데이터가 늘어 허브 2홉 290ms > 200ms — CTE 조인이 반복 안쪽(점 수²). 펼침 모은 뒤 한 번 조인 · 걸음은 마지막 홉 앞까지. 허브 2홉 p95 291 → 82ms · 결과 diff 0(두 함수 각 320회). 마이그레이션 함수 둘 적용 |
| `FC-REQ-021` · `DB-REQ-034` · `SRV-REQ-041` · `BFF-REQ-043` · `FE-REQ-046` 국내 증시 일정 | **in-progress** 2026-11-02 — 1단계 구현 · **2026-11-17 2단계 구현**(실적 공시 · 예상 창 — 남은 것 실토큰 QA · 다시 받기 실회차) | 슬라이스 24 — 금통위 · 국내 물가 · 수출입 · 동시만기 × 국내 종목 반응 분포(31종목 + 동일가중 KR-EW), 국내 상세 "주요 사건" · 국내 탭 다가오는 일정(`/api/market/kr/schedule` · `v_upcoming_event`). 2단계 실적 공시 · 예상 창은 `FC-REQ-026` 공시 수집 뒤 |
| `FC-REQ-007` 쏠림 신호(펀딩비 · 김프) | **done** | 슬라이스 23 — ECB 원/달러 · 펀딩비 1년 백분위(중간 순위) · 김프 3일 확정 0 교차 · 신호 뒤 반응(주요 사건과 같은 게이트). 224종목 · 5초. BTC 김프 교차 · 숏 쏠림 9조합 통과, 롱 쏠림은 빗나간 때 없어 막힘 |
| `FC-REQ-002` LightGBM | **done** (챔피언과 동률 — 도전자로 채점만) | v0.1 −6.7~−9.1% → v0.5 · 0.6 변동성 배율로 단순 기준 +0.8~1.1%, 챔피언과 동률. 실험 6회에서 중단 |

**슬라이스 16 · 16b · 20** — 새 영역 `salt-forecast`(Python). 데이터 → 채점 장치가 먼저 섰다. 좋아 보인 숫자 둘(방향 58~64%, 게이트 200/1,156)이
가짜였고 둘 다 장치가 잡았다. 화면(17a · 18 · 19)은 아직 없다. 근거 `requirements/reports/checklists/F008-forecast-baseline.md`

**F008 슬라이스 23 — 쏠림 신호 (2026-09-27, `feat/f008-heat-badge-kimchi`)** — 종목 상세 "쏠림 신호" 카드(소유자 전용): 선물 펀딩비의 1년 중 위치(상위 · 하위 N%, 중간 순위) · 미결제약정 7일 변화 · 김치 프리미엄과 3일 연속 확정 부호 · 지금 이어진 신호(지금 쏠림 · 20일 안 교차)의 1 · 5 · 20일 과거 반응(주요 사건과 같은 함수 · 게이트 · 그림 — `ReactionDetail` 분리). 기획 정정: "과열 배지"는 판정이 아니라 백분위 구간 + 통상 해석 · 원/달러는 FRED(9일 지연) 대신 ECB · 미결제약정은 이력 30일이라 7일 변화만. 결정(2026-09-27): P2 에서 과열 배지 + 김프 먼저. `FC-REQ-007` · `DB-REQ-029` FR-16 · 17 · `SRV-REQ-037` FR-11 · `BFF-REQ-037` FR-9 · `FE-REQ-038` FR-14. 범위 · 검증은 `F008-slice23-positioning-slice.md` · `reports/checklists/F008-slice23-positioning.md`.

### F009 1인 펀드매니저 코치 (2026-09-24)

| REQ | 상태 | 비고 |
|---|---|---|
| `DB-REQ-031` F009 SCHEMA | **done** (슬라이스 1 FR-1~7 · 슬라이스 2 FR-8 `realized_vol` · 슬라이스 6 FR-11 `monthly_reviews` · FR-12 계획 `checklist` 완료 · F011 7f FR-11 개정 `asset_type` 2026-10-26) | `TradePlan` · `DecisionOutcome` · `UserInvestmentProfile` +3(월 손실 예산 · 1회 최대 손실 · 목표 변동성) · `hidePurchasePrice` · `forecast.realized_vol` 뷰 · 월간 복기 스냅샷. 추가만 — 롤백 가능 |
| `SRV-REQ-038` F009 사이즈 · 계획 · 미러 | **done** 2026-10-06 (슬라이스 1 FR-1~8 · 슬라이스 2 FR-11 · 슬라이스 4 FR-9 판정 · 결과 · 미러 · 슬라이스 5 FR-12 입력 중 미리보기 · FR-13 행동 측정 · 슬라이스 6 FR-10 복기 · Brier · 체크리스트 · 한 종목 상한 · 시나리오 · 슬라이스 7 FR-14a · 14b 연승 · 연패 · 시간대 · 요일 완료 · 슬라이스 9 FR-17 흔들림 몫 · 나빴던 날 평균 2026-10-29) | `sizing` · `adherence` · `mirror` · `riskBudget` · `monthlyReview` 순수 함수 · `/api/coach/size-check` · `/plans` · `/risk-budget` · `/mirror` · `/review/monthly` · 일 1회 배치 · `languageGuard` 금지어 추가 · 프롬프트 개인 금액 0건 |
| `FC-REQ-006` 실현 변동성 | **in-progress** (FR-1~8 완료 · GARCH 승격 FR-9 는 26주 라이브 뒤) | EWMA(λ 0.94) 값 · GARCH(1,1) 도전자 · 180일 QLIKE 채점 · 60일 분산 기준에 지면 막음 → `forecast.realized_vol`. 289종목 중 통과 182 |
| `BFF-REQ-038` F009 중계 | **done** (슬라이스 3 FR-1~6 · 슬라이스 5 FR-7 미러 · FR-8 결과 · 태그 확정 · FR-9 size-check `behavior` · 슬라이스 6 FR-10 복기 · FR-11 · 12 · 슬라이스 7 FR-13 미러 연승 · 시간대 완료 · 슬라이스 9 FR-14 흔들림 몫 · 꼬리 2026-10-29) | 뷰모델 조립 · 격리 · 재계산 금지 · 거래 + 계획 조립(`/api/app/coach/trades`) · 비소유자 응답에 도달 확률 필드 없음 |
| `FE-REQ-039` F009 카드 | **done** 2026-10-30 (마지막 실경로 미검증 BFF 경유 국내 주식 저장 닫음 · 슬라이스 3 FR-1~12 · 슬라이스 5 FR-14~20 미러 · 태그 확정 · 폼 한 줄 · 슬라이스 6 FR-21~24 복기 · IPS 3문항 · 시나리오 · 진입 전 체크 · 슬라이스 7 FR-25 · 26 연승 · 연패 · 진입 시간대 · 요일 완료 · 슬라이스 9 FR-27 흔들림 몫 · 나빴던 날 평균 2026-10-29 · 슬라이스 10 FR-13 매입가 숨김 2026-10-29) | 거래 폼 "계획(선택)" + 결과 라인 · "내 계획" 카드 · 리스크 게이지 3 · 매입가 숨김 · "내 거래 미러" · 월간 복기 · `DisclosureSlot`. 새 라우트 0 · 입력 30초 · WCAG AA |
| `SRV-REQ-039` F009 성적 4요소 | **done** 2026-10-07 (슬라이스 8) | 성적 자리마다 `claim`(기간 · 표본 · 기준 · 빗나간 수/판정 수, 빈 칸은 이유 코드) · 게이지 `baselinePositiveRate` · `languageGuard` `performance_wording`(AI 가 예측 · 합산 · 미실현 수익률). 응답 추가만 |
| `SRV-REQ-040` F011 국내 주식 | **in-progress** 2026-10-07 (슬라이스 0 · 1) · 2026-10-08 (슬라이스 3 FR-29~31 — 당일 OHLC · 정렬/기간 · 관심 종목 `kr_stock`) · 2026-10-08 (슬라이스 3b FR-11 · 33~36 — 거래 입력 `kr_stock` · 저장 시세 평가 · 유니버스 보유 · `codes`) · 2026-10-27 (슬라이스 6b FR-51 호가 · 52 시간외 단일가 · 53 KIS 우선순위 줄 · 놓친 cron 회차 · FR-50 이어 받기) | KIS 조회 TR 허용 목록 · 토큰 DB 캐시 · 마스터 · 달력(일봉 역산) · 일봉 2년 · 현재가 1분 · WS 41 슬롯 · 5분봉(보정 · 30일 백필) · SSE · provider 상태 · `/api/market/kr/*` 소유자 전용. · 2026-10-08 (슬라이스 4 FR-60~66 · 37 · 38 — 지표 · 판단 · 채점 · 성적표 자산군 분리 · 장기만 · 일봉 120 · 거래일 채점 · 소유자 전용 · 리스크 예산 · 사이즈 · 계획 연결). 남은 것: 시간외 단일가 필드(FR-27) · 전망(슬라이스 5) · 2026-11-21 날마다 다른 장 시간(수능일 · 새해 첫 개장일 — `F011-kr-shifted-session-slice.md`, 2단계 예측 `FC-REQ-009`) |
| `DB-REQ-033` F011 국내 주식 스키마 | **done** 2026-10-07 · 2026-10-27 FR-9 `kr_stock_quotes` 시간외 칸(6b) | `AssetType` `kr_stock` · `kr_stock_master` · `kr_stock_quotes` · `external_api_tokens` · `market_holidays`. 추가만 — 롤백 = 표 4 DROP. 2026-10-08 `kr_stock_quotes` OHLC 3열(`20261008100000_kr_stock_quote_ohlc`) · 2026-10-23 `kr_stock_master.is_liquidation`(5e) |
| `BFF-REQ-040` F011 국내 주식 화면 계약 · 실시간 중계 | **done** 2026-10-08 (슬라이스 2 · 3 FR-11~13 필터 · OHLC · 관심 종목 · 3b FR-15 · 16 거래 `assetType` · 보유 요약 이름) · 2026-10-27 FR-29 호가 · FR-30 `afterHours`(6b) | `/api/app/market/kr/{session,overview,search,:code,:code/chart}` 뷰모델(캐시 없음 · 키 없음 `disabled` · 404 그대로) · WS `assetType: "kr_stock"` 구독 → 연결별 서버 SSE → 500ms 묶음 `price_update` · 슬라이스 4 FR-17~19 판단 자산군 · 이력 · 성적표 접두 · 계획 400 해제. 소비처는 `FE-REQ-041` |
| `FE-REQ-041` F011 국내 주식 화면 | **done** 2026-10-08 (슬라이스 3 · 3b · 4) · 2026-10-23 FR-23 (5d) · 2026-10-27 FR-33 호가 · FR-34 시간외 줄(6b) | `/investments` 제목 아래 자산군 탭(코인 · 국내 주식, 소유자만) — 코인과 같은 표 · 필터 · 미리보기 · 관심 종목, 데이터만 다르다 · 장 상태 줄 · 상하한 · 종목 상태 · 시세 출처 배지 · WS 구독 토큰 · 상세 `/investments/{6자리}`(noindex) · 로고(서버 판정) · 3b 거래 기록(같은 폼 · 호가 단위 안내, FR-16~18) · 4 장기 판단 칸 · 막음 사유 · 성적표 자산군 머리 · 거래 폼 계획 · 크기 계산(FR-19~22) · 5d 변동 범위 카드(FR-23 — 코인과 같은 카드, 거래일 안내 · 보유 "주" · 직전 거래일 종가) · 2026-10-29 FR-35 주문 전 체크 |
| `FC-REQ-019` 판정 창 · 빗나간 수 | **done** 2026-10-07 (슬라이스 8) | `forecast.gate` · `event_reaction_stats` 에 판정 창 · 빗나간 수 · 판정 대상 수. `DB-REQ-029` FR-25 마이그레이션 `20261007120000`(추가만) |
| `BFF-REQ-042` F009 성적 4요소 중계 | **done** 2026-10-07 (슬라이스 8) | `toPerformanceClaim` 순수 함수 하나 · 뷰모델 7. 깨진 칸은 `not_recorded`, 목표 비중 자리가 바뀌면 `null` |
| `FE-REQ-045` F009 성적 4요소 줄 | **in-progress** (슬라이스 8 코드 완료 · 추천 · 판정 실데이터 화면 미확인) | `PerformanceClaimLine` 10곳 · 라벨 정정(틀렸던 때 N건 · 추천 최근 N회 · 사례 제목) · `@repo/core` `PerformanceClaim` |

**선행**: Codex Astra 코드 진단 C01~C06(`feature-audits/2026-09-24-ai-investment-deep-research.md`) — 성적표 정의(C04 MDD 오명 · C05 기간 · C06 시드 분리)를 먼저 고친다. 기존 F004 · F008 REQ 개정으로 처리.

**F009 슬라이스 0 — 신뢰성 수정 (2026-09-24 ~, `feat/f009-slice0-reliability`)** — C04 → C05 → C06 → C02 → C03 → C01 순. **C04 완료**: 성적표 `maxDrawdown` → `worstObservedReturn`(라벨 "가장 나빴던 수익률"). 값은 표본 최저 단일 수익률이라 MDD 가 아니었다 — 계산은 그대로, 이름만. 서버 FR-30 예외 2건째(`SRV-REQ-025` FR-55 · `BFF-REQ-024` FR-39 · `FE-REQ-026` FR-163). **C05 완료**: 모드 기간 = 채점 기간(단타 24시간 · 장기 30일) — 해설 "약 25분" · 판단 "1주~1년" 삭제, `validity.code` 값 `scalp_24h` · `long_term_30d`, 해설 기간은 LLM 대신 주입(`SRV-REQ-025` FR-56 · `SRV-REQ-024` FR-103 · `FE-REQ-026` FR-164). **C06 완료**: 판단 표본에 `sample_origin`(live · backtest · synthetic) — 실측 성적은 live 만, 운영에서 합성 집계 설정을 켜면 기동이 막힌다. 로컬 시드 240행은 이제 게이트를 열지 않는다(`DB-REQ-017` FR-60 · `SRV-REQ-024` FR-172). **C02 완료**: 해설 캐시 키 = 모델 · 시스템 지시 · 프롬프트 전체의 해시(옛 키는 가격 200 이상이면 늘 같았다, `SRV-REQ-025` FR-57). **C03 완료**(지표 이름 제외): 해설 숫자를 값 · 단위 · 방향으로 대조하고 근거 숫자 없는 인과 문장을 버린다(`SRV-REQ-037` FR-7a). `FEATURE-008` FR-42 · 43 상태를 실제에 맞췄다. **C01 완료 — 슬라이스 0 끝**: 해설 요청이 `{ symbol, mode }` 로 줄고 사실은 판단 게이트와 같은 재료로 서버가 조립한다 · 응답 `facts.hash`(`SRV-REQ-025` FR-58 · `FEATURE-008` FR-40 완료). 범위 · 검증은 `F009-slice0-reliability-slice.md` · `reports/checklists/F009-slice0-reliability.md`.

**F009 슬라이스 1 — 계획 · 사이즈 · 리스크 예산 서버 (2026-09-24, `feat/f009-slice1-plan-sizing`)** — 화면 없음. `POST /api/coach/size-check`(최대 손실 · 1회 · 월 예산 대비 · 참고 수량 상한 · 변동성 타깃 · 5연속 손절 · 켈리, 못 구한 값은 `null` + 사유), `GET · PUT /api/coach/risk-budget`(이번 달 낙폭 · 종목 집중도 · 회전율 · 올해 수수료 — 넘어도 막지 않는다), `/api/coach/plans`(전부 선택 · 거래 연결 뒤 손절가 · 계획 수량 · 오를 확률 잠금). 월 손익은 평단 없이 시가 평가 항등식(KST 월). 실현 변동성은 슬라이스 2 전까지 `insufficient_data`. DB: `trade_plans` · `decision_outcomes`(쓰기는 슬라이스 4) · 프로필 예산 +5 · 매입가 숨김(`DB-REQ-031` FR-1~7 · `SRV-REQ-038` FR-1~8). 범위 · 검증은 `F009-slice1-plan-sizing-slice.md` · `reports/checklists/F009-slice1-plan-sizing.md`.

**F009 슬라이스 2 — 실현 변동성 (2026-09-24, `feat/f009-slice2-realized-vol`)** — 화면 없음. `salt-forecast` 작업 `volatility`(매일 배치 마지막)가 업비트 일봉 289종목의 EWMA 연율 변동성을 계산하고 마지막 180일 다음 날 분산 예측을 QLIKE 로 채점한다. 값은 EWMA 고정 · GARCH(1,1) 은 도전자로 저장만(채점 창으로 고르면 검증이 아니다). 60일 이동 분산에 지면 막는다 — 통과 182 · 이력 부족 64 · 기준에 짐 43(ETH 포함). 서버 `realizedVolatility` 가 `forecast.v_realized_vol` 을 읽어 사이즈 계산 변동성 타깃이 산다(3일 넘으면 `null`). `FC-REQ-006` FR-1~8 · `DB-REQ-031` FR-8 · `SRV-REQ-038` FR-11. 범위 · 검증은 `F009-slice2-realized-vol-slice.md` · `reports/checklists/F009-slice2-realized-vol.md`.

**F009 슬라이스 3 — 거래 기록 폼 · 게이지 (2026-09-24, `feat/f009-slice3-trade-form`)** — 사용자가 처음 쓴다. 종목 상세 우측에 "내 계획" 카드와 거래 기록 카드(구분 · 수량 · 단가 · 날짜 + 접힌 "계획(선택)" 손절가 · 이유, 300ms 뒤 서버 사이즈 계산 결과 줄), 코치 리포트에 리스크 예산 패널(게이지 3 + 월 · 1회 기준 입력, 리포트와 따로 실패). BFF 가 거래 → 계획을 조립하고(`/api/app/coach/trades`, 계획만 실패하면 "계획만 다시 저장") 사이즈 · 예산 · 계획을 모양 검사만 해 옮긴다. `@repo/ui` `DisclosureSlot`(3종 고지 고정) · `TextField` `compact`(참고 화면 실측 32px). 손절 % 프리셋 · 매입가 숨김은 보류(프론트 금액 계산 · 평단 화면 없음). `BFF-REQ-038` FR-1~6 · `FE-REQ-039` FR-1~12. 범위 · 검증은 `F009-slice3-trade-form-slice.md` · `reports/checklists/F009-slice3-trade-form.md`.

**F009 슬라이스 4 — 준수 판정 · 미러 (2026-09-27, `feat/f009-slice4-adherence-mirror`)** — 화면 없음. 서버가 사용자 거래 전체를 한 번 되감아(FIFO + 매수 수수료) 연결된 매수 계획마다 준수 라벨(업비트 일봉 종가 · 24시간 유예, `stop_not_honored` > `stop_slipped` > `size_exceeded` > `honored`)을, 매도마다 결정 결과(순손익 · 수수료 · 보유일 · R · 청산 30일 뒤 보유 수익률 · 자동 태그 4종 과반 규칙)를 6시간마다 멱등으로 다시 만든다. 사용자는 라벨(`PATCH /plans/:id`)과 태그(`PUT /outcomes/:id/tags`)를 고치고 원본은 남는다. `GET /api/coach/mirror` 가 준수율 · PGR/PLR · 실제 TWR vs 보유 · 회전율 기준선 · 태그 비용 · 엣지 없음을 요청 때 센다(표본 < 20 도 값을 준다). 마이그레이션 없음. `SRV-REQ-038` FR-9. 범위 · 검증은 `F009-slice4-adherence-mirror-slice.md` · `reports/checklists/F009-slice4-adherence-mirror.md`.

**F009 슬라이스 5 — 내 거래 미러 화면 (2026-09-27, `feat/f009-slice5-mirror-screen`)** — 사용자가 본인 데이터로 규칙의 값을 본다. 코치 리포트에 "내 거래 미러" 섹션(익절 · 손절 보유일 + PGR/PLR · 그냥 들고 있었으면 vs 실제 · 계획 지킴 · 실수 태그별 손익 · 엣지 없음 배지 · 회전율 + 기준선 출처 · 최근 행동, 줄마다 표본 배지)과 청산별 태그 확정(자동 후보 → 체크박스로 확정, 모달 없음). 거래 폼 아래에 엣지 없음 한 줄(매수)과 "오늘 처음 본다면" + 계획 손절 vs 지금(매도) — 차단 아님. 서버는 size-check 에 `behavior`(배치와 같은 되감기로 태그 후보 · 엣지 없음 · 매도 프레이밍, 저장 안 함)를 더하고, 행동 3규칙을 저장 · 알림하지 않는 요청 시 측정으로 바꿨다(FR-21 — 코치 상세 · 행동 코치 · 추천 점수 감점이 같은 판정을 본다). 결정(2026-09-27): 서버 포함 · 알림 이번에 끔 · 추격 판정 입력 시점 저장 안 함. 마이그레이션 없음. `SRV-REQ-038` FR-12 · 13 · `BFF-REQ-038` FR-7~9 · `FE-REQ-039` FR-14~20. 범위 · 검증은 `F009-slice5-mirror-screen-slice.md` · `reports/checklists/F009-slice5-mirror-screen.md`.

**F009 슬라이스 6 — 월간 복기 · Brier · 진입 전 체크 · IPS · 시나리오 (2026-09-27, `feat/f009-slice6-monthly-review`)** — 학습 루프가 닫힌다. 코치 리포트에 월간 복기(월초에 지난달 KST 를 한 번 정리해 `monthly_reviews` 에 저장, 고치지 않음 — 이번 달 한 가지 · 그달 거래 · 비용 최대 태그 · 내 기준을 넘은 날(지금 설정 기준) · 계획 지킴 · 처분효과 · 보유 대비 · 회전율 · 오를 확률 Brier, 달 고르기), 리스크 예산 패널에 IPS 3문항(원/% · 한 종목 상한)과 "내리면 얼마"(−10/−30/−50% · 2022-11 FTX 구간, 확률 없음), 거래 폼 계획 안에 진입 전 체크(본인 실수 태그 질문 + 프리모템 → 무효화 조건, 기록만), 미러에 오를 확률 채점 줄. 서버는 보유 대비와 이탈 일수가 같은 일별 평가금을 보게 `portfolioSeries` 를 뽑았다(값 불변). 결정(2026-09-27): 서버 포함 · 다섯 가지 한 슬라이스 · 3문항은 게이지 패널 · Brier 는 서버 채점만 · 복기 월초 저장. 마이그레이션 2(추가만). `DB-REQ-031` FR-11 · 12 · `SRV-REQ-038` FR-10 · `BFF-REQ-038` FR-10~12 · `FE-REQ-039` FR-21~24. 범위 · 검증은 `F009-slice6-monthly-review-slice.md` · `reports/checklists/F009-slice6-monthly-review.md`.

**F009 슬라이스 7 — 연승 · 연패 · 진입 시간대 · 요일 (2026-09-27, `feat/f009-slice7-streak-timeofday`)** — 미러에 두 줄이 더해진다. 지금 이어지는 연승 · 연패와 최장 기록, 연속 3건 뒤 매수 금액 ÷ 평소(비율 ≥ 1.2 이고 연속 뒤 매수 ≥ 20 일 때만 서버가 `observed` — 화면은 이때만 문장 + 금액 비교의 한계 한 줄). 청산을 진입 시각(KST) 새벽 · 오전 · 오후 · 저녁과 요일로 묶은 이익 비율 · 평균 수익률 · 손익, 줄마다 표본 배지. 순손익 0 청산은 연속을 끊고, 연속 상태는 매수 전에 닫힌 청산만 본다. 기획 정정: KST 0시 정각 진입은 날짜만 적은 거래라 시간대에서만 빼고 요일은 센다(FR-22 "시각이 없으면 섹션 없음" → 요일은 늘). 새 경로 · 새 쿼리 · 저장 · 마이그레이션 없음. 같은 브랜치에 AI 해설 카드 고침 — C06 뒤 판단이 막힌 모드에서 카드가 자리째 사라지던 것을 자리 · 이유 · 표본 수로 남기고(버튼 · 성적 · 사례 없음) 거래 기록 폼 위로 올렸다(`FE-REQ-038` FR-7 · `FE-REQ-026` FR-135). 결정(2026-09-27): 슬라이스 7(FR-20 · 22) 착수 · CVaR(FR-26)은 주식 확장 때(2026-10-29 슬라이스 9 로 닫힘) · 해설은 게이트 유지 + 이유 + 위로. `SRV-REQ-038` FR-14a · 14b · `BFF-REQ-038` FR-13 · `FE-REQ-039` FR-25 · 26. 범위 · 검증은 `F009-slice7-streak-timeofday-slice.md` · `reports/checklists/F009-slice7-streak-timeofday.md`.

**F009 슬라이스 8 — 성적 문구 4요소 (2026-10-07, `feat/f009-fr33-performance-wording`)** — FR-33(Must, Draft 였다). 서비스가 자기 성적을 말하는 자리 10곳(판정 블록 · 상세 · 해설 카드 · 추천 · 성적표 · 게이지 · 변동 범위 · 주요 사건 · 쏠림 반응 · 목표 비중 본문 · 요약 띠)에 기간(첫~마지막 채점일) · 표본 · 기준 · 빗나간 수를 한 줄로 붙이고, 정의 안 되는 칸은 이유를 쓴다. 틀린 라벨 정정: "틀렸던 때 N건"이 사례 목록 상한(3)을 셌다 · 추천 "최근 N회"가 전체 기간이었다 · 틀린 것만 오는 목록 제목이 "맞았던 때 · 틀렸던 때"였다. 변동 범위 · 사건 반응은 판정 창 날짜 · 빗나간 수 전체가 저장돼 있지 않아 쓰기 주인(salt-forecast)이 판정할 때 남긴다(마이그레이션 `20261007120000`, 추가만). 검증기 `performance_wording`. 결정(2026-10-07): 서비스 성적만(미러 · 복기 · 보유 손익 제외) · 첫~마지막 채점일 · 빈 칸 + 이유. `SRV-REQ-039` · `FC-REQ-019` · `DB-REQ-029` FR-25 · `BFF-REQ-042` · `FE-REQ-045`. 범위 · 검증은 `F009-slice8-performance-claim-slice.md` · `reports/checklists/F009-slice8-performance-claim.md`.

**F009 슬라이스 9 — 흔들림 몫 · 나빴던 날 평균 (2026-10-29, `feat/f009-fr26-cvar-risk-contribution`)** — FR-26(Could, "주식 확장 때"로 미뤄 둔 것 — F011 로 국내 주식이 들어와 조건이 찼다). 리스크 예산에 두 칸: 종목마다 보유 전체 흔들림 중 몫(실현 공분산 오일러 분해 — 비중보다 크면 다른 보유와 같이 움직인 만큼, 음수면 줄임)과 최근 1년 가장 나빴던 5% 날의 평균 손실(과거 CVaR 95%, 원). F011 FR-46 합산 변동성의 같은 행렬 · 같은 축(국내 보유면 KRX 거래일)을 썼다. 확률 · 예측 필드 0. 실 DB 독립 재계산이 소수 6자리까지 같다. 범위 `F009-slice9-cvar-risk-contribution-slice.md`, 검증 `checklists/F009-slice9-cvar-risk-contribution.md`.

**F011 — 날마다 다른 국내 장 시간 (2026-11-21, `fix/kr-shifted-session`)** — 수능일(2026-11-19, 10:00~16:30) 5분봉이 09:00~15:30 고정 처리로 깨졌다(68봉 · 09:30 동시호가 예상가 봉 · 16:30 종가 없음 · 거래량 일봉의 75%). 장 상태 · 시세 창 · 보정 커서 · 칸 수 · 종가 봉 판정 · 1분봉 묶기 · 실시간 거름이 모두 그날 장 시간(`krRegularHoursOn`)으로 · 새해 첫 개장일 10:00 · 원천 받은 날만 장 시간 밖 봉 정리. 계약 무변경. **2단계(같은 날, `fix/fc-kr-shifted-session`)** — 예측 일봉 공개 시각을 그날 값으로(수능일 17:00 — 고정 16:00 은 누수) · 5분봉 그날 정규장 · 장 밖 봉 정리, `FC-REQ-009`(걸친 `FC-REQ-005` · `020` · `021` · `022` · `027` · `028`). `SRV-REQ-040` · `DB-REQ-033`(파일만). 루트 `F011-kr-shifted-session-slice.md`

**F011 슬라이스 0 · 1 — 국내 주식 시세 기반 + 실시간 (2026-10-07, `feat/f011-slice0-kis-foundation`)** — 화면 없음. 한국투자증권 Open API 를 조회 TR 허용 목록으로만 부르는 클라이언트(주문 · 계좌 TR 0건 테스트), 종목 마스터 4,400 · 개장일 달력 · 일봉 2년(50종목 × 486) · 현재가 1분 · WS 체결 41 슬롯 → 1초 배치 · 5분봉 집계(KIS 분봉과 종가 일치) · SSE, 저장값만 읽는 `/api/market/kr/*`(소유자 전용 · 키 없으면 503). 사용자 요구: 실시간 워커 · 코인과 같은 기능 · 성능. 기획 정정: 시세 표 분리(`MarketAsset` 은 코인 경로가 자산군을 안 거름) · SSE 사용자 JWT · 휴장일 KIS 거부 → 일봉 역산. `SRV-REQ-040` · `DB-REQ-033`. 범위 · 검증은 `F011-slice0-1-kis-foundation-slice.md` · `reports/checklists/F011-slice0-1-kis-foundation.md`.

**F011 슬라이스 2 — 국내 주식 화면 계약 · 실시간 중계 (2026-10-08, `feat/f011-slice2-bff-kr-stock`)** — 화면 없음. 서버 `/api/market/kr/*` 를 BFF `/api/app/market/kr/*` 5경로로(필드를 골라 옮김 · 형식 검증 먼저 · 계약 깨짐 → `unavailable` · 키 없음 → `disabled` · 소유자 아님 404 그대로), WS 는 `assetType: "kr_stock"` 구독이 연결마다 자기 토큰으로 서버 SSE 를 열어 그 연결의 코드만 500ms 로 묶어 코인과 같은 `price_update` 로 준다. 기획 정정: BFF 캐시 버림(응답이 소유자 판정에 걸림) · SSE 내부 토큰 → 연결 토큰(구독 메시지) · 필드 이름은 먼저 선 서버 것. `BFF-REQ-040`. 범위 · 검증은 `F011-slice2-bff-kr-stock-slice.md` · `reports/checklists/F011-slice2-bff-kr-stock.md`.

**F011 슬라이스 3 — 국내 주식 화면 (2026-10-08, `feat/f011-slice3-fe-kr-stock`)**: `/investments` 제목 아래 자산군 탭(코인 · 국내 주식)을 두고 탭 아래 표 · 필터 · 우측 미리보기 · 관심 종목을 자산군으로 매개변수화(국내 주식 행을 코인 행 모양으로). 같은 5열 · 필터를 위해 서버 · BFF 계약 확장 — 당일 시가/고가/저가(마이그레이션) · `sort`/`order`/`period`(코인과 같은 값) · `periodChange` · 관심 종목 `kr_stock`. 소유자 아니면 탭 없음 · 상세 noindex. 실측 정규장(WS 국내 주식 4초 234건 · 별 추가/제거 · 비소유자 · 비회원). 기존 버그 수정: 관심 별 클릭이 상세로 번짐. KIS 앱 키 모의투자용 확인. 루트 `F011-slice3-fe-kr-stock-slice.md`

**F011 슬라이스 4 — 국내 주식 코치 (2026-10-08, `feat/f011-slice4-kr-stock-coach`)**. 코치가 국내 주식을 **자산군 분리 채점**으로 판단한다 — `signalType` `kr_stock.long_term.<action>`(코인 행 무변경), 장기만, 종목별 일봉 120 거래일 · 일봉 지표 전엔 `insufficient_history` + 수치, 신선도 · 채점 종가는 거래일(만기일 이전 마지막 거래일 종가), 왕복 비용 env. 판단 대상은 시세 유니버스. 소유자 전용(종목 코치 404 · 해설 · 성적표). 리스크 예산 · 사이즈 · 계획 연결이 코인 + 국내 주식을 한 예산으로 본다. 화면: 상세 장기 판단 칸 · 성적표 자산군 머리 · 거래 폼 계획 · 크기 계산. 루트 `F011-slice4-kr-stock-coach-slice.md`

**F011 슬라이스 3b — 국내 주식 거래 기록 (2026-10-08, `feat/f011-slice3b-kr-stock-trades`)**. 거래 입력이 `assetType: kr_stock` 을 받는다(소유자 · 마스터 코드만, 호가 배수 아니어도 통과). 국내 주식 보유는 서버가 `kr_stock_quotes` 로 **읽어서** 평가(기록 직후 · 시세 회차 뒤 — 코인처럼 BFF 가 밀어 넣지 않는다) · 유니버스 첫 순위 = 보유 · 장 밖에도 시세 없는 종목 채우기. 화면은 국내 주식 상세 오른쪽 열에 코인과 같은 거래 폼(계획 · 크기 계산 없이 — 코치는 슬라이스 4, BFF 가 국내 주식 + 계획을 400) · 호가 단위 안내 · 홈 요약 이름 · 로고. `SRV-REQ-040` FR-11 · 33~36 · `BFF-REQ-040` FR-15 · 16 · `FE-REQ-041` FR-16~18 · `FE-REQ-039` · `SRV-REQ-006` 9-7 닫힘. 루트 `F011-slice3b-kr-stock-trades-slice.md`.

**F011 슬라이스 5 — 국내 주식 변동 범위 (2026-10-08, `feat/f011-slice5-kr-stock-forecast`)**. 전망 배치가 국내 주식 변동 범위를 코인과 **같은 엔진 · 채점 · 게이트**로 만든다. 엔진의 시간 규칙(격자 · 라벨 기간 · 신선도 · 주당 봉 수)을 자산군 달력(`Schedule`)으로 빼고(코인 출력 해시 52,768행 불변), 국내 주식 달력 = 서버 개장일 ∪ 일봉 날짜 · as_of 거래일 09:00 KST · 격자 주 첫 거래일 · h주 = 5h 거래일 · 종가 공개 16:00 KST. Python 은 KIS 를 부르지 않고 서버 일봉을 옮긴다. 모델 버전 `kr-` 접두로 보정 · 채점 풀 · 게이트가 코인과 갈린다. 백테스트 51종목 × 78주: 90% 커버리지 87.9~91.2% · 기준 대비 +0.4~1.0% · 게이트 전체 렌더 11/204 · 범위 166. 과거 3시점 재현 1,224행 차이 0(이 비교가 개장일 `synced_at` 필터 버그를 잡음). 화면 경로 없음(서버가 `KRW-` 만 읽는다 — FR-83 은 5b). `FC-REQ-009`. 루트 `requirements/specs/in-progress/F011-slice5-kr-stock-forecast-slice.md`

**F011 슬라이스 5b — 국내 주식 전망 서버 읽기 · σ · 실력 감사 (2026-10-09, 같은 브랜치)**: `daily.sh` 경로 확인(휴장일 as_of 재사용 · 멱등) · 서버 전망 리더가 `KRW-X` · `X` 두 키로 국내 행을 읽고 봉 시각을 그날 00:00 UTC 로 정렬(`v_daily_close` 에 `kis`) · 국내 σ(252 거래일, 47/51). → 8주 블록 플라시보로 국내 게이트 11/204 가 우연과 구분 안 됨(p≈0.26, 코인 139/997 p<0.001) · 원인 = 현재 시총 상위 51종목 생존 편향 + 겹치는 라벨 iid 부트스트랩 + 종목별 다중 검정 → **국내 카드 화면 보류**. → 웹 딥리서치 6갈래(`requirements/reports/research/reports/국내 주식 코치 전망 설계.md`) → `FC-REQ-020`(to-do) · `SRV-REQ-040` FR-40~47(Draft). 결정: KIS 모의 키 유지 · 시간외 후순위 · 소유자 전용 유지(약관). 루트 `requirements/specs/in-progress/F011-slice5b-kr-forecast-read-slice.md` · 다음 `requirements/specs/in-progress/F011-slice5c-kr-forecast-accuracy-slice.md`

**F011 슬라이스 5c — 국내 주식 전망 정확도 (2026-10-09 ~, `feat/f011-slice5c-kr-forecast-accuracy`, 진행 중)**. P0(`FC-REQ-020` FR-1~6): 국내 실력 판정을 종목별 iid 하한에서 자산군 × 기간 풀링 검정(HLN-DM · 날짜 블록 부트스트랩 · 비중첩, Holm)으로, 종목은 거부권만, 모델은 위치 0(`kr-ens-baseline@0.2.0`), 상시 플라시보 · 꼬리별 커버리지 → 4기간 미통과. P1: 서버 전 종목 일봉 5년(`SRV-REQ-040` FR-40, 2,600종목 · 286만 행) + 사전등록 시점 고정 유니버스 `kr-universe@1`(20거래일 거래대금 ≥ 10억 · 250봉, 격자당 973종목) → 4기간 미통과(위치 0 이 기준보다 −0.1~−0.6%), 꼬리 쏠림은 해소 → 국내 카드 0. P2(같은 날, `feat/f011-slice5c-p2-kr-scale`): 사전등록 `kr-scale@1` — 풀링 HAR · 범위 분산 · 시장 성분 · 패널 FHS · σ̂ 3버킷 Mondrian, 판정 대상 `kr-har-mondrian@0.1.0` 1주 +2.00% · 2주 +1.34% 통과 · 플라시보 17%(p 0.085) → **챔피언 교체**, 게이트 1주 662 · 2주 574. 3 · 4주는 형태가 깎아 미통과(절제의 범위 HAR 는 4기간 통과 → `kr-scale@2`). 매일 작업 엔진 `since` 로 163 → 46초. P3(2026-10-20, `feat/f011-slice5c-p3-kr-range-har`): 엔진 성능(출력 해시 동일) · 사전등록 `kr-scale@2` — 이미 본 범위 HAR 를 선택 보정 α 0.0125 + P2 판정에 안 쓴 앞 104주로 재서 4기간 통과 · 플라시보 6% → **챔피언 `kr-har-range@0.1.0`**. 직전 챔피언은 앞 창 0기간. ACI · 분산비 절제는 개선 없음. → 국내 달력 신선도 수정(원천이 멈추면 평일 가정) — 서버가 10-09 부터 꺼져 있었다 — 같은 날 10-19 봉까지 채워 게이트 다시 켜짐. 백테스트 139분 · 5.9GB(예산 초과). P4(2026-10-20, `feat/f011-slice5c-p4-kr-backtest-perf`): 성능만 — 300종목 전체 프로파일(플라시보 77%) → 일봉 청크 읽기 · 플라시보 배열판 · 표시용 하한 지연 · 엔진 배열만 · 출력 열 저장, `kr_backtest` 139분 · 4.9GB → 14.9분 · 2.04GB, 리포트 바이트 동일. 체크리스트 `requirements/reports/checklists/F011-slice5c-kr-forecast-accuracy.md`.

**F011 슬라이스 5d — 국내 주식 변동 범위 카드 화면 (2026-10-23, `feat/f011-slice5d-kr-forecast-card`)**. 5c P3 챔피언(`kr-har-range@0.1.0`)이 4기간 풀링 게이트를 통과해 국내 상세 오른쪽 열에 코인과 같은 "자세히 — 변동 범위"(`ForecastCard` `assetType="kr_stock"`)를 연다. 국내만 다른 문구 셋(거래일 안내 · 보유 "주" · 직전 거래일 종가 기준가) · 면책은 카드 아래. **FE 만** — BFF · 서버 계약 변경 없음(5b 두 키 조회). 처음 DB 국내 카드는 전부 `stale_inputs`(서버가 10-20 뒤 꺼져 일봉 멈춤) — 고정 응답 4상태로 먼저 확인, 이어 서버 기동 · `ingest_kr_stock` · `kr_daily` 뒤 실데이터(삼성전자 1 · 2주 렌더 · 3 · 4주 `miscalibrated` · 1440/1024/800) · 비소유자 404 확인. `FE-REQ-041` FR-23. 후속: 실데이터에서 거부권 걸린 국내 카드 32/48 이 범위 게이트(보정만)로 켜진 것을 찾아 예측 · 서버 · 화면을 고쳤다(ADR-003 §8) — 국내 범위 카드 1주 48 → 16 · 2주 46 → 14 · 3주 42 → 10 · 4주 39 → 10.

**F011 슬라이스 6 — 국내 지수 · 투자자별 순매수 (2026-10-26, `feat/f011-slice6-kr-index-investors`)** → 슬라이스 6(부가 정보, 전부 Should) 넷 중 **코스피 · 코스닥 요약(F011 FR-48)** · **투자자별 순매수(FR-29)** 선택. 서버가 지수를 현재가 회차 뒤 매분(시세 시간대만), 투자자 순매수를 개장일 18:40 에 유니버스 종목마다 30거래일 덮어쓰기(당일 행은 18:00 뒤만)로 모아 새 표 2개에 두고, 읽기는 저장값만(**SRV-REQ-040 FR-49 · 50**, **DB-REQ-033 FR-7 · 8**). BFF 두 경로(**BFF-REQ-040 FR-27 · 28**), 화면은 국내 탭 요약 띠 자리 지수 칸 · 상세 차트 아래 10거래일 표 + 서버 합계(**FE-REQ-041 FR-31 · 32**) — 사실만, 해석 문구 0. 부가 작업은 한도 초과를 만나면 회차를 접는다(**FR-91 부분**). 실측: 지수 코스피 5469.47 · 투자자 50종목 1,450행 39초 · 화면 3폭 axe 0. 투자자 기록은 예측 피처가 아니다(`FC-REQ-020`). 루트 `requirements/specs/done/F011-slice6-kr-index-investors-slice.md` · 체크리스트 · 회고. 남은 슬라이스 6b: 호가 · 시간외 단일가 · FR-91 전체.

**F011 슬라이스 6b — 호가 10단계 · 시간외 단일가 · KIS 호출 우선순위 · 놓친 회차 (2026-10-27, `feat/f011-slice6b-kr-orderbook-priority`)**. 슬라이스 6 시간 게이트 확인에서 10-26 18:40 투자자 회차가 로그 없이 사라진 것을 찾았다(맥 수면 → node-cron `missed execution`, 다시 안 돈다) → 스케줄러 `catchUp`(하루 몇 번 작업만 · 전 종목 일봉 제외) · 투자자 이어 받기 + 21:40 회차(**SRV-REQ-040 FR-50 개정 · FR-53**). KIS 페이서를 우선순위 줄로(토큰 > 현재가 · 호가 > 일봉 > 지수 · 투자자 · 시간외, **F011 FR-91 전체**) — 기본 속도는 3 그대로(2 · 1.5 로 내려도 장중 초과율 19~23% 그대로라 되돌림). 호가는 저장하지 않는 요청 시점 조회 · 10초 캐시(**FR-51**, 장중 0.4~3.5초), 시간외 단일가는 16:11 … 18:01 10분마다 현재가 행 새 칸에(**FR-52**, **DB-REQ-033 FR-9**) — 정규장이 열리면 응답에서 사라진다. BFF 호가 경로(타임아웃 5초) · 시세 `afterHours`(**BFF-REQ-040 FR-29 · 30**), 화면은 국내 상세 차트 아래 [투자자 | 호가] 줄 · 머리 시간외 한 줄(**FE-REQ-041 FR-33 · 34**) — 사실만. 실측: 호가 10단계 · 1440/800 · axe 새 요소 0. 루트 `requirements/specs/done/F011-slice6b-kr-orderbook-priority-slice.md` · 체크리스트 · 회고.

**F011 슬라이스 7f — 월간 복기 국내 주식판 (2026-10-26, `feat/f011-kr-monthly-review`)** → 7d · 7e 실데이터 확인 때 남은 "월간 복기 국내판"(**SRV-REQ-040 FR-48**). 같은 복기 엔진 · 같은 카드에 국내 데이터를 붙이고 **자산군마다 한 벌 저장**(`monthly_reviews.asset_type`, 기본 `crypto` — 기존 행 그대로, `DB-REQ-031` FR-11 개정). 계산은 거래 · 결과 · 계획 시각을 KST 벽시계로 옮겨 거래일만 걷는다(IPS 이탈 날 · 보유 대비 · 보유 거래일 · 휴장일 매도 직전 종가). "오를 확률" 계획은 시세 자산군으로 가른다 — 코인판이 국내 계획을 더는 채점하지 않는다. `GET /api/coach/review/monthly/kr-stock`(소유자 404) → BFF `BFF-REQ-040` FR-26 → `/coach/report` 코인 복기 아래 "국내 주식 월간 복기"(`FE-REQ-041` FR-30, 비소유자 섹션 없음). 실 DB 임시 사용자 시험 거래로 손계산 대조 후 삭제. 루트 3종 `F011-slice7f-kr-monthly-review`.

**F011 슬라이스 7e — 코인 + 국내 주식 보유 합산 변동성 (2026-10-26, 같은 브랜치 `feat/f011-slice7d-kr-behavior-mirror`)** → 슬라이스 7 마지막 **FR-46** + 7d 의 국내 결과 배치(아래 7d 후속). 리스크 예산 `gauges.portfolioVolatility` = 실현 √(wᵀΣw) ~ 상관 1 가정 Σwσ(연), 국내를 들고 있으면 KRX 거래일 축(코인은 그날 09:00 KST 종가로 as-of, 주말 변동은 다음 거래일) · √252.에 실측: 최근 250거래일 코인 몫 · 국내 몫 상관 0.24~0.28(BTC/삼성 50:50 실현 47% ~ 상한 58%). 화면 "보유 전체 흔들림(연)" — 막대 · 판정 없이 목표 변동성과 나란히. 루트 `requirements/specs/in-progress/F011-slice7e-kr-portfolio-volatility-slice.md` · 체크리스트 · 회고. **7d 후속**: 판정 배치를 코인 · 국내 따로(결과는 청산 거래의 자산군으로 거름 — DDL 없음, 국내 회차는 일봉을 KST 하루 축으로) → 국내 미러에 계획 지킴 · 태그 손익 · 연승 · 시간대 · 손실 비대칭 · 국내 청산 태그 목록, 입력 중 미리보기도 자산군별. 그전엔 코인 회차가 국내 연결 계획 라벨을 `null` 로 덮었다

**F011 슬라이스 7d — 국내 주식 행동 미러 (2026-10-26, `feat/f011-slice7d-kr-behavior-mirror`)** → 슬라이스 7 남은 FR 중 **FR-47**, 범위 질문에 "국내 미러 따로". 코인 미러는 그대로 두고 `GET /api/coach/mirror/kr-stock`(소유자 전용) · `/coach/report` 국내 섹션을 붙였다. 거래일 창 · 순서 회전율(250거래일 일 회전율) → 처분효과(PGR/PLR · 보유 거래일 · 매수 다음 거래일 매도율, KCMI 41% · 22% 참고) → 추격(매수 직전 40거래일 상승률, KCMI 25.8% 참고) → 복권형 비중(Kumar 총변동판, 국내 전 종목 6개월 단면 · 같은 단면의 복권형 비율과 나란히). 거래 시각은 KST 날짜로 일봉에 붙인다(00:00 KST 저장). 결과 배치(준수 · 태그 등)는 코인만 — `decision_outcomes` 에 자산군이 없다. 실 DB 가상 원장으로 추격 0.4541 = SQL 손계산 · 단면 2,570종목 · 복권형 14.6% · 첫 요청 3.0초 → 39ms. 상시 서버 소유자 200 · 비소유자 404. 루트 `requirements/specs/in-progress/F011-slice7d-kr-behavior-mirror-slice.md` · 체크리스트 · 회고

**F011 슬라이스 7c — 국내 주식 비용 표 (2026-10-26, `feat/f011-slice7c-kr-cost-table`)** → 슬라이스 7 남은 FR 중 **FR-44**. 국내 비용 0.23% 상수를 수수료 한쪽(env, 기본 0.0186%) + 매도일(KST) 거래세 구간 표(2021~22 0.23 · 2023 0.20 · 2024 0.18 · 2025 0.15 · 2026~ 0.20%)로 나눴다 — 채점 · 기저율 SQL · 사이즈(세금은 청산 금액에만) · 백테스트가 같은 표. 사전등록 `kr-judgment-backtest@2` 를 먼저 커밋하고 돌렸다 — @1 대비 판정 6 · 풀 39 / 51,305 바뀜, 피하기 초과 +3.29% 그대로. size-check `assumptions.sellTaxRate` 추가 · 국내 `feeRatePerSide` 값 의미 변경 · 화면 고지 "수수료 편도 · 매도 거래세 포함 · 호가 차이 비용은 빼고". 암묵 비용 0(근거 없음). 근거 `requirements/specs/in-progress/F011-slice7c-kr-cost-table-slice.md`

**F011 슬라이스 7b — 국내 판단 근거 (2026-10-26, `feat/f011-slice7b-kr-judgment-evidence` · 7a 위에 쌓음)**. 국내 판단은 라이브 52 · 채점 0 이라 근거가 없었다 → 사전등록 `kr-judgment-backtest@1` 뒤 같은 규칙을 서버 5년 일봉 · `kr-universe@1` · 30일 간격으로 되돌려 채점(51,305, `sample_origin='backtest'`). 피하기 61.0% vs 풀 기저율 57.7% → +3.3%p(95% +1.3 ~ +5.4, 플라시보 귀무 +1.7 · p 0.001) · 관망 58.7%. 국내만 라이브 < 20 동안 모의 라벨로 싣는다(합산 · 해설 · 성적표 없음). 국내 상세를 상세 카드로. 같이 고친 결함: 판단 · 추천 "기준 대비"가 후보 · 피하기에서 늘 0(기저율을 그 유형 표본에서 셈 → 행동 무관 풀). `SRV-REQ-040` FR-43 · `SRV-REQ-024` FR-174 · `BFF-REQ-040` FR-21 · `FE-REQ-041` FR-25. 루트 `F011-slice7b-kr-judgment-evidence-slice.md`

**F011 슬라이스 7 — 국내 주식 갭 손실 (2026-10-26, `feat/f011-slice7-kr-coach-params`)** → 슬라이스 7 다섯 FR 중 **FR-45**(선택). 국내 주식 매수 크기 계산에 손절 체결 가정 손실 옆으로 두 줄을 나란히: 손절가 바로 위에서 다음 날 하한가(−30%)로 열린 경우 · 그 종목 최근 5년 밤사이 갭 하위 1% 로 열린 경우(관측 최악 · 거래일 수 같이) + "손절가에서 안 팔릴 수 있다 · 연속 하한가에는 끝이 없다". 갭은 손절가 기준 · 원천 끊김 0.69~1.31 제외(예측 `kr_breaks` 와 같은 근거) · 분포는 DB 계산(5ms). 계약 추가만(size-check `gapScenarios`, 코인 `null`). `SRV-REQ-040` FR-45 · `BFF-REQ-040` FR-20 · `FE-REQ-041` FR-24 · 주인 `SRV-REQ-038` · `BFF-REQ-038` · `FE-REQ-039`. 루트 `F011-slice7-kr-gap-loss-slice.md`

**F011 슬라이스 5g — 국내 전망 국면별 커버리지 (2026-10-26, `feat/f011-slice5g-kr-regime-coverage`)** → FR-14. 이어서 FR-8(상폐 오프라인 평가)은 원천 조사(KRX OPEN API 최선 · 키 필요) 뒤 결정으로 **보류** — 게이트가 상대 비교라 영향이 작다. 국면 경계를 결과 전 공개 일정으로 고정(공매도 금지 2023-11-06 ~ 2025-03-30 · 2026 고변동 2026-01-01 ~ · 평시) · `kr_backtest` 리포트에 국면 × 기간 꼬리 표(기준 · 챔피언, 전체 표와 같은 비중첩 주). 챔피언 2026 폭 약 1.5배로 척도가 따라감 · 2026 아래 꼬리 무거운 쪽(4주 10.4 ± 8.1%, 신뢰구간 안 — 라이브 26주 항목). 모델 · 게이트 · 계약 무변경, 새 절 앞 리포트 main 과 바이트 동일. 루트 `F011-slice5g-kr-regime-coverage-slice.md`

**F011 슬라이스 5f — 국내 수정주가 재작성 · 원천 끊김 (2026-10-23, `feat/f011-slice5f-kr-adjusted-price-rewrite`)** → FR-10. 국내 일봉 ±30% 초과 점프 41건 · 34종목을 KIS 지금 값과 대조: 섞인 기준 10종목(서버가 마지막 날부터만 받아 KIS 가 다시 쓴 과거와 섞임) → 서버가 14일 겹쳐 받아 어긋나면 이력 교체 · 토요일 전 종목 앞쪽 대조(44종목 실복구 재작성 10 · 252호출). 원천 미수정 병합 21건 → 예측이 상승 > 1.31 배를 끊김으로(진짜 상한가는 반올림으로 1.3008 까지 — 1.30 에서 정정 · as_of 까지의 끊김만 · 걸친 라벨 제외 · 하락=정리매매는 유지). `kr_backtest` 판정 · 챔피언 그대로, 표본 −2 ~ −6행, 플라시보 4% · 5%. 코인 · 공용 작업 20개 dry-run main 과 같음. DDL · API 무변경. `SRV-REQ-040` FR-42 · `FC-REQ-020` FR-10. 루트 `F011-slice5f-kr-adjusted-price-rewrite-slice.md`.

**F011 슬라이스 5e — 국내 종목 상태 억제 (2026-10-23, `feat/f011-slice5e-kr-status-suppression`)** → FR-8(원천 · 약관 먼저) 대신 FR-9 선택. 정리매매 · 거래정지 · 관리종목 · 투자경고/위험 국내 종목은 게이트 두 열을 상태 사유로 끈다(예측 `kr_daily` 판정 · 서버 사유 4개 통과 · 화면 문구 4개). 원천 서버 마스터에 정리매매 칸 추가(마이그레이션 추가만, 실파일 3종목). 상태 이력이 없어 오늘 게이트에만 — 백테스트 · 채점 그대로. 실데이터 상태 216종목 · 203행/기간 · 켜진 카드 16 · 14 · 10 · 10 그대로(상태 종목은 거래대금 유니버스에서 이미 빠짐). 실서버 경유 렌더 확인. `FC-REQ-020` FR-9 · `SRV-REQ-040` FR-10 · `DB-REQ-033`. 루트 `F011-slice5e-kr-status-suppression-slice.md`.

### F010 판정 AI (2026-09-28)

근거 `requirements/reports/research/2026-09-27-ai-judgment-upgrade.md` §10. PM 기획서 `pm/requirements/specs/in-progress/FEATURE-010-judgment-ledger-rule-check.md`(슬라이스 4 에서 작성) — 슬라이스 0~3 은 기존 REQ 개정 + 영역 신규 REQ.

| REQ | 상태 | 비고 |
|---|---|---|
| `FC-REQ-008` 규칙 항목별 IC | **in-progress** (FR-1~9 완료 · 판정 반영 `mode-decision@2` 완료 · 라이브 IC 2026-11-23) | 사전등록 `rule-ic@1` · 일봉 2017~ · 공포탐욕 · 테이커 · 대형 체결 1년 · 규칙 재현 · 삼중 장벽 · 블록 부트스트랩. 단타 총점 반대 · 장기 총점 유지 · 고래 · 공포탐욕 가중 0 |
| `FC-REQ-010` 국면 · 변동성 | **done** (FR-1~9 완료 · `regime-gate@2` 는 원장 국면 재료 뒤) | 사전등록 `regime-gate@1` · 2상태 HMM(forward 필터) · 200일선 · 이벤트일 σ · σ 손절 도달 · 매일 국면 행 · BTC 베타. 게이트 · 이벤트 축소 채택 없음 |
| `FC-REQ-011` 메타 모델 · 보정 | **in-progress** (FR-1~8 · 10 완료 · **두 등록 모두 채택 안 함** — FR-9 발행 미생성 · 다음 등록은 라이브 새 표본으로만) | 사전등록 `meta-model@1` · `@2`(기저율 + 종목 간 순위) · CPCV · L2 로지스틱 vs 단조 LightGBM · Beta 보정 · ECE · BSS · BY-FDR · DSR. BSS CI 0 포함 → 확률 미발행 |
| `FC-REQ-012` 목표 비중 규칙 과거 성적 | **done** (FR-1~5 완료 · 채택 판정 아님 — 3종 고지 근거) | 사전등록 `target-weight@1` · 역변동성 × 목표 σ × 상한 주간 시뮬레이션 · 기준 3 · claims. core σ 15% 연 +11.5% · MDD −36%(BTC −86%) · 타이밍 몫 증명 못 함 · 알트 섞으면 CAGR ≈ 0 |
| `FC-REQ-013` 알트 위험 몫 · 라이브 원장 | **in-progress** (FR-1~6 완료 · **채택 없음** — 라이브 결과는 2026-10-12~) | 사전등록 `target-weight@2` · 두 묶음 규칙 · Bonferroni 판정(a 0.10 · 0.20 전부 ✗) · core 모델 포트폴리오 주간 불변 원장 · `v_target_weight_live` |
| `FC-REQ-014` 독립 데이터 1차 | **in-progress** (FR-1~6 완료 · `dvol-sigma@1` **채택 없음** · FR-7 `market-warning@1` 라이브 통계 2026-11-25) | Deribit DVOL 수집 · 보정 σ 후보 QLIKE 판정(예측 ✓ · 비중 Calmar ✗) · 업비트 거래 유의/주의 불변 스냅샷 |
| `FC-REQ-015` 독립 데이터 2차 | **in-progress** (FR-1~6 완료 · `onchain-regime@1` **채택 없음** · FR-7 `dominance@1` 라이브 통계 2027-05-17) | Coin Metrics BTC 온체인 5지표 수집 · MVRV 과열 상한 판정(4조건 전부 ✗) · CoinGecko 도미넌스 매일 스냅샷 |
| `FC-REQ-016` 뉴스 감성 원장 | **in-progress** (FR-1~6 완료 · FR-7 `news-sentiment@1` 라이브 통계 2027-02-08) | 매시 RSS 13피드 직접 수집 · 로컬 KR-FinBert-SC/FinBERT(종목명 가림 · 가중치 해시 고정) · 규칙 사건 태그 + 부정어 · `forecast.news_item` · `news_score` 불변 |
| `FC-REQ-017` 검색 관심 | **done** (FR-1~6 완료 · `search-interest@1` **근거 없음** — 증분 수집 끔) | 데이터랩 검색어트렌드 2016~ 백필 · 60일 겹침 이어 붙이기 · 비율 신호 · 사전등록 `search-interest@1`(BTC 양측 · 알트 반전 단측 · BY-FDR) |
| `FC-REQ-018` 운영 점검 | **done** 2026-10-29 (FR-1~7 완료 · 매일 12단계 · 알림 · 서버 표시는 범위 밖 — 전수 조사로 이동) | `ops_monitor` 매시 — 정기 작업 14(매시 1 · 매일 12 · 주간 1) · 주간 비중 원장 · 매일 판단 원장 판정 · `forecast.ops_check` · 막지 않는다(WARN). `rule_ic` 요일 → 마지막 성공 156시간 |
| `BFF-REQ-039` 판정 화면 계약 | **done** (FR-1~8 완료) | 베타 합 · 국면 · 손실 비대칭 · `basis` 뷰모델 · `/api/app/coach/scoreboard` 중계 · 거래소 투자유의 막힘 · `exchangeFlag` · 재료 정지 `stale_inputs` · 성적표 수익률 분포(FR-8, 2026-10-30) |
| `FE-REQ-040` 판정 화면 재배치 | **done** (FR-1~8 · 11~15 완료 · FR-9 [오늘의 판정]은 `FE-REQ-042` · FR-10 다음 화면 슬라이스) | `/investments` **요약 띠**(목표 비중 · 위험 · 성적표 → 리포트 앵커) · 성적표는 리포트로 · 위험 카드 삭제(리포트와 중복) · 종목 상세 판정 먼저 · σ 근거 · 국면 참고 · 손실 비대칭 · 재료 정지 막힘 문구 |
| `BFF-REQ-041` 목표 비중 안내 중계 | **done** (FR-1~7 완료) | `/api/app/coach/target-weights` · 3종 고지 게이트 · 투자금 칸 · 알트 `no_record` · 라이브 문턱 30 · `stale_inputs` |
| `FE-REQ-042` 이번 주 목표 비중 | **done** (FR-1~7 · 9~14 완료 · FR-8 홈 한 줄 범위 밖) | 본문 `/coach/report` 첫 패널 · 투자 화면 요약 한 칸(고지 한 줄) · 차 원 · 수량 · 무효화 3조건 · 알트 "목표 비중 없음" + 근거 · 현금 없음 · 라이브 n/30 · 재료 정지 막힘 |
| `FE-REQ-043` 좁은 화면 안내 | **done** | 768px 미만이면 모든 라우트 대신 "더 큰 화면으로" 한 장(스크린샷 · PC 링크 복사). 휴대폰 화면은 RN 앱 |
| `FE-REQ-044` 그래픽 · 모션 | **done** 2026-10-30 (A · B · C 구현 완료 · 앱 화면 실측 P-3 · 4 · 5 · 35 · 36 · 40 닫음 — P-40 결함 수정. 남은 것 실기기 `QA-001` · 기존 대비 3건 결정) | 상태 그래픽(완료 · 진행 · 빈 · 오류 · 막힘) · 장면 일러스트 6 · 마이크로 인터랙션을 전 페이지 배치표(P-1~40)대로. `framer-motion` `m` + 동적 `LazyMotion` · 모션 토큰 · 규칙 `motion.md` · 수익 축하 금지 |
| `SRV-REQ-024` FR-182~186 · `DB-REQ-031` FR-9 | **완료** | `GET /api/coach/target-weights` · σ = EWMA · 투자금 `investable_capital` · 기록 상수 |
| `SRV-REQ-024` FR-187~190 · `DB-REQ-029` FR-21 | **완료** | 알트 규칙 밖(`no_record`) · 쓸 수 있는 돈 안에서만(`no_room`) · 판정 기록 상수 · `v_target_weight_live` 읽기 · 라이브 원장 표 3 |
| `SRV-REQ-024` FR-194~196 · `SRV-REQ-025` FR-62~64 · `DB-REQ-017` FR-65 · `DB-REQ-029` FR-24 | **완료** | 재료 신선도 게이트 `stale_inputs`(판단 · 해설 · 목표 비중, 점수 무변경) · 해설 LLM 24시간 상한(사용자 30 · 전체 300 시도 · 150만 토큰 → 템플릿, fail-closed) · 시도 원장 `llm_call_logs` · Gemini 4xx 재시도 버그 · `forecast.ops_check` |

**F010 슬라이스 1 — 예측 원장 + 규칙 IC (2026-09-29, `feat/f010-slice1-prediction-ledger`)** — 화면 없음. 결과를 보기 전에 판정 규칙을 사전등록하고(`836018b`), 구현된 코치 규칙을 그대로 재현해 8년치 업비트 원화 시장에서 항목별 IC 를 쟀다: **단타 점수는 거꾸로 맞힌다**(−0.018 — 하루 급등 가점이 단기 반전과 반대), 장기 점수는 약하게 맞다(+0.015), 고래(바이낸스 덤프 1년 30종목) · 공포탐욕 · 장기 심리는 0 과 구별되지 않는다. 앞으로는 서버가 추적 종목 × 두 모드 판단을 매일 불변 원장(`judgment_ledger`)에 항목 기여 · 재료 발생 시각 · 국면과 함께 남기고, 대형 체결은 화면 호출 때만 저장되던 것을 5분 워커 수집으로 바꿨다(체결 시각 · 체결 id). 판정은 `mode-decision@2` 로 반영했다 — 단타 24h · 심리 반전, 고래 · 장기 심리 가중 0, 후보 문턱 70 유지(낮추면 후보 칸 초과 수익 0 — 지금 규칙의 가치는 "피하기"), 성적표는 v2 표본만. `FC-REQ-008` · `SRV-REQ-024` FR-177~179 · `DB-REQ-017` FR-62~64 · `DB-REQ-029` FR-19. 범위 · 검증은 `F010-slice1-prediction-ledger-slice.md` · `reports/checklists/F010-slice1-prediction-ledger.md`.

**F010 슬라이스 2 — 국면 · 변동성 (2026-09-29, `feat/f010-slice2-regime-vol`)** — 화면 없음. 리서치가 권한 200일선 · HMM 게이트 · 이벤트일 축소를 결과 전에 사전등록(`regime-gate@1`, `b9cc8d0`)하고 업비트 7년으로 쟀다: **게이트 채택 없음**(`both` 가 BTC 낙폭 −74% → −37% 였지만 상승 포착 0.47 < 0.5, 동일가중에선 HMM 이 해로움) · **이벤트일 축소 없음**(σ 비율 1.09, CI 1 포함). 국면은 라벨로만(리스크 예산 `market` · 원장 재료). 익절 계획은 삼중 장벽과 같은 정의로 **손절 −1σ · 1차 익절 +2σ · 추세 +3σ(20일)** — 고정 % 는 20일 안 94% 가 어느 한쪽에 닿는 잡음이었다(대신 손절 한 번 손실 −7.8% → −16%, 개선 주장 없음). 측정 둘: 리스크 예산 **BTC 베타 합** · 미러 **손실 비대칭**(최근 20건 최대 손실 ÷ 최대 이익). `FC-REQ-010` · `DB-REQ-029` FR-20 · `SRV-REQ-024` FR-180 · 181 · `SRV-REQ-025` FR-60 · `SRV-REQ-038` FR-15 · 16. 루트 `requirements/specs/done/F010-slice2-regime-vol-slice.md` · 체크리스트 · 회고. BFF · 프론트 무변경(표시는 슬라이스 3).

**F010 슬라이스 3 — 화면 재배치 (2026-09-29, `feat/f010-slice3-judgment-screen`)** — 서버 무변경. `/investments` 시세 보드 머리 아래 카드 2장: **[위험에 노출된 돈]**(이번 달 손실 예산 · 종목 집중도 · 회전율 · BTC 베타 합 + 시장 국면 참고 칸 — "판정 · 비중에 쓰지 않아요" 고정) · **[판정 성적표]**(신호 유형별 적중 · 기준 대비 · 평균 · 채점 수 · 기간, 표본 부족이면 감춘 이유, 최근 빗나간 판정 3). 종목 상세는 코치 판단이 첫 카드, 변동 범위 · 주요 사건 · 쏠림은 "자세히" 뒤로. 수익 플랜 · 보유 구간 · 익절 플랜에 σ 가격선 근거 한 줄, 미러에 손실 비대칭. 새 위젯 `judgment-overview`(레지스트리 추가). [오늘의 판정](목표 비중 대비 할 일)은 슬라이스 5. `BFF-REQ-039` · `FE-REQ-040`. 루트 `requirements/specs/done/F010-slice3-judgment-screen-slice.md` · 체크리스트 · 회고.

**F010 슬라이스 4 — 메타 모델 · 보정 (2026-09-29, `feat/f010-slice4-meta-calibration`)** — 화면 없음 · 서버 무변경. 규칙 점수 위에 피처 11개 메타 모델을 얹어 화면 익절 계획(+2σ / −1σ · 20일)의 "익절 먼저" 확률을 보정해 낼 수 있는지 결과 전에 사전등록(`meta-model@1`, `8846a4f`)하고 업비트 원화 8년 주 격자 42,654행으로 쟀다. CPCV(15분할 · 퍼지 20일 · 엠바고 7일) 로지스틱 AUC 0.652 — 규칙만(0.525)보다 확실히 낫고 LightGBM 과는 구별 안 됨. 하지만 walk-forward Beta 보정 확률이 그 시점 기저율을 못 이겼다(BSS −0.005 [−0.025, +0.019]) → **채택 안 함 · 확률 미발행.** 셔플 점검 실패(0.609)는 누수가 아니라 점검 정의 오류로 진단(종목 간 0.491 · 전체 셔플 0.495). 부차: DSR 0.12 · 종목별 BSS BY 통과 21/262 · rule-ic@1 탐색 BY 통과 37/94. → 원인 진단에서 나온 가설 하나로 `meta-model@2`(시점 몫 = 기저율, 모델은 날짜 안 순위만 · 셔플 점검 종목 간 AUC)를 결과 전 등록(`4163e18`): 종목 간 AUC 0.599 · 셔플 둘 다 깨끗이지만 BSS −0.018 [−0.042, +0.007] → **역시 채택 안 함.** 슬라이스 5 는 확률 없이(σ 타깃 · 리스크 예산) 간다(`FEATURE-010` OQ 1 닫힘). `FC-REQ-011`. 루트 `requirements/specs/in-progress/F010-slice4-meta-calibration-slice.md` · 체크리스트 · 회고.

**F010 슬라이스 5 — 확률 없는 목표 비중 안내 (2026-09-29, `feat/f010-slice5-target-weight`)** — 결정: 전체 = 투자금(현금 포함) 수동 입력 · 과거 성적 = 사전등록 기록 그대로 고지 · 대상 = 보유 + BTC · ETH. 규칙은 방향을 보지 않는다(역변동성 × min(1, 목표 σ ÷ 묶음 σ) × 한 종목 상한, 남는 몫 현금, 매주 월요일). 사전등록 `target-weight@1`(`766e08d`, 결과 전)에 **화면이 쓸 수 있는 문장 조건**까지 걸고 업비트 원화 2018~ 로 쟀다: BTC · ETH · 목표 σ 15% 연 +11.5% · 최대 낙폭 −36%(BTC 보유 +18.6% · −86%) · 상승 포착 0.33 — **덜 빠짐 ✓ · 타이밍 몫 ✗**(같은 평균 비중 고정과 구별 안 됨) · 알트 10개를 섞으면 전 목표 CAGR ≈ 0(화면에 쓰지 않음). 서버 `GET /api/coach/target-weights`(σ = 게이트 없는 EWMA — 실데이터에서 ETH 가 채점 게이트에 빠지던 것을 고침) · 무효화 3조건(다음 월요일 · σ ±25% · −1σ 손절선) · 손절 손실 ÷ 남은 월 예산. `/investments` 첫 카드 [이번 주 목표 비중] — 차는 원 · 수량 · 부족/초과/맞음 글자, 3종 고지 접지 않음, 확률 · 기대 R · 명령형 0. `FC-REQ-012` · `DB-REQ-031` FR-9 · `SRV-REQ-024` FR-182~186 · `BFF-REQ-041` · `FE-REQ-042`. 루트 `requirements/specs/done/F010-slice5-target-weight-slice.md` · 체크리스트 · 회고.

**F010 target-weight@2 — 알트 위험 몫 · 라이브 원장 · 투자 화면 요약 띠 (2026-09-29, `feat/f010-target-weight-v2`)** — 슬라이스 5 의 열린 질문(보유 알트에도 비중을 주는데 알트 섞인 기록은 나빴다)을 결과 전 사전등록(`target-weight@2`, `2e28f15`)으로 닫았다. 알트에 목표 σ 의 일부(위험 몫 0.10 · 0.20)만 따로 역변동성으로 주는 규칙을 BTC · ETH 만(a = 0)과 같은 부트스트랩으로 비교 — 5개 목표 전부 Calmar 가 나빠 **채택 없음**(0.15 에서 98.75% CI [−0.11, −0.00] · [−0.22, −0.01], 상장폐지 종목을 수집하지 않아 알트에 유리한 표본인데도). 서버는 보유 알트를 규칙에서 빼고 "기록이 비중을 뒷받침하지 않아 목표 비중이 없어요"(`no_record`)로만 알린다 — 목표 0 을 "초과"로 두면 매도 지시가 되기 때문. 부족분도 쓸 수 있는 돈(현금 + core 초과분) 안에서만 원으로 옮긴다(`no_room`). core 모델 포트폴리오(BTC · ETH × 목표 5)는 2026-10-05 부터 매주 불변 원장에 비중 · 결과를 쌓고, 30주가 되면 화면의 과거 성적 자리를 라이브로 바꾼다. 작업 중 `/investments` 카드 셋(목표 비중 876px · 시세 표 1890px 에서 시작)을 **요약 띠 한 줄**(108px, 목표 비중 칸엔 3종 고지 한 줄)로 바꾸고 본문은 `/coach/report` 앵커 섹션으로 옮겼다. `FC-REQ-013` · `DB-REQ-029` FR-21 · `SRV-REQ-024` FR-187~190 · `BFF-REQ-041` FR-4~6 · `FE-REQ-042` FR-9~13 · `FE-REQ-040` FR-11~13. 루트 `requirements/specs/in-progress/F010-target-weight-v2-slice.md` · 체크리스트 · 회고.

**F010 슬라이스 6 (1차) — DVOL · 거래소 유의/주의 (2026-09-30, `feat/f010-slice6-independent-data`)** — 리서치 §10 슬라이스 6 중 공개 API 2종만(업비트 공지 JSON 은 2026-09-23 결정대로 안 씀). DVOL 은 방향이 아니라 목표 비중 σ 예측으로 사전등록(`dvol-sigma@1`, `f368464`): blend 가 7일 실현 분산에서 EWMA 를 이겼지만(BTC −0.085 · ETH −0.074, 98.75% 상한 < 0) 그 σ 로 비중을 돌리면 Calmar 0.29 → 0.26 → **채택 없음**, σ 무변경. `market_event` 는 이력이 없어 매일 불변 스냅샷(`DB-REQ-029` FR-22) + `market-warning@1` 라이브 등록. 투자유의 종목은 판정 게이트 첫 검사 `exchange_warning` · 추천 후보 제외(`SRV-REQ-024` FR-191~193), 주의만이면 판정 아래 사실 한 줄(`BFF-REQ-039` FR-6 · `FE-REQ-040` FR-14). main 에서 깨져 있던 `lint-imports` 층 계약도 복구. 루트 3종 `F010-slice6-independent-data`.

**F010 슬라이스 6 (2차) — 온체인 · 도미넌스 (2026-10-06, `feat/f010-slice6b-onchain-dominance`)** — 결정으로 다음 묶음 중 온체인 · 도미넌스만. MVRV 는 리서치 분류(국면 · 상한)대로 방향 IC 가 아니라 목표 비중 과열 상한으로 사전등록(`onchain-regime@1`, `9b13d91`)하고 8년 업비트로 쟀다: **채택 없음** — 확장 창 90% 분위가 2011 · 2013 고점에 끌려 올라가 2021-10 · 2024-03 고점(2.93 · 2.78)에서 안 걸렸고, 걸린 2021 상반기는 상승 구간이라 수익만 깎였다(ΔMDD +0.5% [−3.5, +1.1] · ΔCalmar −0.02 · 16주). 거래소 입출금은 원천의 주소 라벨 소급 때문에 등록 단계에서 판정에서 뺐다. 도미넌스는 무료 이력이 없어(CoinGecko 이력 PRO · Coin Metrics 무료 시가총액에 SOL · BNB 없음) 매일 스냅샷 → `dominance@1` 라이브(2027-05-17). 서버 · BFF · 프론트 · DB 무변경(새 테이블 없이 `series_point`). `FC-REQ-015`. 범위 · 검증은 `F010-slice6b-onchain-dominance-slice.md` · `reports/checklists/F010-slice6b-onchain-dominance.md`.

**F010 슬라이스 6 (3차) — LLM 가드 · 뉴스 · 검색 (2026-10-06, `feat/f010-slice6c-text-guard-search`)** — 결정으로 남은 묶음 셋 전부. 서버 해설 가드(`SRV-REQ-025` FR-61): 기사 숫자는 뉴스 칸에서만 · 영어 확신/명령형/목표가 · 판단 극성 대조(`stance`) · 뉴스 표식 블록 격리 · 지시형 구절 삭제 · Gemini `responseSchema` + Zod. 실호출에서 관망 판단의 "반등 가능성을 시사"가 통과해 패턴을 넓혔다. 뉴스는 과거 원천이 없어(서버 테이블 6주 · RSS 30건) `news-sentiment@1` 라이브 등록(첫 확인 2027-02-08) 뒤 forecast 가 RSS 를 매시 직접 받아 로컬 FinBERT 감성 · 규칙 사건 태그를 쌓는다(`FC-REQ-016` · DB-REQ-029 FR-23). 데이터랩은 2016~ 이력으로 `search-interest@1` 을 백테스트했다 — 개발자센터가 신규 키를 안 내서 NAVER API HUB 로 받았고(276종목), BTC 급증 IC −0.031 · 알트 반전 −0.034(p 0.060)로 **둘 다 근거 없음** → 증분 수집 끔(`FC-REQ-017`). BFF · 프론트 무변경. 범위 · 검증은 `F010-slice6c-text-guard-search-slice.md` · `reports/checklists/F010-slice6c-text-guard-search.md`.

**F010 슬라이스 7 — 운영 (2026-10-07, `feat/f010-slice7-ops`)** — 결정으로 신선도 게이트 · LLM 비용 상한 · 운영 점검만(서버 변경 승인). Redis 캐시(초대제 10명에 효과 작고 인프라가 하나 는다) · 상폐 백필(상장폐지 종목 수집 안 함, `FEATURE-010` OQ 5) · 재학습 트리거(채택된 확률 모델 없음 → 운영 점검으로 대체)는 뺐다. 종목 판단 · 해설 · 목표 비중은 시세 30분 · 단타 1시간봉 지표 3시간 · 장기 일봉 지표 3일을 넘은 재료로 나가지 않는다 — 막힘 사유 `stale_inputs`, **점수 · 판단 원장은 그대로**(라이브 채점 규칙 보호, `SRV-REQ-024` FR-194~196 · `BFF-REQ-039` FR-7 · `BFF-REQ-041` FR-7 · `FE-REQ-040` FR-15 · `FE-REQ-042` FR-14). 시장 심리는 화면 API 호출 때만 계산돼 9/30 뒤로 멈춰 있어 게이트에서 뺐다. 해설은 24시간 rolling 상한(사용자 30 · 전체 300 시도 · 150만 토큰)에 닿거나 원장을 못 읽으면 템플릿(`SRV-REQ-025` FR-62~64 · `DB-REQ-017` FR-65) — 시도 원장을 넣다 Gemini 4xx 가 3번씩 재시도되던 버그를 고쳤다. `salt-forecast` `ops_monitor` 가 매시 정기 작업 · 주간 비중 원장 · 매일 판단 원장을 판정해 `forecast.ops_check` 에 남긴다(막지 않음, `FC-REQ-018` · `DB-REQ-029` FR-24) — 첫 실행이 `rule_ic` 한 주 건너뜀(월요일 조건 → 156시간으로 고침) · 주간 비중 late · 판단 원장 10-01~10-05 빈 날(복구 불가 — 2026-11-23 라이브 IC 표본 5일 부족)을 잡았다. 범위 · 검증은 `F010-slice7-ops-slice.md` · `reports/checklists/F010-slice7-ops.md`.

### F011 국내 주식 시세 · 분석 연동 (2026-09-27)

| REQ | 상태 | 비고 |
|---|---|---|
| `SRV-REQ-040-kis-connection-token-rate-limit` | **in-progress** (슬라이스 0 · 1 · 3 · 3b · 4 · 5e FR-10 · 5f FR-42 · 7 FR-45 갭 손실 · 7b FR-43 판단 근거 · 7c FR-44 비용 표 · 7d FR-47 행동 미러 · 7e FR-46 합산 변동성 · 7f FR-48 월간 복기 국내판 — FR-40~48 중 FR-8 보류 외 완료 · 6 FR-49 지수 · FR-50 투자자 순매수) | `KisClient`(허용 TR · 페이서 · 마스킹 · 토큰 캐시) · 마스터 · 휴장일 · 일봉 백필 · 폴링 · WS 41 슬롯 · 5분 집계 · `/api/market/kr/*` · degrade. 주문 TR 0건 테스트 |
| `DB-REQ-033-kr-stock-asset-master-schema` | **done** (6 FR-7 `kr_index_quotes` · FR-8 `kr_stock_investor_flows` 2026-10-26) | `AssetType` + `kr_stock` · `KrStockMaster` · `ExternalApiToken` · `MarketHoliday` · `MarketAsset` 확장 · `PriceHistory` 재사용 |
| `BFF-REQ-040-kr-stock-quote-search-api` | **done** 2026-10-08 (7d FR-24 국내 미러 · 7e FR-25 합산 변동성 · 7f FR-26 월간 복기 국내판 · 6 FR-27 지수 · FR-28 투자자 2026-10-26) | `/api/app/market/kr/*` 뷰모델 · SSE → WS `price_update`(`assetType`) · 소유자 판정 통과 · 판단 자산군 · 성적표 `kr_stock.` 접두(슬라이스 4) |
| `FE-REQ-041-kr-stock-quote-table-ui` | **done** 2026-10-08 (7f FR-30 국내 주식 월간 복기 · 6 FR-31 지수 띠 · FR-32 투자자 표 2026-10-26 · **FR-31 지수 띠는 2026-11-02 요약 띠로 대체 — `FE-REQ-050`**) | 제목 아래 자산군 탭 · 코인과 같은 표 · 필터 · 미리보기 · 관심 종목 · 장 상태 줄 · 상태 배지 · 상세 · 차트. 검색 상자 없음(코인 화면에 없다) · 거래 폼 `kr_stock`(3b) · 장기 판단 칸 · 성적표 자산군(4) · 변동 범위 카드(5d, 2026-10-23 FR-23) · 크기 계산 갭 두 줄(7, 2026-10-26 FR-24) · 비용 고지(7c, FR-27) · 국내 거래 미러(7d, FR-28) · 보유 합산 변동성 줄(7e, FR-29) · 판단 상세 카드 · 모의 성적 라벨(7b FR-25) |
| `DB-REQ-035` · `SRV-REQ-042` · `BFF-REQ-044` · `FE-REQ-050` 국내 탭 요약 띠 | **done** 2026-11-02 (원/달러 칸은 범위에서 뺌 — 실전 키 안 씀) | 코인과 같은 띠 — 지수 분 기록 `kr_index_ticks` · `GET /api/market/kr/summary` · 대표 코스피 + 코스닥 + 유니버스 8종목 · 오늘의 시장(일정 3) · 머리 띠 국내판. `FE-REQ-041` FR-31 지수 띠 · `FE-REQ-046` FR-5 일정 줄은 지움 |
| `FC-REQ-020-kr-forecast-pooled-skill-gate` | **in-progress** (슬라이스 5c — P0 FR-1~6 · P1 FR-7 · P2 · P3 FR-11~13 · 15 완료, 4기간 통과 · 챔피언 `kr-har-range@0.1.0` · P4 백테스트 14.9분 · 2.04GB · 5e FR-9 상태 억제 · 5f FR-10 재작성 · 끊김 · 5g FR-14 국면 표) | 국내 전망 정확도 — 풀링 실력 검정(날짜 블록 · Holm) · 종목 거부권 · 위치 0 · 시점 고정 유니버스 · 상폐 오프라인 평가 · 척도/형태 풀링 · 상시 플라시보(거짓 발견 ≤ 20%) |
| `FC-REQ-009-kr-stock-daily-calendar` | **done** 2026-10-08 (슬라이스 5) · 2026-10-09 FR-9 국내 σ · 실력 감사(카드 화면 보류) | `price_history(kr_stock)` → `forecast.price_bar`(`kis`) · 거래일 격자(주 첫 거래일 · 5h 거래일) · `available_at` 16:00 KST · `kr-` 모델 버전으로 보정 · 채점 풀 · 게이트 분리 · 엔진 `Schedule` 일반화. 화면은 5b |

현재 있는 것은 `salt-server/src/shared/config/env.ts` 의 `KIS_*` env 4개뿐(`2218d32`). 2026-09-27 실전 도메인 프로브로 토큰 · 현재가 · 승인키 · WS 구독을 확인했다. 영역 REQ 파일은 슬라이스 착수 때 쓴다 — 번호만 예약.

### 이동 규칙

각 REQ는 `to-do/` → `in-progress/` → `done/`으로 이동한다. done 조건:

1. 수용 기준 전부 체크
2. `requirements/reports/checklists/<REQ-ID>.md` 작성 (측정값 포함)
3. `requirements/reports/retrospects/<REQ-ID>.md` 작성
4. 해당 영역 검증 명령 통과

## 8. 변경 이력

| 날짜 | 변경 |
|---|---|
| 2026-12-03 | 코드 대조로 확인한 빈 곳 to-do 9건 — `BFF-REQ-149`(총액 null) · `BFF-REQ-148` · `FE-REQ-428`(뉴스 북마크) · `FE-REQ-431`(판단 피드백) · `FE-REQ-429`(가계부 지난달 적중) · `FE-REQ-430`(목표 비중 문구) · `SRV-REQ-247`(해설 스트림 호출 제한) · `FC-REQ-062`(유의 · 주의 라이브 통계) · `FC-REQ-061`(규칙 IC 라이브 원장) |
| 2026-12-03 | **보유 요약 총액 없음**(`fix/bff-149-portfolio-total-null`, `BFF-REQ-149` done) — 서버가 총액을 주지 않으면 BFF `totalKrw: null`, 홈 투자 카드 · 투자 화면 합계는 `-`(`0원` 아님). 같이: to-do 4건 번호가 기존 스펙과 겹쳐 옮김(`BFF-REQ-147` → 149 · `FE-REQ-427` → 431 · `SRV-REQ-246` → 247 · `FC-REQ-060` → 062). 루트 `requirements/specs/done/F000-portfolio-total-null-slice.md` |
| 2026-12-03 | 전 영역 스펙을 대상별로 나눠 다시 씀(`docs/spec-format-rewrite`). 형식은 `requirements/SPEC-TEMPLATE.md`. 나눈 스펙은 새 번호(`FE-REQ-080`~ · `BFF-REQ-059`~ · `SRV-REQ-073`~ · `DB-REQ-049`~ · `FC-REQ-032`~ · `FEATURE-020`~)와 `split_from`, 체크리스트 · 회고는 원래 번호. 원래 파일 이름도 바뀜 |
| 2026-12-03 | 나눈 스펙 두 개의 번호를 옮김 — 먼저 열린 국내 5분봉 작업(`fix/srv-req-073-minute-refetch`)이 `SRV-REQ-073` · `DB-REQ-049` 를 쓰고 있었다. 프로필 API `SRV-REQ-073` → `SRV-REQ-248`, 중복 방지와 인덱스 `DB-REQ-049` → `DB-REQ-135` |
| 2026-11-17 | F008 슬라이스 24 2단계 확인 3회차 — **장중 · 재기동 뒤 504 근본 원인**: 예측 `latest_open` · `earliest_open` · `symbols` 가 봉 표(10GB)를 통째로 훑음(6분마다 4.5GB · 최장 189초) → skip-scan + 실DB 가드. 서버 보관 지우기 매시 · 연결 풀 화면/배치 나눔 · 부팅 실행 락 · 진단 둘(`DB-REQ-017`). DART 014 재시도 → 영구 실패 `empty`(`SRV-REQ-058`). 규칙 `done-checklist` §1 세 줄 · 예측 `performance.md` · 서버 `performance-database.md` |
| 2026-11-17 | F008 슬라이스 24 2단계 확인 2회차 — 실토큰 HTTP(별도 서버 · BFF, 운영 설정 무변경) · 실로그인 화면 · main 실행 트리 dry-run(기존 반응 수 같음) · DART 다시 받기 실회차 → **결함 셋 고침**(`SRV-REQ-058` FR-9 — 보관 · 추출 순서 · 속도). 패널 504 는 재기동 직후만(기존). 임시 계정 지움 |
| 2026-11-17 | **F008 슬라이스 24 2단계 — 종목 실적 공시 · 예상 창**(`feat/f008-slice24-s2-earnings-window`) — `FC-REQ-021` FR-11~15(정정 FR-11 · 12 · 14 · 15) · `DB-REQ-034` FR-4 · 5 · 8(신규) · `SRV-REQ-041` FR-1 · 4(정정) · 8~10(신규) · `BFF-REQ-043` FR-2 · `FE-REQ-046` FR-3 · `FC-REQ-026` FR-7 done · **`SRV-REQ-058` FR-9 결함**(DART 원문 UTF-8 을 EUC-KR 로 — 다시 받기 · 사실 교체). 파일만 걸침 `FC-REQ-005` · `020` · `DB-REQ-029` · `040` · `043` · `SRV-REQ-025` · `037` · `048` · `054` · `055` · `057` · `BFF-REQ-037` · `FE-REQ-038`. `FEATURE-008` FR-70 완료. 규칙 `done-checklist.md` §1 한 줄 · `security-sources.md` · `db-contract.md` · `ddd-infrastructure.md` DART 행 |
| 2026-11-17 | **F017 v4 순서 6 — 화면 정리 · 앱 웹뷰**(`feat/f017-v4-s6-screen-cleanup`, 루트 `F017-v4-stage6-screen-slice.md`) — `FE-REQ-064` FR-12 done(상세 4블록 + 펼침 · 패널 판단 줄 · 빗나간 n건 · 기간 탭 URL · 미리보기 원인 · 틀리는 선 · 시나리오 한 칸 · 리포트 위험 한 줄 · 거울 한 패널 · 목표 비중 · 온도계 · 스마트 머니 · 점수 · 모드 스위치 삭제) · `RN-REQ-032` to-do → in-progress(FR-7 · 8 · 10 웹 몫 done · FR-9 대기). 파일만 걸침 `FE-REQ-010` · `012` · `026` · `027` · `028` · `029` · `036` · `037` · `039` · `040` · `041` · `043` · `049` · `050` · `063` · `065` · `070` · `BFF-REQ-026`. 계약 변경 0. 순서 0~6 구현 끝 |
| 2026-11-17 | **`OPS-005` done**(`docs/ops-005-done`) — PR #190 머지 뒤 첫 맞춤 `0a0d2369 → 28d5f3af` · 다시 적합 · 10:02 회차 새 커밋으로 141행 · live 끝 자동 동기화 실행 확인 |
| 2026-11-17 | **예측 실행 트리**(`fix/forecast-run-tree`, 신규 `OPS-005` · `FC-REQ-028`) — 첫 실전 수면 점검에서 단타 재생 0: launchd 예측 배치가 개발 트리(기능 브랜치)에서 돌아 가드가 막음. 실행 트리(머지된 main) · 매시 따라가기 · 예측 코드 바뀐 머지면 바로 다시 적합 · 가드 디스크 대조 + 실시간에도 · 서버 `forecast-runner` 끔. 지난밤 2,022행 복구 · 숫자 동치 재계산 |
| 2026-11-16 | **국내 큰 백필을 시세 창 밖으로**(`fix/kr-backfill-work-hours`, 주인 `SRV-REQ-040` FR-40 · FR-21, 루트 `F017-v4-stage3-intraday-slice.md`) — 맥이 평일 업무 시간에만 켜져 밤에만 돌던 전 종목 일봉 5년 · 5분봉 1년 백필이 멈춰 있었다. 불변식: 개장일 08:30~16:00 KST 엔 KIS 0 · 그 밖에서 깨거나 불리면 이어 받기(`krBackfillWindow`). 평일 16:15 · 16:20 + 밤 · 주말 + 부팅 · 깸, 다음 개장일 08:30 멈춤. 짝 `SRV-REQ-053`(조립 한 줄) |
| 2026-11-16 | **뉴스 잠든 날 메우기**(`fix/news-crawler-sleep-gap`, 루트 `F017-v4-stage4-experiment-slice.md`) — `SRV-REQ-057` FR-8 신규 · 구현: 서버 뉴스 워커가 마지막 성공 수집이 2시간 넘으면 한글 검색 피드 10개를 `after:` · `before:` 로 하루씩 다시 검색(앞뒤 하루 겹침 · 최대 14일 · 하루 100건 · 1건/s) · 같은 저장 경로 · 같은 `source`(소식 실험 `move-news` 출처 정의 무변경). 규칙은 예측 `gap_days`(`976a0009`)와 같음. 실측 11-15 하루 DB 에 없는 기사 266. 영어 매체 RSS 는 날짜 검색이 없어 못 메움 · 실 수면 깸 확인은 머지 · 재시작 뒤 |
| 2026-11-17 | **F017 v4 순서 5 검증 2회차**(같은 브랜치) — 과거 as_of dry-run · EXPLAIN · 패널 원인 main 나란히 150/150 · 채점 경로 실제 가격 끝까지 · **`SRV-REQ-057` FR-6 결함**(catchUp 이 재기동 뒤 첫 회차를 놓침 — 08:40 코인 원인 0) 고침 · done 체크리스트 §1 한 줄 |
| 2026-11-16 | **F017 v4 순서 5b-3 — 남은 것 전부**(같은 브랜치) — `FC-REQ-022` FR-10~12 done(O2 표본 350 · 해소 뒤 holdout 국내 0.987 / 0.875 · 코인 1.000 / 0.957 · 사람 검수 대기) · FR-16 수급 · `SRV-REQ-040` FR-40 결함(전 종목 일봉 백필이 투자자 동향을 굶김 — 0 → 1,500행) · `DB-REQ-043` FR-15(수급 export 뷰 둘 · fact numeric) · 짝 `DB-REQ-036` · `FC-REQ-016` |
| 2026-11-16 | **F017 v4 순서 5b-2 — 온톨로지 원천 확대**(같은 브랜치) — `FC-REQ-022` FR-5 정정(원천 셋 → 열넷) · FR-16 done · `DB-REQ-043` FR-15 확대(별칭 표 · export 뷰 둘 · 3홉 허브 규칙) · 짝 `DB-REQ-036`. 첫 판 결함 둘(코인 id `KRW-` · 3홉 폭발) 고침 |
| 2026-11-16 | **F017 v4 순서 5 — 원인 스냅샷 · 온톨로지 네 층 · 원인 설명 채점 구현**(`feat/f017-v4-s5-ontology-cause-scoring`, 루트 `F017-v4-stage5-ontology-slice.md`) — `FC-REQ-022` to-do → in-progress(FR-1~7 · 13 · 14 done · FR-4 뷰 → 함수 정정 · FR-15 `cause-explain@1` 전진) · `SRV-REQ-053` FR-18(신규 · done) · `DB-REQ-043` FR-8 done · FR-15(신규) · 짝 `DB-REQ-036` · `040` · `FC-REQ-005` · `016` · `SRV-REQ-048`. 딥리서치 후보 둘 추가 안 함(FR-17 · 18 기록만). 다음 순서 6(화면 정리) |
| 2026-11-16 | **F017 v4 순서 4 — 예측 실험 H1 · H3 전진 시험 구현**(`feat/f017-v4-s4-forward-test`, 루트 `F017-v4-stage4-experiment-slice.md`) — `FC-REQ-028` FR-9 in-progress · `DB-REQ-043` FR-14(신규 · 표 넷) · 매일 배치 `move_news` · `vol_range`. 코인 H1 두 칸 1차 통과(QLIKE HAR 0.49 · 0.40 vs 최선 기준 0.63 · 0.51 · 덮임 80.5 · 95.0%) → 전진 · 국내 H1 백필 대기 · H3 사건 226 기록. 판정 2027-01-12 ~ · 화면 변경 0. 다음 순서 5 |
| 2026-11-16 | **F017 v4 순서 3b — 사건 반응 창 · 선반영 삼분위 구현**(같은 브랜치) — `FC-REQ-028` FR-8 · `SRV-REQ-053` FR-11 비교 칸 · `DB-REQ-043` FR-13(신규) · `event-window@2`. 함께 `base-rate@1` 소형 묶음 부동소수 결함 고침(코인 재실행 · 국내는 전 종목 수집 뒤) |
| 2026-11-16 | **F017 v4 순서 3a — 장중 기저율 5분봉 구현**(`feat/f017-v4-s3-intraday-base-rate`, 루트 `F017-v4-stage3-intraday-slice.md`) — `FC-REQ-028` FR-7 구현(`base-rate@3` · `@2` 철회) · `SRV-REQ-053` FR-10 1h · 4h · `DB-REQ-043` FR-3 개정(`horizon_unit` · `v_kr_vi_export`) · `SRV-REQ-040` FR-21 창 1년 · 국내 5분봉 보관 400일 · `SRV-REQ-051` VI 400일 · 짝 `SRV-REQ-048` · `057` · `FC-REQ-005` · `016`. 숫자는 5분봉 백필 뒤 |
| 2026-11-16 | **새 맥 이전**(`chore/new-mac-setup`, 루트 `OPS-002-new-mac-setup-slice.md`) — 폴더별 node 22.12.0 · Python 3.12 고정 · plist node 를 `.node-version` 으로 · 네이티브 RabbitMQ(brew 55672) 우선 · Compose platform identity env 3개 누락(S3b 뒤 기동 실패) · Compose 호스트 포트 env. 발견: FRED 수집 시간대 결함(~~범위 밖 — 새 `FC-REQ`~~ 같은 날 아래 줄에서 고침) |
| 2026-11-16 | **백필 상시**(`fix/backfill-in-daily`, `OPS-002`) — launchd `forecast-backfill` 매시: 업비트 5분봉 2024-11~ 빈 곳 메우기(찬 종목 요청 0) · 전 종목 일봉이 다 찬 뒤 국내 백테스트 한 번. 세션 셸 1회 백필이 세션과 함께 죽던 것. FRED `realtime_end` 미국 중부 날짜 · `check-done.mjs` 가 `OPS-` 를 센다 |
| 2026-11-16 | **잠드는 맥**(`fix/resume-after-sleep`, 루트 `OPS-002-new-mac-setup-slice.md` 후속). 업비트 증분을 종목별 마지막 봉부터(`OPS-002`) · 뉴스 빈 날 Google 뉴스 날짜 검색(`FC-REQ-016`). 남는 한계: 영어 RSS · 스냅샷 · 라이브 예측은 켜진 시간대만 · 서버 국내 밤 작업 |
| 2026-11-16 | **라이브 판정 동결 재생**(`feat/live-verdict-sleep-proof`) — `short-direction@4`(FC-REQ-028 FR-1 · FR-4) · `vol-range@3`(FR-9): 놓친 기준 시각을 그 시각 전 적합 · 봉 · 같은 코드로 전부 다시 쓴다 · 판정 표본 판정일 전까지 · 서버 `SHORT_DIRECTION_KEY` @4(`SRV-REQ-053`). 서버 국내 큰 백필 시세 창 밖 실행은 별도 브랜치 `fix/kr-backfill-work-hours`(`SRV-REQ-040`). `move-news@3`(늦은 사건은 깨어난 지 2시간 뒤 — 서버 크롤러 날짜 검색 메우기 `fix/news-crawler-sleep-gap` 뒤) |
| 2026-11-16 | **재생 코드 가드 정정**(`fix/replay-same-code`) — 커밋 번호 → 예측 코드 변경(작업이 불러온 모듈 + 잠금 파일). `short-direction@5`(서버 상수 같이) · `vol-range@3` 등록 전 정정 |
| 2026-11-13 | **F017 v4 Q6 닫음** — 신규 `SRV-REQ-058`(AI 가 읽는 기사 본문: 포털 검색 API 0 · 공시 원문 · 언론사 직접 RSS · 덮임률 ≥ 90% · `via` 표식) · 업비트 공식 API 약관 확인 · `ADR-009` 보탬 |
| 2026-11-13 | **F017 v4 한 장 패널 — 스펙 전부**(`feat/f017-s7-explain-plain-stream`) — 딥리서치 여섯(A~F, 코인 포함) · 결정 D19~D26 · `ADR-009` · `ADR-010` v4 · `FEATURE-017` FR-10~15(Q3 · Q4 · Q5 닫음, Q6 열림) · `SRV-053` FR-9~17 · `DB-043` FR-8~12 · `BFF-052` FR-6~8 · `FE-064` FR-8~13 · `FE-063` FR-9 · `RN-032` FR-7~10 · `FC-028` FR-7~12(코인 가설 H7~H9) · `FC-022` FR-13~16 · `FC-026` FR-11~13 · **신규 `OPS-004`**(칸 채움 점검) · 사전등록 `vol-range@1` · `move-news@1`. v3 단계 7 슬라이스는 v4 순서 1 로 흡수 |
| 2026-11-12 | **F017 v2 단계 6 — 소식 측정 태그**(`feat/f017-s6-measure-tags`) — 사전등록 `news-reaction@1`(반응 계산 전) · 국내 시황 · 공시 제목 1년 백필(보관 30 → 400일) · 예측 배치(사건 종류 사전 · 초과 반응 1 · 5일 · Holm · 선반영) · 서버 새 제목 즉시 분류(파이썬과 공용 사례 표) · 국내 소식 · 코인 뉴스 · 왜 움직였나 칩 · 모달 칸. 첫 실행 전부 표본 미달 — 백필 뒤 첫 숫자 칩. 루트 슬라이스 `F017-v2-stage6-tags-slice.md` |
| 2026-09-09 | 초안. 기능 7 × 영역 5 × 종류 4 = 140개 지도. 아키텍처 전환 9개 + 규칙 24개 |
| 2026-09-10 | **145개 전부 작성 완료.** F007에 FE 사분면이 없어 실제 총계는 140 → 145(아키텍처 9 + 매트릭스 136)로 정정 |
| 2026-09-11 | `FE-REQ-008`(App Router + 스트리밍 SSR) 구현. 측정 게이트 통과 — §7 상태표 갱신 |
| 2026-09-11 | `FE-REQ-009`(FSD 전환) 구현. **P0 프론트 아키텍처 전환 완료** — §7 상태표 갱신 |
| 2026-09-11 | `FE-REQ-007`·`FE-REQ-008`을 `done/`으로. `FE-REQ-009`가 두 REQ 의 미충족 2건(레이어 검사 수단 · FSD `pages` 레이어)을 닫았다 |
| 2026-09-11 | `SRV-REQ-006` 1단계(`shared` Kernel + 강제 수단). 서버 빌드가 이전부터 **에러 17건으로 깨져 있던 것을 발견하고 별도 커밋으로 0건으로 고쳤다**(워커 2종이 런타임에도 실패 중이었다) |
| 2026-09-11 | `SRV-REQ-006` 2단계 안전망(`coach` 정책 추출 + 특성화 테스트). REQ 본문 4항목 정정 — FR-12 · FR-31 · FR-32 · NFR |
| 2026-09-11 | `SRV-REQ-006` 3단계 — `news`·`market`·`portfolio` 이관(FR-32a). 조립 지점을 `src/composition.ts` 로 정하고 `server-architecture.md` §5 에 규칙화. `ErrorKind` 에 `Forbidden`(403) 추가 — FR-22 의 네 값으로는 이관이 **응답 코드를 바꾸거나 레이어 규칙을 깨는 것** 중 하나를 해야 했다 |
| 2026-09-18 | `SRV-REQ-006` 4단계 — `coach` 통합(FR-32). 원문 29파일 3,538줄을 지우고 컨텍스트 하나로 합쳤다. 공개 API 를 9개 늘려 **남의 테이블 직접 조회를 0으로** 만들었고, 특성화 테스트 52건 중 **18건(점수 엔진)이 첫 실행에 통과**했다. **LLM 해설의 수익률 예측은 계약이라 그대로 옮기고 §11-2 에 크게 적었다** — 이관이 제품 규칙 위반을 고치는 자리는 아니지만, 그 위반이 이제 `coach` 안에 있다 |
| 2026-09-18 | `SRV-REQ-006` 미충족 8건 처리 — **LLM 해설에서 수익률 예측을 없앴다**(공통 수용 기준 4). 외부 클라이언트 넷에 **타임아웃이 아예 없던 것**을 찾아 `shared/infrastructure/retry` 와 함께 넣었고 기동 시 캔들 수집 실패가 **다수 → 0건**이 됐다. 한글 뉴스 언어 필터는 **살리는 쪽**으로 정했다(3단계 특성화 테스트가 그 변경을 한 번 걸렀다). `AppError` 하위 클래스의 `instanceof` 가 전부 거짓이던 것도 함께 고쳤다 |
| 2026-09-18 | **초대 코드 · 온보딩 3스텝 수직 슬라이스.** `auth`(DDD)와 `onboarding`(조합) 컨텍스트 신설, BFF 온보딩 3계약, 프론트 온보딩 화면. `register`·`password`·`account` 세 경로가 404 다. `ErrorKind` 에 `Unauthenticated`(401)를 더했고, **이 레포의 첫 `$transaction`** 이 나왔다 — 규칙상 트랜잭션을 열 자리가 없어 원자성을 Port 계약(`redeem`)으로 올렸다 |
| 2026-09-21 | **실시간 시세 신뢰성 수직 슬라이스.** `FE-REQ-011`·`FE-REQ-012`·`BFF-REQ-010` 을 `in-progress` 로. 서버 거래소 호출에 출발 간격 제한(`shared/infrastructure/pacer`), BFF WS 결함 넷, 프론트 연결 상태·끊김 표시·구독 해제. 계약 변경 없음(`connected` 메시지 `userId` 제거, 소비처 0건) |
| 2026-09-22 | **F000 BFF 부채 정리 슬라이스 — `BFF-REQ-036` 신설 · 구현.** 4xx 보존 일원화(컨트롤러 8곳) · Upbit 지연 연결 · 동면 410(`BFF-REQ-007` A절 FR-1~5 · `BFF-REQ-008` FR-11) · BFF 규칙 4곳. 매트릭스 밖 추가 REQ 1 |
| 2026-09-22 | **F006 슬라이스 1 (서버 · BFF · FE) — `SRV-REQ-036` · `BFF-REQ-035` · `FE-REQ-037` 신설 · 구현.** 시장 요약 띠. 새 경로 2(서버 · BFF) · WS 필드 1 추가(하위 호환). `FEATURE-006` FR-64~67. 매트릭스 밖 추가 REQ 3 |
| 2026-09-22 | **F004 슬라이스 9 (FE) — `FE-REQ-036` 신설 · 구현.** 관찰 구간 띠 · 이름표(상세 · 패널), 패널 차트 범위 = 캔들만, 상세 차트 버튼 캡슐. `FE-REQ-034` FR-23 · `FE-REQ-026` FR-132 개정 |
| 2026-09-22 | **F004 슬라이스 10 (서버 · FE) — `SRV-REQ-025` FR-11 · 12 · 14 · 20 · 32 · 50~52 구현.** explain 인증 · 게이트 먼저 · abort · 뉴스 요약 상한, preflight `stopLossRate` · `maxLossOfTotalRate`. 해설 응답 합 타입(BREAKING — 프론트 짝) · 서버 규칙 2곳 |
| 2026-09-22 | **F004 슬라이스 8 (FE) — `FE-REQ-035` 신설 · 구현.** axios 제거 · lint 금지 · 의존성 제거, 봉 병합 `@repo/core/market` 이관 + vitest, 프론트 규칙 6곳(`FE-REQ-034` 회고 후보 2 · 낡은 문구 4) |
| 2026-09-22 | **`FE-REQ-034` 신설 · 구현(FE).** 상세 차트를 자체 캔버스 차트로(프리뷰는 SVG 그대로). 기존 버그 둘 수정 — 프리뷰가 실시간 틱마다 봉을 붙이던 것(WS ms vs REST KST 문자열 `===`), 서버 일봉 시각 키 `date` 로 슬라이스 6 1일 탭 시각 NaN. `lightweight-charts` 의존성 3곳 제거. 매트릭스 밖 추가 REQ(F004 FE 사분면 5번째) |
| 2026-09-22 | **F004 슬라이스 6 (FE).** 상세 분석 페이지 `/investments/[symbol]` · 해설 카드 · 패널 ⑦. `@repo/ui` `PreviewChart` 에 `priceLines` · `@repo/core/http` 에 429. 계약 변경 없음(기존 `detail` · `explain` 소비). 주문 전 체크 · 차트 1주 · 해설 abort 는 서버 선행 |
| 2026-09-22 | **F004 슬라이스 5 (BFF).** 서버 4xx(429 포함)를 500 대신 원 status · `code` · `Retry-After` 로 전달 — `/api/app/**` 전체의 에러 계약 변경(프론트 전역 401 처리 없음 확인). `POST /api/app/ai-coach/explain` 인증 필수(PM 프로토타입 무인증 호출은 401). 리포트 · 성적표 · 재생성 상태는 서버 엔드포인트가 없어 보류 |
| 2026-09-22 | **F004 슬라이스 1~4 상태 반영.** 서버 판단 스냅샷 · `zone` · 게이지 적중률, BFF `SymbolCoachViewModel`, 프론트 우측 AI 코치 패널. 10개 REQ `in-progress`(1~3 슬라이스는 이 표에 늦게 올렸다). `@repo/core/coach` · `@repo/ui/segmentedControl` 신설 |
| 2026-09-21 | **시세 표 필터 · 기간 변동률 · 레이아웃 수직 슬라이스.** 계약 변경(추가): overview 항목 `periodChange` · 모르는 기간 422 — BFF 가 4xx 를 그대로 전달한다. `FE-REQ-010` 반응형 판정을 정정(1280·1024 누락). 우측 AI 코치 패널이 REQ 에 없다는 것을 확인 |
| 2026-09-23 | **F004 슬라이스 12 (서버) 코치 상세.** `GET /api/coach/detail`(`SRV-REQ-025` FR-1~9 · 16~18) — 상태표 · 슬라이스 단락 갱신. 저장 추천 블록은 실패사례 출처(F003 `IndicatorTrackRecord`)가 생길 때까지 막힌다. 근거 `requirements/reports/checklists/F004-server-coach-detail.md` |
| 2026-09-23 | **F004 슬라이스 13 (서버) 쿨다운 · 프로필.** `generate` 202 · 429 · `generation-status` · 프로필 영속화 · 기본 모드 — 상태표 · 슬라이스 단락 갱신. 근거 `requirements/reports/checklists/F004-server-coach-cooldown.md` |
| 2026-09-23 | **F004 슬라이스 14 (BFF) 코치 리포트.** `/api/app/coach/report` · `generation-status` · 429 본문 전달 — 슬라이스 단락 갱신. 서버 12 · 13 의 인증 HTTP 미검증 닫힘. 근거 `requirements/reports/checklists/F004-bff-coach-report.md` |
| 2026-09-23 | **F004 슬라이스 15 (FE) 코치 리포트.** `/coach/report` · 추천 게이트 카드 · 재생성 폴링 — 상태표(`FE-REQ-026` · `028`, **`FE-REQ-027` 행 추가 · in-progress**) · 슬라이스 단락 갱신. zone `/coach` 추가. 근거 `requirements/reports/checklists/F004-fe-coach-report.md` |
| 2026-09-23 | **F004 슬라이스 15 후속.** 참고 화면 실측 디자인 · 진입 투자 화면 · 행 링크 · MSW 목 제거(`FE-REQ-012`) · 공개 SEO · 번들 규칙 — 상태표(`FE-REQ-010` · `012` · `026` · `BFF-REQ-008`) · 슬라이스 단락 갱신. 근거 `requirements/reports/checklists/F004-fe-coach-report.md` §후속 |
| 2026-09-23 | **F008 신설 — AI 전망 · 인텔리전스.** 사용자 요구(전망 · 주간 시나리오 · 외신 · 고래 · 자사주 · 내부자 · 파이프라인 → 온톨로지 → 에이전트 · 스트리밍). `ADR-003`(확률 · 구간 · 소유자 전용 — §6 기준 4 개정) · `ADR-004`(다섯 번째 영역 `salt-forecast` Python) · 리서치 `requirements/reports/research/2026-09-23-ai-forecast.md`. 슬라이스 16~21 계획(`FEATURE-008` §슬라이스 순서) |
| 2026-09-23 | **F008 슬라이스 16 · 16b · 20.** `salt-forecast` 첫 구현 — 스키마 · 수집(업비트 · 바이낸스 · FRED · DefiLlama) · 기준 모델 · 보정 · 워크포워드 · 게이트(변동 범위 / 전망 분리 · 부트스트랩 하한) · LightGBM 도전자(기준 미달). 서버 부팅 트리거. 상태표 F008 절 추가 |
| 2026-09-23 | **F008 도전자 실험 v0.2~v0.6.** 변동성 배율 모델이 단순 기준을 처음 이김(+0.8~1.1%) · 챔피언과 동률 · 날짜 역할 피처 제거 · 실험 중단(같은 구간 과적합 방지) |
| 2026-09-24 | **F008 슬라이스 17a-1 (서버).** 가격 변동 범위 API — 소유자 전용 · 원화 환산 · 전망 3종. 서버 매시 배치 트리거 동작 확인(`ops/daily.log` 2회) |
| 2026-09-24 | **F008 슬라이스 17a-2 · 18 · 19.** 해설 검증기 · 템플릿(서버) · 전망 중계(BFF) · 변동 범위 카드(FE). 앱에서 처음 보인다 — 소유자에게만 |
| 2026-09-24 | **F009 신설 — 1인 펀드매니저 코치.** 리서치 `reports/research/2026-09-24-fund-manager-coach.md`(행동 · 사이징 · 사전 기록 증거, 크립토 신호 우선순위, LLM 실효성, 한국 규제 선) + Codex Astra 조사 3건(코드 진단 C01~C12 · 외부 조사 · 워크벤치 W01~W06). W02 · W03 · W05 · W06 을 F009 로 흡수, W01 · W04 는 F008. 결정: 계좌 연동 없음 · 수동 입력, 통제 · 차단 없음(2026-09-08 유지), 수익 보장 문구 금지(법). REQ 5개 to-do(`DB-031` · `SRV-038` · `FC-006` · `BFF-038` · `FE-039`) |
| 2026-09-24 | **F009 슬라이스 0 — C04.** 성적표 `maxDrawdown` → `worstObservedReturn` 서버 · BFF · FE 동시(BREAKING, 소비처 전부 이 레포). 상태표 변경 없음 — 기존 REQ 개정 |
| 2026-09-24 | **F009 슬라이스 0 — C05.** 모드 기간 = 채점 기간(24시간 · 30일). `validity.code` 값 변경 · 서버 `COACH_HORIZON` 한 표. 상태표 변경 없음 |
| 2026-09-24 | **F009 슬라이스 0 — C06.** 판단 표본 출처 열 · 실측 성적은 live 만(마이그레이션 `20260924130000`, 롤백 = 열 삭제). 상태표 변경 없음 |
| 2026-09-24 | **F009 슬라이스 0 — C02.** 해설 캐시 키를 입력 전체 해시로 · 캐시 상한. 계약 변경 없음 · 상태표 변경 없음 |
| 2026-09-24 | **F009 슬라이스 0 — C03.** 해설 숫자 검증 값 · 단위 · 방향 · 인과. 계약 변경 없음 · 상태표 변경 없음 |
| 2026-09-24 | **F009 슬라이스 0 — C01 · 슬라이스 0 완료.** 해설 사실을 서버가 조립(요청 `{ symbol, mode }`). `FEATURE-008` FR-40 완료. 상태표 변경 없음 |
| 2026-09-24 | **F009 슬라이스 1 — 계획 · 사이즈 · 리스크 예산 서버.** `DB-REQ-031` · `SRV-REQ-038` to-do → in-progress. 새 API 5경로(`/api/coach/size-check` · `risk-budget` GET/PUT · `plans` GET/POST · `plans/:id` PATCH) + 프로필 `hidePurchasePrice`. 마이그레이션 `20260924150000`(추가만, 롤백 = 두 테이블 · 6컬럼 삭제) |
| 2026-09-24 | **F009 슬라이스 2 — 실현 변동성.** `FC-REQ-006` to-do → in-progress. `forecast.realized_vol` · `v_realized_vol`(마이그레이션 `20260924170000`, 추가만, 롤백 = 뷰 · 테이블 삭제). 서버 메서드 하나 — 응답 계약 변경 없음 |
| 2026-09-24 | **F009 슬라이스 3 — 거래 기록 폼 · 게이지.** `BFF-REQ-038` · `FE-REQ-039` to-do → in-progress. BFF 새 경로 7(`/api/app/coach/size-check` · `risk-budget` GET/PUT · `plans` GET/POST · `plans/:id` PATCH · `trades` POST) + 프로필 `hidePurchasePrice` 통과. 서버 변경 없음. FSD `set-risk-budget` 슬라이스 추가 |
| 2026-09-27 | **F009 슬라이스 4 — 준수 판정 · 결정 결과 · 미러 서버.** `SRV-REQ-038` FR-9. 새 API 3경로(`GET /api/coach/mirror` · `GET /outcomes` · `PUT /outcomes/:id/tags`) + `PATCH /plans/:id` `userAdherenceLabel` · `market` 공개 API `highestCloseBetween`. 마이그레이션 없음. 상태표 변경은 `SRV-REQ-038` 괄호만 |
| 2026-09-27 | **F009 슬라이스 5 — 내 거래 미러 화면.** `SRV-REQ-038` FR-12 · 13 · `BFF-REQ-038` FR-7~9 · `FE-REQ-039` FR-14~20. BFF 새 경로 3(`GET /api/app/coach/mirror` · `GET /outcomes` · `PUT /outcomes/:id/tags`) · size-check 요청 `hasPlan` · 응답 `behavior`(서버 · BFF 짝). 행동 인사이트(`behavior_analysis`) 쓰기 · 워커 단계 삭제. FSD `confirm-outcome-tags` 추가 · `BehaviorFactList` 삭제. 마이그레이션 없음 |
| 2026-09-27 | **F009 슬라이스 6 — 월간 복기 · Brier · 진입 전 체크 · IPS · 시나리오.** `DB-REQ-031` FR-11 · 12 · `SRV-REQ-038` FR-10 · `BFF-REQ-038` FR-10~12 · `FE-REQ-039` FR-21~24. 새 API 1경로(`GET /api/coach/review/monthly` · BFF `/api/app/coach/review/monthly`) · risk-budget 응답 `scenarios` · `settings.maxSingleAssetWeight` · PUT `maxSingleAssetWeight` · mirror `brier` · size-check `behavior.checklist` · plans `checklist` · 거래 기록 계획 `invalidation` · `checklist`. 마이그레이션 `20260927120000` · `20260927120100`(추가만, 롤백 = 테이블 · 컬럼 삭제). 워커 단계 1(매일 06:40). `fsd-features.md` `set-risk-budget` 설명 갱신. F009 슬라이스 0~6 완료 |
| 2026-09-27 | **F009 슬라이스 7 — 연승 · 연패 · 진입 시간대 · 요일.** `SRV-REQ-038` FR-14a · 14b · `BFF-REQ-038` FR-13 · `FE-REQ-039` FR-25 · 26. 새 경로 없음 — `GET /api/coach/mirror` · BFF `/api/app/coach/mirror` 응답에 `streak` · `timing` 추가(서버 · BFF 짝, BFF 는 없으면 `null`). 마이그레이션 없음. 같은 브랜치 `FE-REQ-038` FR-7 · `FE-REQ-026` FR-135 — 막힌 모드 해설 자리 · 카드 순서. F009 슬라이스 0~7 완료 |
| 2026-09-27 | **F008 슬라이스 23 — 쏠림 신호.** `FC-REQ-007`(신규) · `DB-REQ-029` FR-16 · 17 · `SRV-REQ-037` FR-11 · `BFF-REQ-037` FR-9 · `FE-REQ-038` FR-14. 새 경로 `GET /api/coach/positioning` · BFF `/api/app/coach/positioning`(서버 · BFF 짝). 마이그레이션 `20260927130000_forecast_market_signal`(추가만). 새 외부 소스 ECB 기준 환율(키 없음) |
| 2026-09-27 | **F011 신설 — 국내 주식 시세 · 분석 연동(한국투자증권 Open API).** 사용자 앱 키 발급 · 실전 프로브 성공. 거래 연동 아님(§6-2 조회 TR 만) · 유니버스 보유 ∪ 관심 ∪ 시총 N · 일봉 백필 + 5분봉 누적 · 자산군 분리 채점 · `COACH_EXCLUDED` 조건부 해제(장기 먼저) · 전망은 별도 FC 슬라이스 · 키 서버 전용. F008 "국내 주식 TBA" 를 잇는다. REQ 5개 to-do(`SRV-040` · `DB-033` · `BFF-040` · `FE-041` · `FC-009`), 기능 표 9개 |
| 2026-09-28 | **F010 슬라이스 0 — 성적표 신뢰성**(판정 AI 리서치 `requirements/reports/research/2026-09-27-ai-judgment-upgrade.md` §10 의 0번). 기존 REQ 개정: `SRV-REQ-024` FR-173~176 · `SRV-REQ-025` FR-59 · `DB-REQ-017` FR-61 · `DB-REQ-029` FR-18 · `FC-REQ-001` FR-11 · `BFF-REQ-024` FR-40 · `FE-REQ-026` FR-165. **지표가 한 번도 계산되지 않던 버그**(캔들 `5m`·`1d` vs 조회 `m5`·`h1`) 수정 · 판단 지표 모드별 봉 · 채점에 왕복 0.1% · 기저율 대비 초과 적중률 · 저장 추천 불변 원장(30일 채점, 표본 20 게이트) · 라이브 게이트 주 격자 · 카드 뷰 kind 필터. 마이그레이션 `20260928100000`(뷰) · `20260928100100`(재판정) · `20260928101000`(추가만). 계약: `signal-performance` 응답 모양 변경(화면 소비처 없음) · 추천 사유 `insufficient_sample` 추가(서버 · BFF · core 동시). `FEATURE-010`(판정 엔진 v2)은 슬라이스 4 에서 작성. 상태표 변경 없음 |
| 2026-09-29 | **F010 슬라이스 1 — 예측 원장 + 규칙 IC.** `FC-REQ-008`(신규) · `SRV-REQ-024` FR-177 · 178 · `DB-REQ-017` FR-62 · 63 · `DB-REQ-029` FR-19. 사전등록 `rule-ic@1` 결과 전 커밋 · 긴 이력(일봉 2017~ · 공포탐욕 2018~ · 테이커 · 대형 체결 1년) · 규칙 IC 1차 10개(단타 총점 반대 · 장기 총점 유지 · 고래 · 공포탐욕 가중 0) · 매일 불변 원장 · 대형 체결 워커 수집. 마이그레이션 `20260929100000` · `20260929100100`(추가만). 새 외부 소스 공포탐욕 이력(alternative.me) · 바이낸스 공개 덤프(키 없음). 계약 무변화(BFF · 프론트). 상태표에 F010 절 신설 |
| 2026-09-29 | **F010 슬라이스 1 — 판정 반영 `mode-decision@2`.** `SRV-REQ-024` FR-179 · `DB-REQ-017` FR-64 · `FC-REQ-008` FR-9. 마이그레이션 `20260929100200`(열 추가 · 인덱스 교체, 행 손실 0). 화면 판단 내용이 바뀐다(응답 모양 무변화) — 판단 블록은 v2 표본 20 까지 막힌다 |
| 2026-09-29 | **F010 슬라이스 2 — 국면 · 변동성.** `FC-REQ-010`(신규) · `DB-REQ-029` FR-20 · `SRV-REQ-024` FR-180 · 181 · `SRV-REQ-025` FR-60 · `SRV-REQ-038` FR-15 · 16. 사전등록 `regime-gate@1` 결과 전 커밋 → 게이트 · 이벤트 축소 채택 없음. σ 익절 계획(화면 익절 가격 값이 바뀐다 · 모양은 `basis` 추가) · BTC 베타 합 · 국면 라벨 · 손실 비대칭 · 원장 국면 재료. 마이그레이션 `20260929110000`(추가만) |
| 2026-09-29 | **F010 슬라이스 3 — 화면 재배치.** `BFF-REQ-039`(신규) · `FE-REQ-040`(신규). 계약: BFF 응답 필드 추가(`gauges.btcBeta` · `market` · `lossAsymmetry` · `basis`) · 새 경로 `/api/app/coach/scoreboard` · core 타입 동시. 새 위젯 `judgment-overview`(`.claude/rules` 레지스트리). 종목 상세 카드 순서 변경. 상태표 F010 절에 두 REQ |
| 2026-09-29 | **F010 슬라이스 4 — 메타 모델 · 보정.** `FC-REQ-011`(신규) · PM `FEATURE-010`(신규). 사전등록 `meta-model@1` 결과 전 커밋(`8846a4f`) → **채택 안 함**(BSS −0.005 [−0.025, +0.019]). 확률 미발행 — 서버 · BFF · 프론트 · DB 무변경. 계약 변경 없음 |
| 2026-09-29 | **F010 슬라이스 4 — `meta-model@2`.** `FC-REQ-011` FR-10. 사전등록 결과 전 커밋(`4163e18`) → 채택 안 함(BSS −0.018 [−0.042, +0.007]). 계약 변경 없음 |
| 2026-09-29 | **F010 슬라이스 5 — 확률 없는 목표 비중 안내.** `FC-REQ-012` · `BFF-REQ-041` · `FE-REQ-042`(신규 — 040 · 041 은 F011 예약) · `SRV-REQ-024` FR-182~186 · `DB-REQ-031` FR-9. 사전등록 `target-weight@1` 결과 전 커밋. 계약: 새 경로(서버 · BFF) · 리스크 예산 `investableCapital` · core 타입 · `SymbolRisk.ewma`. 마이그레이션 `20260929120000`(추가만). `.claude/rules` 위젯 · feature 레지스트리 설명 갱신 |
| 2026-09-29 | **F010 target-weight@2 — 알트 채택 없음 · 라이브 원장 · 요약 띠.** `FC-REQ-013`(신규) · `DB-REQ-029` FR-21 · `SRV-REQ-024` FR-187~190 · `BFF-REQ-041` FR-4~6 · `FE-REQ-042` FR-9~13 · `FE-REQ-040` FR-11~13. 사전등록 · 실행 코드 결과 전 커밋. 계약: **서버 응답 BREAKING**(보유 알트 `rows` → `excluded`) · 새 뷰 `v_target_weight_live` · 마이그레이션 `20260929130000`(추가만). `/investments` 배치 변경(카드 → 요약 띠). `.claude/rules` 위젯 설명 2곳 |
| 2026-09-30 | **F010 슬라이스 6 (1차) — DVOL 채택 없음 · 거래소 투자유의 판정 미발행.** `FC-REQ-014`(신규) · `DB-REQ-029` FR-22 · `SRV-REQ-024` FR-191~193 · `BFF-REQ-039` FR-6 · `FE-REQ-040` FR-14. 사전등록 결과 전 커밋 `f368464` · 실행 코드 `b751e05` · 리포트 `0b24f6c` |
| 2026-09-30 | **REQ 정리 — 56개를 done/ 으로.** 전 영역 감사(FR 완료 · 체크리스트 · 회고 · 시간 게이트). 영역 23 · 루트 슬라이스 33. 회고가 없던 5건(`FC-REQ-002` · `005` · 루트 `F000-web-session` · `F004-server-scoreboard` · `F008-server-forecast`)은 작성 후 이동. 시간 게이트(10-01 · 10-05 · 10-28 · 11-23 · 11-25)와 체크리스트 미검증이 남은 것은 유지(`FC-REQ-001` · `DB-REQ-029` · `SRV-REQ-038` · `FE-REQ-036` · `037` 포함). 문서 52개의 경로 참조를 같이 고쳤다. 신규 `FE-REQ-043` 좁은 화면 안내 |
| 2026-09-30 | **PM 기획서 정리 · 로그인 QA REQ.** `FEATURE-003` · `007` · `011` → to-do(착수 전), `FEATURE-005` → done(폐기 — `FEATURE-006` 이 대체). 신규 루트 `QA-001` 로그인 QA — 체크리스트 28개 · 70곳의 "로그인 QA" 가 이 REQ 를 가리킨다(날짜 · REQ 없는 "언제 닫히나" 해소) |
| 2026-09-30 | **그래픽 · 모션 · 마이크로 인터랙션 (A 단계).** `FE-REQ-044`(신규) · 규칙 `salt-microFe/.claude/rules/motion.md`(신규). `@repo/ui` 새 공개 경로 4(`statusGraphic` · `statusLine` · `illustration` · `motion`) · `EmptyState` `iconFrame` · 토큰 `motion` · `colors.graphic`. 새 페이지 슬라이스 `not-found`(레지스트리). 의존성 `framer-motion`(첫 로드 +20~25 kB) |
| 2026-09-30 | **그래픽 · 모션 B 단계 — 마이크로 인터랙션.** `FE-REQ-044` P-5 · 6 · 22 · 23 · 30~34 · 36~38. `@repo/ui` `motion` 훅 4(`useSlidingIndicator` · `usePresence` · `useRolledNumber` · `useChangedAfterMount`). `NumberText` · `StarIcon` 이 클라이언트 컴포넌트가 됐다. `BottomSheet` · `Modal` 은 닫힌 뒤 퇴장 시간만큼 DOM 에 남는다 |
| 2026-09-30 | **그래픽 · 모션 C 단계 · 기존 axe 수정.** `FE-REQ-044` P-17~19 · 39 · FR-35 토스트. `@repo/ui` 새 공개 경로 `enterReveal`(`.css.ts`) · `Text` 색 `subtle` · `Header` `backLabel`. `Card` · 앱 `panel` 표면에 등장 애니메이션. 승인으로 기존 대비 · 버튼 이름 위반 수정(토큰 값 무변경). 체크리스트 · 회고 `FE-REQ-044` |
| 2026-09-30 | **그래픽 · 모션 Chrome QA.** 온보딩 모바일 한 열 재배치 · 홈 카드 여백 · 온보딩 하이드레이션 불일치 수정. 결정으로 시세 가격 깜빡임(P-37) 제거 · `@repo/ui/tickFlash` 삭제 |
| 2026-10-06 | **날짜 게이트 확인 — 월초 복기 배치 · 라이브 원장 첫 행.** `SRV-REQ-038` · 루트 `F009-slice6-monthly-review-slice.md` → done. 10-01 엔 로컬 서버가 내려가 있어 배치가 없었다 — 유스케이스를 실 DB 로 직접 호출해 9월 복기 1건 · 재호출 한 벌 확인. 같은 날 목표 비중 라이브 원장(`FC-REQ-013`) 첫 비중 5행 — **첫 주 late**(서버 미기동, 성적 제외 · 30주 한 주 늦음). 계약 변경 없음 |
| 2026-10-06 | **F010 슬라이스 6 (2차) — 온체인 채택 없음 · 도미넌스 라이브 등록.** `FC-REQ-015`(신규). 사전등록 `9b13d91` → 수집 `ac33e24` → 실행 코드 `1d7334b` → 리포트 `d8de4ea` · 판정 4조건 전부 ✗. 계약 변경 없음(서버 · BFF · 프론트 · DB diff 0) |
| 2026-10-06 | **F010 슬라이스 6 (3차) — LLM 가드 · 뉴스 라이브 등록 · 검색 등록.** `FC-REQ-016` · `FC-REQ-017`(신규) · `SRV-REQ-025` FR-61 · DB-REQ-029 FR-23. 계약 변경 없음(응답 모양 무변화, forecast 새 표 2 · 뷰 없음) |
| 2026-10-07 | **F010 슬라이스 7 — 운영(신선도 게이트 · LLM 비용 상한 · 운영 점검).** `FC-REQ-018`(신규) · `SRV-REQ-024` FR-194~196 · `SRV-REQ-025` FR-62~64 · `DB-REQ-017` FR-65 · `DB-REQ-029` FR-24 · `BFF-REQ-039` FR-7 · `BFF-REQ-041` FR-7 · `FE-REQ-040` FR-15 · `FE-REQ-042` FR-14. 계약: 판단 · 목표 비중 `blockedReason` 에 `stale_inputs` 추가(서버 · BFF · core 동시, 추가 값) · 해설 응답 모양 무변화 · 새 표 2(`public.llm_call_logs` · `forecast.ops_check`, 추가만) · 새 env 3(선택). Redis · 상폐 백필 · 재학습 트리거 제외 |
| 2026-10-07 | **F009 슬라이스 8 — 성적 문구 4요소 · 성적 금지어(FR-33).** `SRV-REQ-039` · `FC-REQ-019` · `BFF-REQ-042` · `FE-REQ-045`(신규) · `DB-REQ-029` FR-25. 계약: 응답 `claim` · 게이지 `baselinePositiveRate` 추가만, forecast `gate` · `event_reaction_stats` 열 + 뷰 3 끝 열 추가(`20261007120000`). `.claude/rules` 는 `salt-forecast/.claude/rules/db-contract.md` §3 설명만 |
| 2026-10-07 | **F011 슬라이스 0 · 1 — 국내 주식 시세 기반 + 실시간.** `SRV-REQ-040`(신규, in-progress) · `DB-REQ-033`(신규, done) · `DB-REQ-003` 개정(M2 실행 안 함 — `stock` = 미국 유지). 계약: 새 경로 `/api/market/kr/*`(소유자 전용 · 아직 소비처 없음) · Shared Kernel `ErrorKind.Unavailable`(503) · 규칙 개정 `ddd-shared.md` §2 · `ddd-infrastructure.md` §6 KIS 행(잔고 GET 허용 문장 삭제). 마이그레이션 추가만 |
| 2026-10-07 | **F011 슬라이스 1 후속** — 5분봉 장 마감 보정 · 30일 백필(1년 → 30일 정정) · `session.provider` · 10분 지표 · WS 장애 테스트 · 빈 키 기동 · 시세 창 08:30~16:00(시간외 단일가 덮어쓰기 수정). `SRV-REQ-040` FR-6 · 12 · 21 · 24 · 25 · 92~94. 범위 밖 수정: 원시 SQL 9시간(게이지 성적 · 백분위 · 보관 정리) — 계약 무변경, `session` 응답 `provider` 추가만 |
| 2026-10-08 | **F011 슬라이스 2 — 국내 주식 화면 계약 · 실시간 중계.** `BFF-REQ-040`(신규, done). 계약: 새 BFF 경로 5(`/api/app/market/kr/*`, 소비처 없음) · WS 추가 필드(코인 `price_update.data.assetType` · 구독 `assetType` · `token`, 기존 메시지 그대로 동작) · 서버 계약 무변경. `bff/.claude/rules` `websocket-worker.md`(국내 주식 실시간 절) · `performance-bff.md` §4 캐시 행 추가 |
| 2026-10-08 | **F011 슬라이스 3 — 국내 주식 화면(자산군 탭 · 코인과 같은 화면).** `FE-REQ-041`(신규, done) · `BFF-REQ-040` FR-11~13 · `SRV-REQ-040` FR-29~31 · `DB-REQ-033` Changelog(OHLC 3열). 계약: 서버 · BFF `kr` 목록 쿼리 3(`sort` · `order` · `period`, 코인과 같은 값) · 시세 필드 4(`openPrice` · `highPrice` · `lowPrice` · `periodChange`) · 관심 종목 `assetType: kr_stock` — 기존 필드 무변경. `@repo/core/marketKr` 신설. 기존 버그 수정: 관심 별 클릭 전파(코인 표 포함) |
| 2026-10-08 | **F011 슬라이스 3 후속 — 로고 · 상태 화면.** `SRV-REQ-040` FR-32(로고 주소 서버 결정 — env `KR_LOGO_DEV_TOKEN` 신설, 없으면 FMP) · `BFF-REQ-040` FR-14(`logoUrl` 추가 필드) · `FE-REQ-041` FR-14 · 15 · `@repo/ui` `AssetIcon` 이미지 실패 시 이니셜(`"use client"`). 고정 응답 상태 확인으로 4건 수정 · 깜빡임 빈도 |
| 2026-10-08 | F011 로고 품질 — logo.dev 키 · 128px · 서버 선명도 판정(흐린 7종목 이니셜) · FMP 제외(`SRV-REQ-040` FR-32 · `0022da5` · `58f0c33`). DART 는 결정으로 안 함 |
| 2026-10-08 | **F011 슬라이스 4 — 국내 주식 코치.** `SRV-REQ-040` FR-60~66 · 37 · 38 · `BFF-REQ-040` FR-17~19 · `FE-REQ-041` FR-19~22 · Changelog `SRV-REQ-025` · `SRV-REQ-038` · `BFF-REQ-038` · `BFF-REQ-039` · `FE-REQ-026` · `FE-REQ-039` · `FE-REQ-040`. **BREAKING(응답)**: 코치 상세 `excluded[].reasonCode` `no_realtime_data` 삭제 → `insufficient_history` · `symbol_judgment_only` + `progress`. 추가: 판단 `blockedReason` `mode_not_open` · `insufficient_history` · `modes.*.assetClass` · `history` · 성적표 그룹 `assetClass` · env `KR_STOCK_ROUND_TRIP_FEE_RATE`. BFF 국내 주식 + 계획 400 해제. 마이그레이션 없음 |
| 2026-10-08 | **F011 슬라이스 3b — 국내 주식 거래 기록 · 보유 평가.** `SRV-REQ-040` FR-11 · 33~36 · `BFF-REQ-040` FR-15 · 16 · `FE-REQ-041` FR-16~18 · `FE-REQ-039` Changelog · `SRV-REQ-006` 체크리스트 9-7 닫힘. 계약: 서버 거래 입력 `assetType`(선택 · 기본 crypto) · `kr/assets?codes=` · BFF 거래 `assetType`(국내 주식 + 계획 400) · 거래 응답 `assetType` · `@repo/core` `RecordTradeRequest.assetType`. 마이그레이션 없음. 사이즈 계산 · 리스크 예산 · 계획 연결은 슬라이스 4 |
| 2026-10-08 | **F011 슬라이스 5 — 국내 주식 변동 범위(전망 배치).** `FC-REQ-009`(신규, done) · `FC-REQ-001` Changelog(엔진 `Schedule`). 계약 없음 — DDL · 뷰 · 서버 · BFF · FE 무변경, `forecast` 에 새 source `kis` · 모델 버전 2. `salt-forecast/.claude/rules/security-sources.md` 국내 주식 줄(TBA → 서버 일봉 읽기). 남은 것: 5b 화면(FR-83) · 국내 주식 σ |
| 2026-10-27 | **F000 동면 410 · ADR-002 잔재 슬라이스.** `SRV-REQ-009` FR-7 · 8 · `SRV-REQ-007`(to-do → in-progress, FR-10 · 12 · 13 · 14) · `BFF-REQ-007` B절 FR-10~15 · `FE-REQ-030`(to-do → in-progress, FR-3) · `FEATURE-000` FR-10 · 12 · 13 · 14 · `FEATURE-006` FR-4 · 규칙 `ddd-presentation.md` §5(제거 404 vs 동면 410 · 목록 위치). 계약: 서버 8경로 410(BFF 는 이미 410 — 소비처 0) · BFF `/api/app/home` 뷰모델(소비처 0). 루트 3종 `F000-dormant-410` |
| 2026-10-28 | **F000 웹 API 에러 정규화 후속.** `SRV-REQ-009`(모르는 코인 차트 404) · `SRV-REQ-006`(`UpbitClient`) · `BFF-REQ-025` · `BFF-REQ-007` FR-52(`AppError.code`) · `FE-REQ-007`(`@repo/core/http` 진입점) · `FE-REQ-012` 미검증 전부 닫음 · `FE-REQ-011` · `039` 실화면. 규칙 `ddd-infrastructure.md`(외부 오류 변환은 `catch` 전부) · `bff/.claude/rules/rest-contract.md`(`AppError.code`). 계약: 실패 본문에 `code` **추가만** |
| 2026-10-28 | **F000 웹 API 에러 정규화 슬라이스.** `FE-REQ-012` A FR-2(개정 — 2종 · `entities/market/model`) · E FR-40(개정 — 재수출로 갈음) · 41(`retriable` 정의) · 42~44 · F FR-51 일부. 파일만 걸침 Changelog · 체크리스트 · 회고 `FE-REQ-009` · `010` · `011` · `024` · `026` · `028` · `034` · `035` · `038` · `039` · `040` · `041` · `042`, 짝 영역 변경 없음 `BFF-REQ-026` · `038` · `040` · `FC-REQ-005` · `007`. 규칙 `salt-microFe/.claude/rules/api-convention.md` §서비스 함수 · §에러. 계약 변경 없음. 루트 3종 `F000-api-error-normalize` |
| 2026-10-28 | **F000 알림 1종 슬라이스.** `SRV-REQ-008` FR-20~22 · 24 · 25 · `SRV-REQ-009` FR-12 · 13 · `SRV-REQ-007` FR-11 · `BFF-REQ-007` C절 FR-20~24 · `BFF-REQ-008` FR-1~3(`AlertVM` 개정: `symbol` · `params` 문자열만) · F006 앞당김 `SRV-REQ-028` FR-90 첫 원인 · 94 · `DB-REQ-022` FR-81~83 · `SRV-REQ-029` FR-24 · 45 부분 · `SRV-REQ-006` §11-7 · `FEATURE-000` FR-11 · 규칙 `ddd-domain.md` §7(`notification` 관문 둘). 계약: 서버 알림 항목 BREAKING(소비처 BFF 하나 · 같은 PR) · BFF `/api/app/alerts` 뷰모델(프론트 소비처 0). 마이그레이션 `20261028100000_notification_message_code`. 루트 3종 `F000-notification-kind-gate` 같은 브랜치 덧붙임: 서버 · BFF 4xx 로그 `warn` · 접근 로그 `[object Object]` · BFF 인터셉터 원인 누락 정정(`SRV-REQ-006` · `BFF-REQ-025`, 규칙 `ddd-presentation.md` §4 · `backend-integration.md`) · 로거 문자열 원인 누락(서버 · BFF) · 모르는 종목 500 → 404(`SRV-REQ-009`) |
| 2026-10-29 | **F009 슬라이스 10 — 매입가 숨김 화면(FR-27).** `FE-REQ-039` FR-13 · Changelog 주인 `FE-REQ-010` FR-5(보유 요약), 짝 영역 변경 없음 `BFF-REQ-038` · `SRV-REQ-038`. 계약 없음(기존 `/api/app/ai-coach/profile` 를 웹이 처음 씀) · `@repo/core` `CoachProfileSettings`. 새 feature 슬라이스 `toggle-purchase-price`(레지스트리 · `fsd-features.md`). 루트 `F009-slice10-hide-purchase-price` 후속: 미검증 닫음 — 8개 경로 손익률 대조 · 390 앱 웹뷰 · 설정 지연/실패 분기, 남은 것 소유자 계정 `QA-001`. 슬라이스 9 루트 스펙 `done/` |
| 2026-10-29 | **F009 슬라이스 9 — 흔들림 몫 · 나빴던 날 평균(FR-26).** `SRV-REQ-038` FR-17 · `BFF-REQ-038` FR-14 · `FE-REQ-039` FR-27 · 파일만 걸침 Changelog · 체크리스트 · 회고 `SRV-REQ-040`(FR-46 행렬) · `SRV-REQ-025`(Swagger) · `BFF-REQ-040` · `FE-REQ-041`, 짝 영역 변경 없음 `FC-REQ-010` · DB. 계약: risk-budget `gauges.portfolioVolatility.contributions` · `tail` **추가만**(서버 · BFF · `@repo/core` 동시). DDL 없음. 루트 3종 `F009-slice9-cvar-risk-contribution`. 같은 날 후속: 미검증 2건 닫음(임시 사용자 국내 + 코인 실보유 · 독립 재계산 6자리 일치 · 접근성 트리 순서) · 확인 중 찾은 덮은 몫 반올림("100%로 계산" → 내림 99%) 정정 `FE-REQ-041` FR-29 · `FE-REQ-040` FR-2 · 포맷터 `FE-REQ-026` · 변경 없음 기록 `BFF-REQ-039` · `FE-REQ-027`(FR-83 준수) · `FC-REQ-010` |
| 2026-10-29 | **REQ 전수 조사(168개).** in-progress · done 인데 체크리스트/회고 없는 REQ 0 · 인덱스 상태 ↔ 폴더 어긋남 0. `FE-REQ-013` 스펙이 두 벌(본문 `to-do/` · 이력만 `in-progress/`)이던 것을 하나로(`in-progress/`, 내용 무변경) |
| 2026-10-29 | **시간외 단일가 수집 기본 끔.** `SRV-REQ-040` FR-52 — env `KIS_AFTER_HOURS_ENABLED`(기본 `false`). KIS 앱 키는 모의투자용이라 늘 0, 실전 키는 계좌 노출로 쓰지 않는다. 저녁 초당 한도를 투자자 · 5분봉 보정에 돌려준다. 계약 · 화면 무변경 |
| 2026-10-29 | **REQ 내용 감사(영역 7갈래) · 기한 지난 미검증 확인 · done 정리.** 발견 약 140건을 코드로 재확인해 반영 — 영역 REQ 현재 상태 문장(머리 정정 블록 · 상태 칸) · 폴더: to-do → in-progress `BFF-REQ-006` · `009` · `SRV-REQ-010` · `026` · `DB-REQ-001` · `018`, → done `FC-REQ-001` · `018` · `DB-REQ-029` · `FE-REQ-036` · `037`, 루트 슬라이스 29개 done(남은 것: `F000-dormant-410` 11-03 · `F011-slice6` · `6b` 오늘 18:40 · `F009-slice9` 머지 전). 주인 정리: 뷰모델 한 벌화 `FE-REQ-012` FR-50 · 쿠키 세션 `FE-REQ-013` FR-80 · 남은 모듈 이관 `SRV-REQ-007` FR-15. 확인 중 찾은 것: KIS 가 시간외 단일가를 0 으로 준다(원천) · 맥 수면으로 15:40 · 18:40 회차를 놓치고 catchUp 이 불안정한 네트워크에서 몰려 돈다(운영) · 라이브 해설 호출 0건이라 극성 오탐률 측정 불가 |
| 2026-10-29 | **F004 슬라이스 16 (FE) — 주문 전 체크.** `FE-REQ-026` FR-50~54 · 131 · 150~156 · `FE-REQ-040` FR-8 순서 · `FE-REQ-039` 파일만(디바운스 훅 `shared/lib`). 서버 · BFF 변경 없음(`SRV-REQ-025` · `BFF-REQ-024` 이력에 기록). FR-154 목표 도달 시 금액 미충족 — 서버 필드 대기. 상태표 · 슬라이스 단락 갱신 |
| 2026-10-29 | **F004 슬라이스 16 후속 (서버 · FE) — 목표 도달 시 손익.** `SRV-REQ-025` FR-65 신설 · 구현(`targetGainAmount` · `targetGainRate`, 부호 그대로 · 수수료 미포함) · `FE-REQ-026` FR-154 닫힘 · `BFF-REQ-024` 코드 무변경(통과 확인). FEATURE-004 FR-30 완료 |
| 2026-10-29 | **F004 슬라이스 16 후속 2 (서버 · BFF · FE) — 국내 주식 주문 전 체크 · 미검증 닫음.** `SRV-REQ-025` FR-66(자산군을 시세로 · 같은 자산군 분모) · `BFF-REQ-024` · `002` `assetType` 전달 · `FE-REQ-041` FR-35 · `FE-REQ-026` 분모 문구. 실시간 현재가 · 평가 지연은 로컬 BFF WS · 워커 미기동이었음(코드 무변경). FEATURE-004 · 011 이력 |
| 2026-10-30 | **F004 슬라이스 17 (BFF · FE) — 판정 근거 상세.** `BFF-REQ-039` FR-8(성적표 그룹 `returnDistribution`, 깨지면 `null`) · `FE-REQ-026` FR-141 · 142 완료(FR-141 문구 개정: 30일 → 관찰 기간 · 최대낙폭 → 가장 나빴던 한 번) · `FE-REQ-027` FR-95(같은 컴포넌트 — 후속 대조에서 찾음) · `FE-REQ-040` FR-6 진입 링크 · `FE-REQ-029` 번들 기록 · `SRV-REQ-025` 변경 없음 · FEATURE-004 FR-33 · 34 완료. 계약: BFF 성적표 응답 필드 추가(`@repo/core` 같은 브랜치). 규칙 `fsd-pages.md` 페이지 목록 · `fsd-widgets.md` coach-console 행 · `salt-microFe/CLAUDE.md` 슬라이스 줄 |
| 2026-10-26 | **기획서 상태 칸 정리(F000 · F004 · F006 · F008).** 기능 표 상태 칸이 "Draft" 로 방치돼 실제 진행과 어긋났다 — REQ · 체크리스트 · 커밋 · 코드로 확인한 칸만 고침(131칸, 요구 문장 무변경). 확인 필요 2건: F004 FR-4 후보 목록 · F006 FR-62 모바일 표 |
| 2026-10-26 | **F011 슬라이스 6 — 국내 지수 · 투자자별 순매수.** `SRV-REQ-040` FR-49 · 50 · `DB-REQ-033` FR-7 · 8(마이그레이션 `20261026180000_kr_index_investor_flows`) · `BFF-REQ-040` FR-27 · 28 · `FE-REQ-041` FR-31 · 32 · Changelog `SRV-REQ-008` · `SRV-REQ-024` · `SRV-REQ-036` · `FE-REQ-010` · `FE-REQ-012` · `FE-REQ-013` · `FE-REQ-037` · `FC-REQ-020` · FEATURE-011(FR-29 · 48 완료 · FR-91 부분 · 슬라이스 6b) · FEATURE-008. 계약: 새 경로 서버 · BFF 각 2개(소유자 전용) · 새 표 2개 · env `KIS_SUMMARY_INDICES`(기본값 있음). 기존 응답 무변경 |
| 2026-10-26 | **F011 7f 후속 — IPS 이탈 두 자산군 합산.** `SRV-REQ-040` FR-48 후속 · `BFF-REQ-040` FR-26 · `FE-REQ-041` FR-30 · Changelog `SRV-REQ-038` · `BFF-REQ-038` · `FE-REQ-039` · FEATURE-011 · 009. 복기 응답 `ipsDeviation.scope` 추가 |
| 2026-10-26 | **F011 슬라이스 7f — 월간 복기 국내 주식판(FR-48).** `SRV-REQ-040` FR-48 · `DB-REQ-031` FR-11 개정(마이그레이션 `20261026120000_monthly_review_asset_type`) · `BFF-REQ-040` FR-26 · `FE-REQ-041` FR-30 · Changelog `SRV-REQ-038` · `SRV-REQ-024` · `SRV-REQ-025` · `BFF-REQ-038` · `BFF-REQ-023` · `FE-REQ-039` · `FE-REQ-040` · `FE-REQ-027` · `FE-REQ-028` · FEATURE-011 · FEATURE-009. 새 API 1경로(소유자 전용) · 기존 응답 필드 추가만 |
| 2026-10-26 | **F011 7d · 7e 실데이터 확인.** 사용자 허락으로 소유자 계정 시험 거래 6건(거래 폼 경로) → 배치 → 실제 BFF · 화면 → 삭제(소유자 0/0/0/0). 국내 청산 목록 "00" 이니셜 결함 수정 — 서버가 국내 목록에 종목 `name` · `logoUrl`(`/api/coach/outcomes` · `/api/app/coach/outcomes` 응답 필드 추가, 코인 `null`). Changelog `SRV-REQ-040` · `SRV-REQ-038` · `SRV-REQ-025` · `SRV-REQ-024` · `BFF-REQ-038` · `FE-REQ-039`. 새로 본 범위 밖: 월간 복기 국내판 |
| 2026-10-26 | **F011 슬라이스 7e — 보유 합산 변동성(FR-46) · 7d 후속(국내 결과 배치).** `SRV-REQ-040` FR-46 · FR-47 후속 · `BFF-REQ-040` FR-24 후속 · FR-25 · `FE-REQ-041` FR-28 후속 · FR-29 · Changelog `SRV-REQ-038` · `DB-REQ-031` · `BFF-REQ-038` · `FE-REQ-039` · `FE-REQ-040` · FEATURE-011 · FEATURE-009. 계약: risk-budget `gauges.portfolioVolatility` 추가 · `/api/coach/outcomes` · `/api/app/coach/outcomes` `assetType` 쿼리 추가(없으면 코인) · 국내 미러 응답 배치 결과 구역 추가. 판정 배치가 국내 결과 · 준수 라벨을 쓴다. DDL 없음 |
| 2026-10-26 | **F011 슬라이스 7d — 국내 주식 행동 미러(FR-47).** `SRV-REQ-040` FR-47 · `BFF-REQ-040` FR-24 · `FE-REQ-041` FR-28 · Changelog `SRV-REQ-038` · `BFF-REQ-038` · `FE-REQ-039` · FEATURE-011 · FEATURE-009. 계약: `GET /api/coach/mirror/kr-stock` · `/api/app/coach/mirror/kr-stock` 신설(소유자 전용 404) · `@repo/core` `KrBehaviorMirrorView` · `market` 공개 API `krDailyReturnProfiles`. 기존 코인 미러 무변경 · DDL 없음 |
| 2026-10-26 | **F011 슬라이스 7c — 국내 주식 비용 표(FR-44).** `SRV-REQ-040` FR-44 · `BFF-REQ-040` FR-23 · `FE-REQ-041` FR-27 · Changelog `SRV-REQ-038` · `BFF-REQ-038` · `FE-REQ-039` · FEATURE-011. 계약: size-check `assumptions.sellTaxRate` 추가 · 국내 `feeRatePerSide` 값 의미(왕복 절반 → 수수료 한쪽) · env `KR_STOCK_ROUND_TRIP_FEE_RATE` → `KR_STOCK_COMMISSION_RATE_PER_SIDE`. 사전등록 `kr-judgment-backtest@2` · backtest 51,305행 교체. DDL 없음 |
| 2026-10-26 | **F011 슬라이스 7b 후속 — 성적표 · 해설 백테스트 · 사례 종목.** 결정. `SRV-REQ-040` FR-43 · `SRV-REQ-025` · `BFF-REQ-040` FR-22 · `BFF-REQ-039` · `FE-REQ-041` FR-26 · `FE-REQ-040`. 계약: 성적표 그룹 `sampleOrigin` · 사례 `name` · `logoUrl` 추가 · market 공개 API `assetLabels`. 7a · 7b 를 한 브랜치 · 한 PR 로 |
| 2026-10-26 | **F011 슬라이스 7b — 국내 판단 근거(FR-43).** `SRV-REQ-040` FR-43 · `SRV-REQ-024` FR-174 정정 · `DB-REQ-017` · `BFF-REQ-040` FR-21 · `BFF-REQ-024` · `FE-REQ-041` FR-25 · `FE-REQ-026` · FEATURE-011 · 010. 계약: 판단 `trackRecord.sampleOrigin`(live · backtest) 추가 · `alwaysUpRate` · `excessWinRate` 값 정정(판단 · 추천). DB 행 추가만(DDL 없음). 사전등록 `salt-server/preregistration/2026-10-26-kr-judgment-backtest.toml`. 루트 `F011-slice7b-kr-judgment-evidence-slice.md` |
| 2026-10-26 | **F011 슬라이스 7 — 국내 주식 갭 손실(FR-45).** `SRV-REQ-040` FR-45 · `BFF-REQ-040` FR-20 · `FE-REQ-041` FR-24 · Changelog `SRV-REQ-038` · `BFF-REQ-038` · `FE-REQ-039` · FEATURE-011. 계약: `POST /api/coach/size-check` · BFF `/api/app/coach/size-check` 응답 `gapScenarios` 추가(서버 · BFF · `@repo/core` 동시, 코인 `null`) · `market` 공개 API `overnightGapStats`. 마이그레이션 없음. 루트 `F011-slice7-kr-gap-loss-slice.md` |
| 2026-10-26 | **F011 슬라이스 5g — 국내 전망 국면별 커버리지.** `FC-REQ-020` FR-14(+ FR-4 국면 버킷) · Changelog `FC-REQ-009` · **FR-8 · `SRV-REQ-040` FR-41 보류**(판정 영향 작음, 원천 후보 KRX OPEN API 기록) · FEATURE-011 · 008. 리포트 전용 — DB · 뷰 · 서버 · BFF · 프론트 무변경. 루트 `F011-slice5g-kr-regime-coverage-slice.md` |
| 2026-10-23 | **F011 슬라이스 5f — 국내 수정주가 재작성 · 원천 끊김.** `SRV-REQ-040` FR-42 · `FC-REQ-020` FR-10 · Changelog `FC-REQ-009` · `FC-REQ-001`(공용 `CloseSeries.breaks`) · `DB-REQ-033`(DDL 없음) · 규칙 `time-and-leakage.md` §3 · FEATURE-011 · 008. 루트 `F011-slice5f-kr-adjusted-price-rewrite-slice.md` |
| 2026-10-23 | **F011 5e 운영 — 서버 listen 오류 무시 수정.** `SRV-REQ-040` — launchd 재시작 때 이전 프로세스가 포트를 쥐면 새 프로세스가 HTTP 없이 워커만 돌았다(Express 5 listen 콜백 오류 무시) → exit(1) · launchd 재기동(`acb66bf`) |
| 2026-10-23 | **F011 슬라이스 5e — 국내 종목 상태 억제.** `FC-REQ-020` FR-9 · `SRV-REQ-040` FR-10 · `DB-REQ-033`(`kr_stock_master.is_liquidation`) · Changelog `SRV-REQ-037` · `FE-REQ-041` · `FE-REQ-038` · `FC-REQ-009` · `BFF-REQ-037` · `BFF-REQ-040`(변경 없음) · ADR-003 §8 추가 · 규칙 `modeling-evaluation.md` §5 · `security-sources.md`(마스터 읽기) · FEATURE-011 · 008. 루트 `F011-slice5e-kr-status-suppression-slice.md` |
| 2026-10-23 | **F011 슬라이스 5d 후속 — 국내 범위 카드 게이트.** ADR-003 §8 신설(국내는 변동 범위도 풀링 검정 · 종목 폭 거부권) · `FC-REQ-020` FR-2 · `SRV-REQ-037` · `SRV-REQ-040` · `FE-REQ-038` · `FE-REQ-041` Changelog · 규칙 `salt-forecast/.claude/rules/modeling-evaluation.md` §5(두 열). 계약: 서버 → BFF 범위 `blockedReason` 값 2개 추가(`not_sharper_than_baseline` · `skill_not_significant`, 모양 무변경). 국내 범위 카드 1주 48 → 16 · 2주 46 → 14 · 3주 42 → 10 · 4주 39 → 10, 코인 무변경 |
| 2026-10-23 | **F011 슬라이스 5d — 국내 변동 범위 카드 화면.** `FE-REQ-041` FR-23 · FEATURE-011 FR-83 완료 · Changelog `FE-REQ-038` · `BFF-REQ-037` · `BFF-REQ-040`(변경 없음) · `FC-REQ-020` · `FC-REQ-009`(범위 밖 "국내 카드 화면" 닫힘) · FEATURE-008 이력 · 루트 3종 `F011-slice5d-kr-forecast-card`. 계약 변경 없음(BFF · 서버 · DB) — `ForecastCard` 에 선택 prop `assetType` 추가(기본 `crypto`, 코인 화면 무변경). 기획 정정: 영역 FE · BFF → FE |
| 2026-10-20 | **F011 슬라이스 5c P4 성능.** `FC-REQ-020` — `kr_backtest` 139분 · 4.9GB → 14.9분 · 2.04GB, 리포트 바이트 동일. 공용 변경: 일봉 읽기(`store/prices`) · `report.render` 열 기반 · 엔진 `_GridEntry` 배열만 · `evaluate_gate(display_ci=)` — 코인 `backtest` 리포트 · 엔진 해시 main 과 동일. 계약 변경 없음(DB · 뷰 · 서버 무변경). `.claude/rules/performance.md` §5 한 줄 |
| 2026-10-20 | **F011 슬라이스 5c P3.** `FC-REQ-020` FR-11 · 13 · 15 — 사전등록 `kr-scale@2`(선택 보정 α · 앞 창), 국내 챔피언 `kr-har-range@0.1.0`(4기간 · 플라시보 6%). 엔진 ACI 자리 · 성능(코인 · 국내 출력 해시 불변) · 국내 달력 신선도(원천 멈춤 시 평일 가정 — 국내 `blocked_reason` 분포가 `stale_inputs` 로 바뀜). 계약 변경 없음(DB · 뷰 · 서버 무변경) |
| 2026-10-12 | **F011 슬라이스 5c P2.** `FC-REQ-020` FR-11~13 · 15 — 사전등록 `kr-scale@1` 척도 · 형태 · 보정 도전자, 판정 대상 1 · 2주 풀링 통과 · 플라시보 거짓 발견 17% → 국내 챔피언 `kr-har-mondrian@0.1.0`. 엔진 Mondrian 버킷 · `since`(코인 출력 불변). 계약 변경 없음(DB · 뷰 · 서버 무변경) |
| 2026-10-12 | **F011 슬라이스 5c P1.** `SRV-REQ-040` FR-40(전 종목 일봉 5년 · 밤 · 주말 백필 · 국내 일봉 2년 정리 제외) · `FC-REQ-020` FR-7(시점 고정 유니버스 `kr-universe@1`, 사전등록 뒤 측정). 2,605종목 · 286만 행 · 격자당 973종목 — 4기간 미통과, 위치 0 이 기준보다 나쁨 → 국내 카드 0 유지, 다음 P2. 계약 변경 없음 |
| 2026-10-09 | **F011 슬라이스 5c P0.** `FC-REQ-020` FR-1~6 — 국내 게이트를 풀링 검정(HLN-DM · 블록 부트스트랩 · 비중첩, Holm) + 종목 거부권으로, `kr-ens-baseline@0.2.0` 위치 0, 상시 플라시보 · 꼬리별 커버리지. 4기간 미통과 → 국내 카드 0. 코인 게이트 플라시보 30% · p 0.080(지난 p<0.001 정정, 코인 게이트는 무변경). 계약: `forecast.gate` 열 무변경 · 국내 `blocked_reason` 값 분포만 바뀜 |
| 2026-10-09 | **F011 슬라이스 5b · 실력 감사 · 5c 스펙.** `FC-REQ-009` FR-9 · `SRV-REQ-040` FR-39(완료) · FR-40~47(Draft) · `DB-REQ-029` Changelog(`v_daily_close` `kis`, 열 무변경) · `FC-REQ-020`(신규, to-do) · FEATURE-011 FR-84 · 85 · 슬라이스 5c · 5d · 7. 계약: 서버 내부 포트 `ForecastCardRow.assetClass` · BFF · FE 무변경. 리서치 보고서 `requirements/reports/research/reports/국내 주식 코치 전망 설계.md` |
| 2026-10-30 | **`FE-REQ-047` 데스크톱 화면 틀 재설계(to-do).** 기준 증권 앱 웹 11화면 실측 — 표는 유지, 전역 헤더 52px · 패널 면 · 가득 찬 폭 · 오른쪽 사이드 · 글자 위계 3단 색 · 4단 크기 · 필터 칩 |
| 2026-10-30 | **데스크톱 재설계 REQ(to-do).** `FE-REQ-048`(홈 데스크톱) · `FE-REQ-049`(상세 재설계 · 국내 깨짐 B1~B8 · 탭 제목 실시간 가격) · `FE-REQ-050` · `BFF-REQ-044` · `SRV-REQ-042` · `DB-REQ-035`(국내 탭 요약을 코인과 같게) · `FE-REQ-051`(로고 SVG 초안 `salt-microFe/docs/design-system/brand/`) · `FE-REQ-047` 개정(헤더 · 뒤로 · 탭 주소). 규칙 신설 `salt-microFe/.claude/rules/screen-desktop.md` · `screen-mobile.md`. 지도 `requirements/specs/to-do/DESIGN-desktop-redesign-plan.md` |
| 2026-10-30 | **F008 슬라이스 24 기획(to-do).** 국내 증시 일정 · 실적 공시 — `FC-REQ-021` · `DB-REQ-034` · `SRV-REQ-041` · `BFF-REQ-043` · `FE-REQ-046` 신규, FEATURE-008 FR-69~72. 계약(예정): `scheduled_event` PK 에 `symbol` · `v_event_card` `event_symbol` 열 · 새 경로 `GET /api/market/kr/schedule`. 루트 `requirements/specs/to-do/F008-slice24-kr-market-events-slice.md` |
| 2026-10-30 | **§4-1 지금 우선순위 신설**. 1 진행 중 닫기(F004 슬라이스 17 머지 · `QA-001`) → 2 남은 기능(F000 종목 검색 — 헤더 검색이 의존 · F004 부분 FR · 정리 · F011 · F008 해설 근거) → 3 추가된 기능(슬라이스 24 1단계 · 국내 탭 요약 계약 · 24 2단계는 DART 결정 뒤) → 4 F006 · F003 → 5 디자인(051 → 047 → 049 → 048) → 6 RN |
| 2026-10-30 | **in-progress → done 대조 · 확인할 수 있는 미검증 전부 확인.** 기준(기존 done 선례): FR 전부 완료 + 남은 것이 `QA-001` · 조건부 후속뿐이면 done, 라이브 날짜 · 데이터 대기면 유지. → done: `FE-REQ-039`(BFF 경유 국내 주식 저장 임시 계정 확인) · `FE-REQ-044`(확인용 초대 코드로 앱 화면 P-3 · 4 · 5 · 35 · 36 · 40 실측 — **P-40 초대 수락 밀림이 재생되지 않던 결함 수정** `16bd446`, 주인 `FE-REQ-010`) · 루트 `F011-slice6` · `6b`(투자자 10-28 50/50 · 5분봉 3종목 · 시간외 끔). 유지: 라이브 날짜(`FC-REQ-006` · `008` · `011` · `013` · `014` · `015` · `016` · `FEATURE-010` 11-23~) · 표본 20 대기(`FE-REQ-045`) · 남은 FR(`FE-REQ-034` 서버 후속 · 1분봉 확인, 묶음 REQ 들) · 수용 기준 미체크(`FEATURE-009` 7개) · `F000-dormant-410`(11-03). 새 결함 기록: ~~5분봉 보정 창 끝 날 실패가 다시 받히지 않는다(`SRV-REQ-040`, 미수정)~~ **정정 2026-11-02** 원인은 30일 정리 — 11-02 줄 |
| 2026-10-30 | **F000 종목 검색 · 추적 자산 상한 슬라이스.** `SRV-REQ-008` FR-80~87(FR-87 개정) · `SRV-REQ-009` FR-30(개정) · 32 · 33 · `SRV-REQ-006`(커널 `details` — `ddd-shared.md` §2) · `BFF-REQ-007` H FR-70~74 · 신규 75 · `BFF-REQ-008` · `009` · `010` · `025` · `FE-REQ-010` FR-33 · 37 · 70~78 · 103 · `FE-REQ-011` FR-5~7 · 80~84 · `FE-REQ-012` D-2 FR-60(개정) · 61 · 62 · 65. 위젯 레지스트리 `asset-search`(`FE-REQ-009`). 파일만 걸침 Changelog · 체크리스트 · 회고 `SRV-REQ-024` · `025` · `036` · `040` · `DB-REQ-001` · `017` · `033` · `FC-REQ-004` · `BFF-REQ-023` · `035` · `040` · `FE-REQ-008` · `013` · `026` · `035` · `037` · `040` · `041` · `042` · `044`, to-do Changelog `FE-REQ-030` · `047` · `SRV-REQ-011` · `DB-REQ-003` · `004` · `RN-REQ-004~006`. `FEATURE-000` FR-40 · 41 완료 · `FEATURE-006` FR-63 상태. §4-1 순위 2 첫 줄 완료. 루트 3종 `F000-asset-search` |
| 2026-10-30 | **돈 관리 앱 재정의** — F012~F015 기능 행 · 투자 동결 표시 · 아키텍처 REQ 9 · 기능 REQ 23(FE · RN · BFF · SRV · DB · FC) · ADR-005~007 · §4-1 순위 3a · 순위 1 머지(PR #122) 반영. 계획 `requirements/specs/to-do/MONEY-domains-global-plan.md` |
| 2026-10-30 | 결정 3건 — DART 사용(`FC-REQ-026`) · 미국 주식 TBA 보류 · 금융 팁 공개 전 법무 확인 · 배포 환경 `ADR-008` + `OPS-001` |
| 2026-10-30 | **F004 슬라이스 18 (FE) — 설정 화면 `/settings`.** `FE-REQ-026` FR-80(개정 — 서버가 읽지 않는 3필드 제외) · 81 · 82 완료 · `FE-REQ-027` FR-62 · `FE-REQ-028` FR-50~52(다르게 · 개정) · `FE-REQ-039` 토글 매퍼(코드만) · `FE-REQ-030` FR-120 부분 · `FE-REQ-029` 번들 기록 · `RN-REQ-020` FR-70 개정. 파일만 걸침 `FE-REQ-010` · `013` · `BFF-REQ-026` · `039` · `040` · `SRV-REQ-038` · `040`, 변경 없음 `BFF-REQ-024` · `038` · `SRV-REQ-025` · `DB-REQ-017`. `FEATURE-004` FR-12 완료 · `FEATURE-006` FR-7 · 83 · `FEATURE-009` 이력. §4-1 순위 2 FR-12 줄 완료. 규칙 레지스트리(feature `edit-coach-profile` · page `settings`) · `fsd-*` · `layered-architecture` · `salt-microFe/CLAUDE.md`. 루트 3종 `F004-fe-coach-profile-settings` |
| 2026-10-30 | **F004 슬라이스 19 (서버 · BFF · FE) — 상세 차트 1주 탭.** `SRV-REQ-008` FR-50(`week`) · `SRV-REQ-009`(Swagger enum 3종) · `SRV-REQ-006`(Port 조회 메서드) · `BFF-REQ-007` FR-52 · `BFF-REQ-008` FR-12(개정 3종) · `FE-REQ-012` FR-2(개정) · `FE-REQ-026` FR-132 완료 · `FE-REQ-034` Open Questions · `FE-REQ-029` 번들 기록 · 파일만 걸침 11. `FEATURE-004` FR-27 완료(웹) · `FEATURE-000` 이력. 루트 `F004-chart-week-tab` 3종 |
| 2026-10-30 | **F004 슬라이스 20 (FE) — 주의할 점 종목별 칩.** `FE-REQ-026` FR-166 신설 · 완료 · `RN-REQ-020` 참고 · 파일만 걸침 `FE-REQ-040` · 변경 없음 `BFF-REQ-023` · `SRV-REQ-024`. `FEATURE-004` FR-3 완료(웹). 루트 `F004-risk-asset-filter` 3종 |
| 2026-10-30 | **하네스 — 새 아키텍처 결정(ADR-005~008)을 규칙에 싱크.**. 신설 `salt-server/.claude/rules/msa-services.md`(서버 REQ 착수 전 네 질문 · 서비스 레지스트리 · 데이터 주인 · 통신 · 스트랭글러) · `kotlin-platform.md`. 개정 `salt-forecast` `ontology.md`(9월 초안 → ADR-007 · bitemporal · 도구 뷰 4) · `microfrontend.md`(zone = 도메인, §0 지금 코드 상태) · `db-contract.md` · `security-sources.md`(개인 투영 채점 예외) · BFF `backend-integration.md`(라우팅 스위치) · 서버 브로커 문장 2 · `rn-microfrontend.md` · 루트 · 영역 `CLAUDE.md`. REQ 기록: `FE-REQ-052` FR-1 완료 · `SRV-REQ-043` FR-12 일부 · `FC-REQ-022` FR-4 **정정**(as-of 기준 `ingested_at` → `available_at` — `time-and-leakage.md` 와 반대였다) · `FC-REQ-025` FR-2 문장 · `BFF-REQ-045`. 코드 변경 0 |
| 2026-10-30 | **F000 레거시 모델 drop · 중복 워커 정정(서버 · DB).** `SRV-REQ-007` FR-1 닫힘 · FR-2 정정 · `DB-REQ-001` FR-1~3 · `DB-REQ-003` M4(to-do → in-progress) · `SRV-REQ-010` FR-30 · 33 · 34 정정. 정정만: `SRV-REQ-011` · `DB-REQ-004` · `BFF-REQ-009` · `BFF-REQ-010` · `SRV-REQ-008` · 글로벌 플랜 · `current-feature-map`. 마이그레이션 `20261030160000_drop_legacy_ai_analysis`(롤백 = init 의 해당 DDL, 행 0). 루트 `F000-legacy-cleanup` |
| 2026-10-30 | **F011 FR-14 미래 휴장일(서버 · 예측).** `SRV-REQ-040` FR-14 부분 → 완료(KRX 공시 표 `krx_notice`) · `DB-REQ-033` FR-5(출처 값 · 우선순위, DDL 없음) · `FC-REQ-009` FR-3(실행 날짜까지 읽기) · 파일만 `FC-REQ-020` · 변경 없음 `BFF-REQ-040` · `FE-REQ-041`. §4-1 순위 2 F011 줄 갱신. 루트 `F011-fr14-future-holidays-slice.md` |
| 2026-10-30 | **F011 FR-41 휴장 사유 이름 · FR-14 미검증 닫기(서버 · BFF · FE).** `SRV-REQ-040` FR-26 `holidayName` · `BFF-REQ-040` FR-1 · `FE-REQ-041` FR-4. — 평일 아침 · 성탄절 장 상태를 시각 주입 유스케이스 + 실화면으로 확인, 114800 빈 봉은 결함 아님. FEATURE-011 FR-41 "완료(S3)" 정정(S3 은 이름 없었음). 루트 `F011-fr14-future-holidays-slice.md` |
| 2026-11-02 | **F011 5분봉 보정 창 정정(서버).** `SRV-REQ-040` FR-21 — 10-30 결함 기록(창 끝 날 실패)은 진단 오류(30일 정리가 전 종목에서 지움), 대신 창이 이미 지워진 `오늘 − 30` 을 넣어 회차 호출 절반을 버리던 것을 고침(창 29일 · 로그 "남은" 실패 포함). 변경 없음 `BFF-REQ-040` · `FE-REQ-041`. §4-1 순위 2 F011 줄 닫음. 루트 `F011-minute-bar-window-slice.md` |
| 2026-11-02 | **후속 · done 대조.** `SRV-REQ-040` FR-21 종가 재시도 최근 개장일 5일. 미검증 둘 시각 주입 dry-run · KIS 직접 조회로 닫음. 짝 변경 없음 기록 `BFF-REQ-040` · `FE-REQ-041` · 파일만 `FC-REQ-020`. 루트 슬라이스 done 셋: `F011-minute-bar-window` · `F011-fr14-future-holidays`(#129 · 남은 것 2027 공시 연례 작업) · `F000-asset-search`(#123 · 남은 것 `QA-001` · 조건부). 영역 in-progress 40 대조 — 라이브 날짜 · 표본 대기(FC-011 · 013 · 014~016 · 006 · FE-045 · SRV-040 보류 FR)라 유지, 중복 스펙 · 체크리스트 · 회고 누락 · 인덱스 상태 불일치 0 |
| 2026-11-02 | **F008 해설 근거(서버 · FE).** `SRV-REQ-037` FR-12(인용 주소 · 시각) · FR-13(검증기 부정 명령 · `-세요`) · FR-14(조사) · FR-15(품질 픽스처 50 · A/B 평가지) · `SRV-REQ-024` FR-108 정정 · `SRV-REQ-025` · `FE-REQ-038` FR-7. 짝 변경 없음 `BFF-REQ-037`. 파일만 걸침 `SRV-REQ-006` · `008` · `DB-REQ-017` · `FE-REQ-026` · `044` · `029`. `FEATURE-008` FR-44 · 48 완료 · FR-49 부분 · FR-43 보강 · `FEATURE-004` 이력. §4-1 순위 2 F008 줄(사람 평가 남음). 루트 3종 `F008-explain-citations` |
| 2026-11-02 | **`OPS-002` 로컬 전체 기동 · 상태(루트 `ops/salt.sh`).** 뉴스 워커(`salt-server/ops/run-news.sh`) · BFF(`bff/ops/run.sh`) 상시화 · 상태표에 데이터 신선도. 같은 브랜치. 루트 CLAUDE.md 표 · `bff/CLAUDE.md` · `salt-server/CLAUDE.md` 명령 안내 · 규칙 `workers-external.md`(서버 밖 워커는 이 스크립트에). 영역 기록 `SRV-REQ-010` · `BFF-REQ-009` · `OPS-001` · `FEATURE-000`. launchd 등록 10:07 완료 · 미검증은 재부팅 뒤 자동 기동만 |
| 2026-11-02 | **F008 FR-73 다듬기 공급자 라우팅 REQ 작성** — `SRV-REQ-050`(감지 · 라우팅 · CLI 격리 · 실패 시 Gemini → 템플릿 · 원장 provider) · `BFF-REQ-050`(`X-Salt-Client` · provider 통과) · `FE-REQ-059`(교체 알림 공급자). §4-1 순위 3 한 줄 |
| 2026-11-02 | **F008 해설 근거 후속.** FR-49 완료 — 독립 평가자 3 · 블라인드 2회 · 템플릿 20/20. `SRV-REQ-037` FR-13 확장(완곡 권유 · 가격 목표) · FR-16(전체 스위치 기본 on) · FR-17(템플릿 문장). 실스택 · 실화면 확인. 파일만 걸침 `SRV-REQ-024` · `040` · `008` · `025` |
| 2026-11-02 | **`OPS-002` 재시작 고아 고침** — 서버 종료 처리 5초 상한(멈춰서 포트 20초+ 쥠) · `ops/lib-run.sh`(그룹 종료 · 옛 프로세스 정리 · 포트 대기) · `restart` 순서. 재시작 7~10초 · 고아 0. `SRV-REQ-040` 기록 |
| 2026-11-02 | **F008 FR-73 해설 공급자 라우팅 구현(서버 · BFF · FE · 운영).** `SRV-REQ-050`(FR-1~14, FR-13 진짜 스트리밍 · FR-14 깊은 분석은 사용자 추가 요구) · `BFF-REQ-050` · `FE-REQ-059`(FR-5 흘린 문장 · 끊긴 스트림) · `OPS-002`(PATH). 파일만 걸침 `SRV-REQ-037` · `025` · `008` · `040` · `DB-REQ-017`(원장 칸 추가) · `BFF-REQ-025` · `026` · `037` · `FE-REQ-038`. 규칙 `ddd-infrastructure.md` §6 로컬 CLI 행. `FEATURE-008` FR-47 개정 · FR-73. 루트 3종 `F008-explain-llm-routing`(done). 후속: 블라인드 3회차 17:3 · `prompt_label` · `OPS-002` FR-7 · `SRV-REQ-025` Swagger · 상태표 행 |
| 2026-11-02 | **F008 슬라이스 24 1단계 구현(예측 · DB · 서버 · BFF · FE).** `FC-REQ-021`(FR-1~10 · 정정 FR-6 · FR-10 · Q2 · Q3 닫힘) · `DB-REQ-034`(FR-1~3 + FR-7 `v_upcoming_event` 추가) · `SRV-REQ-041`(FR-1~3 · 5~7) · `BFF-REQ-043`(FR-1 · 3 · 4, FR-2 범위 · 지역) · `FE-REQ-046`(FR-1 · 2 · 4~8, FR-2 정정 — 이름 표는 `@repo/core`) — 다섯 다 in-progress(2단계 남음). 파일만 걸침 `FC-REQ-005` · `007` · `016` · `017` · `020` · `SRV-REQ-008` · `025` · `037` · `040` · `DB-REQ-029` · `033` · `BFF-REQ-037` · `040` · `FE-REQ-008` · `010` · `029` · `038` · `041` · `047`(이력만). 규칙 `salt-forecast/.claude/rules/security-sources.md` §1 두 행 · `db-contract.md`(읽는 쪽에 `market` · 사건 표 키 · 뷰 둘). `FEATURE-008` FR-69 · 71 · `FEATURE-011` · `FEATURE-006` FR-65. 루트 3종 `F008-slice24-kr-market-events`(in-progress) |
| 2026-11-02 | **F011 국내 탭 요약 띠 구현(DB · 서버 · BFF · FE).** `DB-REQ-035`(done — FR-2 보존 정정 · FR-5 지수 열 추가) · `SRV-REQ-042`(in-progress → **done 같은 날** — FR-3 원/달러는 범위에서 뺌 · FR-4 코드 변경 없음 · FR-8 쿼리 수 정정) · `BFF-REQ-044`(done — FR-1 정정) · `FE-REQ-050`(done — FR-8 일정 줄 제거 추가). 정정: `FE-REQ-041` FR-31 · `FE-REQ-046` FR-5 · FEATURE-006 FR-65 · FEATURE-011 FR-48. 파일만 걸침: `SRV-REQ-040` · `008` · `036` · `041` · `DB-REQ-033` · `036` · `FC-REQ-020` · `BFF-REQ-040` · `043` · `FE-REQ-010` · `012` · `026` · `037` · `040` · `042` · `008` · `029`. 규칙 `fsd-widgets.md` · `layered-architecture.md` market-board 행 |
| 2026-11-02 | **F011 국내 탭 요약 띠 후속** — `d57f10fb` fix(fe): 1379px 이하 요약 띠 항목 열이 페이지 밖으로 145px 넘치던 기존 결함 · 상자 숨김 때문에 1280 폭에서 국내 일정이 사라진 퇴행 고침(`FE-REQ-037` FR-7 정정 · `FE-REQ-050` FR-9). FEATURE-008 이력(`FE-REQ-046` FR-5 정정) |
| 2026-11-02 | **F011 국내 탭 요약 띠 done** — 원/달러 칸을 범위에서 뺌. `SRV-REQ-042` · 루트 슬라이스 done 으로. 슬라이스 4 체크리스트의 "휴장일 TR 권한(실전 키)" 행도 정정(이미 KRX 공시 표로 닫힘) |
| 2026-11-02 | **돈 관리 앱 F0 — `FE-REQ-052` done(FE).** zone 앱 5(도메인 4 빈 골격) · 레지스트리 `registry.json` · `hostedIn` · 셸 rewrites 생성(`fallback`) · lint/훅 도메인 축 · `web-tax` 삭제(`ADR-002` §5 닫음). 기존 REQ: `FE-REQ-007`(본문 세금 zone 행 그 자리 정정) · `008` · `009`(도메인 축) · `035` · `044`(파일만 걸침) · `053` · `056`(`hostedIn` 전환 몫 추가). §2 지도 · §4-1 3a · §7 상태표 · 슬라이스 단락. 규칙 `microfrontend.md` §0 · `layered-architecture.md` §1 · §3 · §4(도메인 패키지 열) · §8 · `fsd-pages.md` · `performance-frontend.md` · 스킬 2 · 루트 · 영역 `CLAUDE.md` |
| 2026-11-02 | **돈 관리 앱 F1 — `FE-REQ-053` done · `FE-REQ-055` · `BFF-REQ-046` in-progress.** 투자 zone 분리(369 R100 · 되돌리기 지점 `b00b0cea`) · `@repo/web-shared`(shared + 공용 레이아웃) · 홈 카드 계약 · `/coach/settings`. 기존 결함 7 수정(`/search` 수화 · 코치 프로필 경합 500 · 시세 갱신 연결 풀 점유 · 글꼴 404 · 타일 변동률 잘림 · 로그인 상태 `/` 깜빡임 · 서버 시간 초과 500 → 504) · 오류 코드 잡기 2곳 걷음. 주인 REQ 40곳 · FEATURE 8 · 규칙(FE 10 · BFF 1 · 서버 1). 루트 `MONEY-F1-invest-zone-home-cards-slice.md` |
| 2026-11-03 | **돈 관리 앱 F2 — `FE-REQ-054` in-progress(FE).** `@repo/ui` `AppNavigation`(이름 결정) · 탭 한 벌 `@repo/core/navigation` · zone 공용 레이아웃 연결 · prerender · 문서 간 전환 · `@repo/config-next` · 계측 · 도메인 색 토큰. 탭 = 왼쪽 레일 + 면 글리프(뒤 기준 레일 실측). 기존 결함 1(로그인 화면 비침 — `FE-REQ-011` · `013`). 정정: `ADR-005` 규칙 6 · `FEATURE-015` FR-8 · `FE-REQ-047` FR-1 · `RN-REQ-032` FR-2 · 규칙 6(`microfrontend` · `screen-desktop` · `fsd-pages` · `rn-architecture` · `screen-mobile` · `layered-architecture`). §2 지도 · §4-1 3a · §7 상태표 · 슬라이스 단락 |
| 2026-11-03 | **F2 미검증 닫기** — 운영 빌드 prerender 적중 10/10(이동 중앙 0~1ms · 미적중 101 · 145ms) · 전환 녹화 354프레임 깜빡임 0 · 공용 청크 재다운로드 실측 5개 · 117 KB · **결함 1**: prerender 도착이 계측에서 빠짐(`168b0c65`). 저축 아이콘 동전(W)(`423e3e9e`) |
| 2026-11-03 | **F2 공용 청크 캐시 공유** — `ADR-005` 규칙 7 개정(assetPrefix 는 dev 만 zone 별 · 운영 빌드 공용 `/_next`) · `scripts/merge-zone-static.mjs`(`pnpm static:merge`, 충돌 0) · `OPS-001` FR-12 신설. 실측 같은 청크 5개 캐시 · 네트워크 0(전 117 KB). BREAKING `5c7218e9` |
| 2026-11-03 | **돈 관리 앱 F2 — `FE-REQ-054` done**(수용 기준 5/5) · 루트 슬라이스 done 으로. 넘긴 것 `OPS-001` FR-9 · FR-12. 커밋 대조(REQ × 해시) 빈칸 0 · 최종 번들 +2.7~+9.3 KB · `ops/salt.sh` 주석(`OPS-002`) |
| 2026-11-03 | **F2 퇴행 수정** — **퇴행 수정** `6ddcb284` — 내비 틀이 768 미만에서도 화면 높이를 잡아 일반 브라우저 390 에서 좁은 화면 안내가 844px 아래(빈 한 화면 뒤)에서 시작했다 → 0. 앱 웹뷰 태블릿(820)의 숨은 하단 탭 여백 56px → 0(일반 820 은 56 유지) |
| 2026-11-03 | **F2 코드 리뷰** — 9건 수정(`378d8a1c`) · 1건 해당 없음(리프레시 토큰 비회전). 퇴행 1(`6ddcb284`). 번들 최종 +2.7~+9.3 KB |
| 2026-11-03 | **F2 브라우저 · 접근성 마감** — 운영 빌드 3 브라우저 · 키보드 · axe. 레일 라벨 대비 2.92 → 6.45(`d80a7ac8`). 기존 결함 1(프로필 이메일 2.18:1) → `FE-REQ-047` |
| 2026-11-03 | **돈 관리 앱 S0 — `SRV-REQ-043` · `SRV-REQ-044` · `DB-REQ-036` · `BFF-REQ-045` in-progress**(서버 · BFF · DB). `salt-platform/` 첫 판 · 빈 서비스 `ping` 종단 · 서비스별 계정 스크립트 · 주인 표 41(42 정정) · 경계 참조 10(예측 추적 종목 읽기에 export 뷰가 없던 빈칸 B9) · BFF 라우팅 스위치. 규칙 `kotlin-platform.md` · `msa-services.md` · `backend-integration.md` 를 실제 구조로. 다음 S1 + F3 |
| 2026-11-03 | **S0 코드 리뷰 · 미검증 닫기** — 리뷰 10건 수정(`405e5683` · `cc184c3a`) · Resilience4j 기본값 · 데드레터 · 포기 이벤트 지표 · Postgres 17 · Compose BFF · Jaeger(한 추적 span 9) · 계정 되돌리기 왕복 · 기존 결함(BFF 빌드가 전역 tsc). ~~로컬 운영 DB 적용만 사용자 실행(권한 확인)~~ **같은 날 적용** |
| 2026-11-03 | **S0 done** — `SRV-REQ-043` done · 루트 슬라이스 done 으로(`requirements/specs/done/MONEY-S0-platform-slice.md`). 044 · `DB-REQ-036` · `BFF-REQ-045` 는 다음 단계 FR 로 in-progress. 상태표 행 4 · REQ × 커밋 대조 |
| 2026-11-03 | **S1a + F3a — `SRV-REQ-045` · `DB-REQ-037` · `BFF-REQ-047` · `FE-REQ-056` in-progress**(`feat/srv-req-045-s1-savings`, 커밋 `e83f7f80` · `1ec3b0c6` · `3e5e0d42` · `c60f5bfb` · `8d05a006` · `b1c8ad67`). 루트 `MONEY-S1a-savings-calculator-slice.md` · 체크리스트 · 회고. 상태표 행 3. 걸린 기존 REQ 17 기록. 규칙: `msa-services.md`(저축 단계 · 은퇴 조건) · `kotlin-platform.md`(numeric forcedType) · `microfrontend.md` §0 저축 행 닫음 · `fsd-pages.md` · `layered-architecture.md` · `bff-architecture.md` §7 · CLAUDE.md 셋 |
| 2026-11-03 | S1a 미검증 닫기 — `BFF-REQ-047` 수용 기준 2/2(`2c998117` 구간 실패 → `degraded`) · 셸 3010 경유 · 웹뷰 390 실측(결함 1 `b0768194`) · 코드 리뷰(high). 남은 것: platform launchd · `FE-REQ-056` FR-13(`FE-REQ-013`) |
| 2026-11-03 | S1a 코드 리뷰(high) 10건 전부 수정 `c82be47c` — 구간은 늘 지금 기준 재계산(발행은 채점 보관용) 외 9. 남은 것: platform launchd · `FE-REQ-056` FR-13(`FE-REQ-013`) |
| 2026-11-03 | S1a 남은 것 닫기 — platform launchd 상시(`9265c0b4`, 데스크탑 폴더 멈춤 해결) · 옛 Express goals 삭제(`d69c310e`, 남은 호출 0 확인 · 덤프). 남은 것: 로컬 DB drop 적용(사용자 `npx prisma migrate deploy` — 권한) · `FE-REQ-056` FR-13(`FE-REQ-013` FR-80 쿠키 세션) |
| 2026-11-03 | 로컬 DB 옛 goals 표 drop 적용. S1a 남은 것: `FE-REQ-056` FR-13(`FE-REQ-013` FR-80 쿠키 세션) |
| 2026-11-03 | `FE-REQ-013` FR-80 1단계(쿠키 세션) · `FE-REQ-056` FR-13 done `0ef25f6b` — 저축 첫 숫자 서버 렌더. 남은 것: FR-80 2단계(저장소 토큰 제거 · BFF 쿠키 → Authorization) |
| 2026-11-03 | **S1a done** — 루트 슬라이스 done 으로(`requirements/specs/done/MONEY-S1a-savings-calculator-slice.md`). 4 REQ 는 S1b 몫이 남아 in-progress. 다음 칸: S1b 또는 `FE-REQ-013` FR-80 2단계 |
| 2026-11-03 | **S1b + F3b 구현** — `SRV-REQ-045` FR-7 · 11 · 12 done · 16 부분 · `DB-REQ-037` FR-5 · 6 · 7(6 · 7 은 표 없이 — 정정) · `BFF-REQ-047` FR-3 · 4 · `FE-REQ-056` FR-4 · 6 · 8 · 9 · 10 done(`feat/srv-req-045-s1b-savings-fun`, 커밋 `9a435627` · `f4deeee6` · `84871e70` · `6ad345fc` · 리뷰 `34815177` · `ca1fcb11` · `5171d03d` · `88ede7aa`). `@repo/ui` `ProgressScene`(`FE-REQ-044` P-24) · `motion.md` 한 줄 · feature 셋 레지스트리. 4 REQ in-progress 유지(오늘 돈 · 제도 · 공동 · 가계부 구독 · 채점) |
| 2026-11-03 | S1b 미검증 닫기 — 셸 3010 경유 13단계 · `/api/session` 404 셸 경유엔 없음 · `item_unit` 실행 계획(1만 8천 행 · 인덱스 · 롤백). 결함 1(비상시 0% 이자 8원) `4fda31db` · `73973f79` · `cd3bc574`. S1b 미검증 0 |
| 2026-11-03 | S1b 대출 칸 재설계 — 리뷰(high, `4fda31db..`) 8건 → `af797be0` · `96378139` · `9f74c874`(총액을 n 달에 나눔 · 1개월 금액 하나 · 나눌 수 없으면 대출 칸만). 화면 5경우 실측 |
| 2026-11-03 | S1b 리뷰(high, 3차 `af797be0..9f74c874`) 7건 중 6건 수정 — `44bc6a70` 이자 한 번 반올림 · `loanReason` · 가정 키를 도메인에서 파생 · `Loan` 분기 하나~~(총액 반올림은 유지: 원금 1000.5원 테스트)~~ **→ 4차 `4a70e515` 에서 소수 원금은 입구에서 거절로 바뀜** · `520b4d8f` BFF 대출 없음 응답 테스트 · `6f90828c` 화면 중립 대체 문구 · `023dc515` 규칙 `kotlin-platform.md` §3 예외(원 단위로 내는 계획 금액) 한 줄. ~~1건(총액 반올림 무의미)은 사실이 아님 — 원금이 원 단위가 아닐 수 있다~~ **→ 4차에서 소수 원금을 거절해 그 근거는 없어졌다(총액 반올림은 "총액에서 한 번" 규칙으로 남는다)** |
| 2026-11-03 | S1b 리뷰(high, 4차 `9f74c874..023dc515`) 9건 — `4a70e515` 반올림은 총액에서 한 번(3차 수정이 X.5원 꼬리 오차를 되살려 1원 모자람 — jshell 재현 · 변이 시험으로 경계 테스트 확인) · 소수 원금 `EMERGENCY_AMOUNT_INVALID` · `loanReason` 저장 + init 배타 검사 · 분할 결정 한 곳 · `d4f948a4` 화면 대체 문구 두 곳 `||`. 문서 낡은 문장(FR-12 "상환 원 단위 올림") 정정 |
| 2026-11-03 | S1b 리뷰(high, 5차 `023dc515..d4f948a4`) 10건 — `938bac10` 원 단위 아님 코드 분리(`EMERGENCY_AMOUNT_NOT_WHOLE`) · 꺼내기 100년 못 닿음 `not_reachable`(옛 slow_side_open 오표시) · 60자리 계산 · 30자리 꼬리 정리 · 생성자 private + Withdraw 배타 검사 · 꼬리 0 허용 테스트 · `0e8c0f05` 원 단위 입력(점 뒤 버림 — 점만 지우면 1000.5 가 10,005, 실측) · 대체 문구 헬퍼 · `11e1e60c` 규칙 한 줄(꼬리 정리는 금액 반올림 아님) |
| 2026-11-03 | S1b 리뷰(high, 6차 `d4f948a4..11e1e60c`) 9건 — `2207c02b` 다 찬 목표 꺼내기 이동 0("1개월 늦어져요" 결함) · 늦은 쪽이 없는 이유를 구간(S1a `ProjectionEngine`)도 0 이면 slow_side_open · 아니면 not_reachable · 놓친 달도 100년 못 닿으면 not_reachable · 배타 검사 require · data class 유지(copy private) · `6395cf82` BFF 이유 주석 · `e0a0961b` 금액 칸 점 든 입력 무시(점 뒤 버리기 = 12.,345 → 12 손실) · `labelOr` 자기 키만. 반올림 1건은 유한 정밀도의 한계라 주석으로(정확한 X.5 를 맞히는 쪽) |
| 2026-11-03 | S1b 리뷰(high, 7차 `11e1e60c..e0a0961b`) 10건 — **`531fdf35` 이벤트 계약 `savings.ProjectionIssued` reason 에 `not_reachable`**(6차가 더한 값을 계약이 막아 그런 목표의 적립 · 확정 · 만들기가 500 이었다 — 종단 테스트 + 변이 시험) · `fba0e7c9` 놓친 달 실패는 그 칸만 degraded · 배타 검사 check 통일 · KDoc · `68f6ac41` 키 조회 헬퍼 `labelOr` 를 entities 로(전 조회처) · not_reachable 중립 문구 · 전각 소수점 거절 · 거절 안내 · 놓친 달 degraded 문구 |
| 2026-11-03 | S1b 리뷰(high, 8차 `e0a0961b..68f6ac41`) 9건 — `cdeb5f7c` 공용 `readAmountInput`(허용 목록 · NFKC) · `useAmountInputGuard` · `labelOr` 를 web-shared 로(hasOwn → hasOwnProperty.call, iOS 15.0~15.3) · `ac23eaaf` 저축 금액 칸 전부 + 안내 · 남은 키 조회 · `5640ae7f` 놓친 달 실패 로그(System.Logger) · 응답 degraded 반영 · 종단 쿼리 카운터가 릴레이 문장 제외(타이밍 3 → 6 플레이키) |
| 2026-11-03 | S1b 리뷰(high, 9차 `68f6ac41..5640ae7f`) 10건 — 표 먼저: `641a11db` core `readNumberText`(원 · 소수 · 개수) 허용표 테스트 40(공백 · 위첨자 · 원문자 · 쉼표 소수 · 개월 1.5 · ₩/원 붙여넣기) · `92b0e947` 칸 종류별 안내 · 제출 때 안내 초기화 · 개월 칸 · `b10c9a74` 상세 degraded 는 응답 최상위(goal 칸은 목록과 같은 모양) · 카운터는 요청 스레드만. 투자 칸 1건은 범위 밖(동결) |
| 2026-11-03 | S1b 리뷰(high, 10차 `5640ae7f..b10c9a74`) 9건 + — `bd571eae` core `price` 규칙 · `groupDigits` 한 곳(2^53 넘어도 끝자리 그대로) · 끝 % 공백/전각 · `d21bd5c1` 가드 칸별 안내 · `c786ab91` 저축 칸 이름 · 상한 때 안내 지움 · **`7d22f6a1` 투자 금액 칸 4곳도 같은 규칙** · `38823672` 상세 부분 실패 단위 테스트(application 첫 테스트) · 카운터는 헤더 요청만. 쉼표 위치 1건은 지우기 중 정상적으로 생겨 받는다(주석) |
| 2026-11-03 | S1b 리뷰(high, 11차 `b10c9a74..38823672`) 10건 — 원인: 안내만 쥐던 가드라 값을 바꾸는 길(칩 · 현재가 · 숨김 · 비우기)마다 손으로 지워야 했다. `5afe2476` core 길이 상한(정수 15 · 소수 8 — 보이는 값 = 보내는 값) · `numberToInputText`(1.2e-7 → "1.27" 경로 닫음, 테스트 75) · `5fd864d1` **`useNumberFields`(값과 안내 한 덩어리, BREAKING: 가드 제거)** · `e8fe98fe` 저축 6폼 · `2bcea756` 투자 3폼(칩 · 현재가 · 저장된 소수 예산) · `97c839f3` degraded 이유 한 곳 · 테스트 필터 순서. 화면에서 리뷰 사례 전부 재현 확인 |
| 2026-11-03 | **S1b 슬라이스 done** — `MONEY-S1b-savings-fun-slice.md` → `done/`. 영역 REQ(`SRV-REQ-045` · `DB-REQ-037` · `BFF-REQ-047` · `FE-REQ-056`)는 남은 FR(제도 FR-13 · 공동 FR-14 · 오늘 돈 · 채점) 때문에 in-progress. 다음: 가계부 S1 또는 FE-013 2단계 |
| 2026-11-04 | 가계부 S1a + F4a — `SRV-REQ-046` · `DB-REQ-038` · `BFF-REQ-048` · `FE-REQ-057` to-do → in-progress. 루트 `MONEY-S1-household-entry-slice.md` · 커밋 `a16356f6` · `63146ddf` · `b162ac6f` · `df45ae7d` · `2d4db66c` · 리뷰 반영 `85512af5` · `b147221e`. 리뷰(high)는 1회만 돌리고 실제 오동작 6건만 반영(사용자: 높은 단계 리뷰 반복은 독) |
| 2026-11-04 | 가계부 S1a 확인 닫기 — 백테스트가 착지 구간 결함을 찾아 고침(`5e5894dd` · 36개월 67.9 → 82.1%) · 예산 모으기 몫 결함 `acbdf825` · EXPLAIN · 쿼리 수 · 실화면 2차. `SRV-REQ-046` 수용 4/4 · 미검증 0(남은 행은 S1b · 채점 · RN 몫) |
| 2026-11-04 | **가계부 S1a 슬라이스 done** — `MONEY-S1-household-entry-slice.md` → `done/`. 영역 REQ(`SRV-REQ-046` · `DB-REQ-038` · `BFF-REQ-048` · `FE-REQ-057`)는 남은 FR(S1b) 때문에 in-progress. 다음 칸 가계부 S1b 또는 `FE-REQ-013` FR-80 2단계 |
| 2026-11-04 | 디자인 REQ 갱신 — `FE-REQ-047` 개정 · `048` 정정 · `049` 재확인 · 새 `FE-REQ-060`(돈 관리 화면, 데스크톱/모바일 별도) · `061`(좁은 화면 안내) · `062`(화면 움직임). 근거: 기준 공개 화면 재측정 · 공개 디자인 시스템 문서 · 우리 1440 실화면 · 대비 계산(실측 2단 .61 도 4.5 미달 → .64) |
| 2026-11-04 | 디자인 결정 — 다음 칸을 디자인으로 당김(D1 로고 + 틀 → D2 상세 → D3 돈 관리 → D4 홈 + 좁은 화면 안내, 움직임은 단계마다) · 좁은 화면 PC 그림 = 우리 화면 녹화 영상(`motion.md` 예외) · 호버 토큰 0.2s 신설 |
| 2026-11-04 | **`FE-REQ-051` 로고 done** — 소금 물방울 · 은회색(입체 + 단색) · "Salt" · 머리 로고 · zone 5 파비콘(`25f182f6`). 같은 날 디자인 당김(D1~D4) 취소 — §4-1 순위 5 · `DESIGN-desktop-redesign-plan.md` 정정. 파일만 걸친 `FE-REQ-054` · `007` · `005` · `044` · `RN-REQ-001` 기록. 루트 `F000-brand-logo-slice.md` |
| 2026-11-04 | **done 전 검사(`DEV-001`) — `F000-done-guardrails-slice.md` done.** 되풀이된 누락을 기계가 센다(`scripts/check-done.mjs` — 주인 REQ 문서 · 루트 슬라이스 · 마스터 인덱스 · 규칙 200줄 · 외부 서비스 이름) · 서버 lint 가 DB 오류 코드 분기를 막는다 · 사람 몫은 `.claude/rules/done-checklist.md`. **코드 리뷰 스킬은 쓰지 않는다** |
| 2026-11-04 | **가계부 S1b + F4b done** — `SRV-REQ-046` FR-5 · 9 · 10 · `DB-REQ-038` FR-4 · 7 · 12 · `BFF-REQ-048` FR-3 · 4 일부 · `FE-REQ-057` FR-4 · 7 일부. 루트 `MONEY-S1b-household-month-slice.md` → `done/` · 커밋 `a4b3936b`(구조 — 분류 칩 내림) · `a32d349e`(서버 · DB) · `c3b799fd`(BFF) · `d31bff89`(FE). 영역 REQ 넷 in-progress(S1c). 다음 칸 가계부 S1c 또는 `FE-REQ-013` FR-80 2단계 |
| 2026-11-04 | 가계부 S1b 확인 단계 — 확인 카드 결함 1 고침(`d91cb8db`) · BFF 스위치 테스트의 늘 실패하던 추적 ID 케이스 원인(테스트가 모듈 두 벌 로드) 고침(`15177092`, `BFF-REQ-045`). BFF 362/362 |
| 2026-11-04 | **가계부 S1e + F4e done** — `SRV-REQ-046` FR-12 · FR-21(전부) · `DB-REQ-038` FR-15 · 16 신설 · `BFF-REQ-048` FR-3 · 4 · `FE-REQ-057` FR-11 신설 · `SRV-REQ-044` FR-4(`FixedCostIncreased`). 루트 `MONEY-S1e-household-fixed-cost-slice.md`. 낡은 "S1e" 포인터(사람 장부 · 리볼빙 · 통장 쪼개기 · 사용자 분류 · 이야기 카드) → S1f 정정 |
| 2026-11-04 | **가계부 S1d + F4d done** — `SRV-REQ-046` FR-19 · FR-16 챌린지 스티커 · `DB-REQ-038` FR-10 · 11(`challenge_day`) · 수용 기준 2 · `BFF-REQ-048` FR-3 · 4(보태기 순서) · `FE-REQ-057` FR-9 챌린지 · 저축 `SRV-REQ-045` FR-17 일부 · `DB-REQ-037` FR-2(`source_ref`) · `FE-REQ-056` 표시. 루트 `MONEY-S1d-household-challenge-slice.md` → `done/` · 커밋 `8d0e2723`(서버 · DB) · `22b71577`(BFF) · `23d44bb6`(FE) · `7eb8004d`(주석). 규칙 `bff-architecture.md` §5 · `msa-services.md` §5 에 "두 서비스 쓰기" 한 줄. 영역 REQ 넷 in-progress(S1e). 다음 칸 가계부 S1e 또는 `FE-REQ-013` FR-80 2단계 |
| 2026-11-04 | **가계부 S1c + F4c done** — `SRV-REQ-046` FR-13 · 15 · 16 · `DB-REQ-038` FR-6 · 11 · FR-14 신설 · `BFF-REQ-048` FR-3 · 4 일부 · `FE-REQ-057` FR-8 · 9 일부. 루트 `MONEY-S1c-household-mirror-slice.md` → `done/` · 커밋 `dd330297`(서버 · DB) · `53d91b5c`(BFF) · `f0c8793d`(FE). 영역 REQ 넷 in-progress(S1d). 다음 칸 가계부 S1d 또는 `FE-REQ-013` FR-80 2단계 |
| 2026-11-05 | **가계부 S1f + F4f done** — `SRV-REQ-046` FR-22 신설 · FR-7 `account_split` · `DB-REQ-038` FR-17 신설 · FR-2 정정 · FR-3 · `BFF-REQ-048` FR-3 · 4 · `FE-REQ-057` FR-12 신설 · FR-6 · `SRV-REQ-044`(`ExpenseRecorded.category` 꼴) · `FE-REQ-009` 레지스트리 · `FE-REQ-013` 번들. 루트 `MONEY-S1f-household-categories-accounts-slice.md`. 낡은 "S1f" 포인터(사람 장부 · 이야기 카드 · 리볼빙) → S1g 정정 |
| 2026-11-05 | 가계부 S1f 확인 단계 — 화면 결함 3 고침(`6b1aa765` — 소득 초과 까닭 문장 · 지우기 실패 문장 · 영역 이름 이중) · 최종 HEAD 서버 · 프론트 전체 재검증 · route 로딩 · 실패 · 접근성 트리 · 한계 2 를 범위 밖에 기록(보관한 분류 봉투 · 고정비 후보) |
| 2026-11-05 | 가계부 S1f 한계 둘 닫음 — 지운 분류 봉투는 다시 저장된다(`a45d4cd5`) · 지운 분류 고정비 후보는 분류를 골라 매달 적기로(`65cc66ad`) |
| 2026-11-05 | **가계부 S1g + F4g done** — `SRV-REQ-046` FR-20 · `DB-REQ-038` FR-18 신설 · `BFF-REQ-048` FR-4(~~전부 닫힘~~ **정정 2026-11-05** 사람 장부 경로는 S1h) · `FE-REQ-057` FR-9 이야기 카드 · `FE-REQ-009` 레지스트리 · `FE-REQ-010` 경로 · `FE-REQ-013` 번들 · `RN-REQ-034` 변경 없음. 루트 `MONEY-S1g-household-story-slice.md`. 낡은 "S1g" 포인터(사람 장부 · 리볼빙) → S1h 정정 · 규칙 `canvas.md` 내보내기 한 줄 |
| 2026-11-05 | 가계부 S1g 확인 단계 — 공유 시트 거절 · 실패 → 저장(`eb9dc877`) · 저장 주소 다음 틱 · `BFF-REQ-048` "FR-4 전부 닫힘" 정정(사람 장부 경로 · 리볼빙 칸 S1h) · 실화면 · 프론트 전체 재검증 |
| 2026-11-05 | **가계부 S1h + F4h done** — `SRV-REQ-046` FR-10 · 14 · `DB-REQ-038` FR-5 정정 · 9 · FR-19 신설 · `BFF-REQ-048` FR-3 · 4(전부 닫힘) · `FE-REQ-057` FR-7 리볼빙 · FR-8 사람 장부 · `FE-REQ-009` 레지스트리 · `FE-REQ-010` 경로 · `FE-REQ-013` 번들 · `RN-REQ-034` 변경 없음 · FEATURE-013 FR-10 · 14 · 기능 맵 가계부 행. 루트 `MONEY-S1h-household-revolving-people-slice.md` |
| 2026-11-05 | 가계부 S1h 확인 단계 — 사람 장부 줄 버튼 이름에 대상(`57121a0c`) · UI 고치기 · 지우기 · 새 명세서 · 서버 HTML · 접근성 트리 · Swagger 실화면 |
| 2026-11-05 | **F000 쿠키 세션 2단계 done** — `FE-REQ-013` FR-80(토큰 httpOnly 쿠키뿐 · 같은 origin BFF · Route Handler 셋 · 웹소켓 재연결) · `BFF-REQ-009` FR-54 신설 · `OPS-001` FR-13 · `FE-REQ-008` §6-4 · `FE-REQ-011` FR-53 · `FE-REQ-028` FR-80 닫힘 · 머리 메뉴 결함(`99efcd15`, `FE-REQ-054`) · 후속 FR-81 · 82 등록. 루트 `requirements/specs/done/F000-cookie-session-slice.md` |
| 2026-11-05 | **금융 팁 S2a + F5a done** — `SRV-REQ-047` · `DB-REQ-039`(FR-8 `user_signal` 신설 · FR-3 트리거로 정정) · `BFF-REQ-049` · `FE-REQ-058` in-progress · `SRV-REQ-044` 첫 서비스 간 구독 · `content.PolicyParamChanged` · lint `@repo/fsd/no-client-enum-export`(`DEV-001`). 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md` |
| 2026-11-05 | 금융 팁 S2a 확인 2회차 — 새 요소 대비 3곳 고침 · 콘솔 0 · `check-done.mjs` 가 sh · json · yml 주인도 센다(`DEV-001`) · lint 패키지 README · 비코드 주인(FE-035 · OPS-002 · DB-038 · FE-044) · FEATURE-000 · 007 · 015 이력 |
| 2026-11-05 | **금융 팁 S2b done** — `SRV-REQ-047` FR-7 줄 diff · FR-8 퀴즈 · `DB-REQ-039` FR-6 `quiz_answer` · `body_lines` · `BFF-REQ-049` FR-6 신설 · `FE-REQ-058` FR-4 · 5. S2b 남은 셋 중 내 숫자 · 나머지 트리거 **S2d 신설**, 홈 카드 S3. 확인 2회차: S2a 문서 · 계약 설명 · 가계부 어댑터 주석의 "S2b" 정정(`SRV-REQ-046` · `DB-REQ-038` 주인) · §8 이 행 · RN 변경 없음 |
| 2026-11-05 | 금융 팁 S2b 확인 2회차 — 결함 하나: 공개 글에서 만료된 세션이 로그인으로 보냈다 → `@repo/core/auth` `isPublicPath` 하나(`cf93acb1`, 주인 `FE-REQ-007` · `011` · `013` · `054`). 낡은 "S2b" 정정(`a1938bb2`) |
| 2026-11-05 | 금융 팁 S2b 확인 3회차 — 모음 화면 만료 세션 → 로그아웃 안내 · `/tips` 에 모음 진입점(`fd88af11`) · FEATURE-014 본문 표(Trace Matrix · 영향 · 수용 기준) 정정 |
| 2026-11-05 | **금융 팁 S2d done** — `SRV-REQ-047` FR-6 내 숫자 · FR-4 고정비 증가(주거) · `BFF-REQ-049` FR-7 신설 · `FE-REQ-058` FR-3 · `DB-REQ-039` 변경 없음 · 짝 `SRV-REQ-044` · `046` · `DB-REQ-038` · `FE-REQ-009` · RN 변경 없음(`RN-REQ-035`). 미룬 칸 이름 S2d 레포 전체 정정 |
| 2026-11-05 | 금융 팁 S2d 확인 2회차 — 결함 둘(없는 날짜 500 · 빈 사용자 머리 문구) · 빠졌던 `test:layer-check` · zone 빌드 · 새 소비자 기록(`SRV-REQ-045` · `046` · FEATURE-012) · 규칙 "남의 값으로 계산하는 읽기 = BFF 순서"(`msa-services.md` · `bff-architecture.md`) · 상시 dev zone `.next` 덮어쓰기 복구 |
| 2026-11-06 | **서버 S2c done** — `SRV-REQ-048` FR-5 · `DB-REQ-040` FR-3(주인 정정) · `DB-REQ-036` notification 이동 · `SRV-REQ-044` 새 이벤트 `coach.DecisionChanged`(첫 Express 발행) · `BFF-REQ-046` FR-8 · `FE-REQ-055` FR-6 · 짝 `SRV-REQ-008` · `009` · `042` · `043` · `045` · `049` · `DB-REQ-017` · `BFF-REQ-007` · `045` · `FE-REQ-053` · RN 변경 없음(`RN-REQ-035` FR-4 푸시는 앱 착수 때) |
| 2026-11-06 | 서버 S2c 확인 2회차 — 결함 넷(국내 종목 코드가 금액 관문에 · `enabled` 숫자 → 참 · Express 쓰기 실패가 코치 생성을 막음 · 새 칸 대비) · 빠졌던 FE 테스트 · axe · 큐 확인 · FEATURE-015 FR-4 · `OPS-001` FR-14 · `SRV-REQ-043` 관찰 |
| 2026-11-06 | **서버 S3a done** — `SRV-REQ-048` FR-1 · 2 · `DB-REQ-040` FR-2(FR-1 정정) · `BFF-REQ-046` FR-4 · 5 · 6 · `FE-REQ-055` FR-2 · 4 · 짝 `SRV-REQ-008` · `009` · `040` · `042` · `043` · `044` · `045` · `DB-REQ-036` · `BFF-REQ-007` · `008` · `045` · `FE-REQ-009` · `010` · `013` · `044` · `053` · `OPS-002`. 옛 3스텝 계약을 적은 문서 25곳(F000 · F005 · F006 · F007 · 영역 REQ) 본문 그 자리 정정. 루트 `MONEY-S3a-identity-shell-slice.md` |
| 2026-11-06 | 서버 S3a 확인 2회차 — 결함 1(만료 세션으로 연 `/onboarding` 이 "불러오는 중"에 머묾 — `FE-REQ-055` · `010`) · Kotlin 전체 재검증 · 실패 경로 넷 · 만료 세션 셋 · springdoc |
| 2026-11-06 | **F016 기획**(`docs/why-moved-requirements`) — 딥리서치 `2026-11-06-why-moved.md` · `ADR-009`(설명의 선 — 숫자 분해 → 같은 날 사실 → 근거 인용 한 줄 · 원인 단정 0) · `FEATURE-016` · `SRV-REQ-051` · `052` · `DB-REQ-041` · `FC-REQ-027` · `BFF-REQ-051` · `FE-REQ-063` · 전 영역 계획 `F016-why-moved-global-plan.md`. 10-30 "사후 원인 붙이기 금지"(`FEATURE-008` 이력 · F008 슬라이스 24 판단 1)를 조건부로 뒤집는 제안 — 옛 문장 그 자리 정정 |
| 2026-11-06 | F016: 10-30 사후 원인 금지 뒤집기 · AI 한 줄 문턱 없이 켬 · ~~업비트 공지 사용~~ 업비트 공지 안 씀(곧이어 정정) · 법무 범위 밖. `ADR-009` 채택 |
| 2026-11-06 | **F016 단계 A done** — `SRV-REQ-051` FR-2 · 3(추정) · 6 · `DB-REQ-041` FR-2 · 3 · 6 · `BFF-REQ-051` FR-2(정정 — 응답 칸) · 5 · `FE-REQ-063` FR-2 · 3 · 짝 `SRV-REQ-008` · `040` · `042` · `DB-REQ-033` · `FC-REQ-020` · `BFF-REQ-040` · `044` · `FE-REQ-037` · `041`. 전 영역 계획 in-progress. 루트 `F016-A-market-status-tags-slice.md` |
| 2026-11-06 | **F016 단계 B done** — `SRV-REQ-051` FR-1(정정 — 시장 전체 한 번) · 4 · 5 부분(프로그램) · 12 · `DB-REQ-041` FR-1 · 4 · 5 부분 · `BFF-REQ-051` FR-3 · 4(정정) · `FE-REQ-063` FR-4 · 5 · `FEATURE-016` FR-9 · 10 부분. 루트 `F016-B-kr-news-flows-slice.md` |
| 2026-11-06 | F016 단계 A 확인 2회차 — 결함 1(시세 표 행 칩이 가격 열을 밀어냄 — `FE-REQ-063` · `041`) 표 간결 모드로 고침 · 넘침 1024~1600 · 실패 · 비소유자 · 만료 세션 · 상세 시장 거르기 테스트 |
| 2026-11-09 | **F016 단계 C done** — `FC-REQ-027` FR-1~3(to-do → in-progress) · `SRV-REQ-051` FR-7~10(FR-8 · 10 정정) · `DB-REQ-041`(FR-7 정정) · `BFF-REQ-051` FR-1 부분 · 7 · `FE-REQ-063` FR-1(①②) · 6 · `FEATURE-016` FR-1 · 2 · 3 부분 · 8 부분 · 짝 `SRV-REQ-008` · `009` · `040` · `042` · `DB-REQ-033` · `FC-REQ-005` · `007` · `010` · `016` · `020` · `BFF-REQ-035` · `040` · `FE-REQ-010` · `012` · `026` · `041` · `050`(요약 띠 1440 잘림). 루트 `F016-C-move-split-facts-slice.md` |
| 2026-11-09 | **FE-065 뉴스 행 · 상세 모달 done** — `FE-REQ-065`(to-do → in-progress, FR-8 남음) · 짝 `SRV-REQ-051` · `BFF-REQ-051` · `FE-REQ-063` · `044` · `FEATURE-016` FR-9. 사용자 요청(실측 · 본문 0). 루트 `FE-065-news-row-modal-slice.md` |
| 2026-11-09 | **검색 모달 · 머리 내비 기획**(`docs/search-modal-header-nav`) — 참고 국내 증권 앱 웹 실측 `2026-11-09-search-modal-header-nav.md` · `FE-REQ-066`(검색 모달 — 최근 검색 · 거래대금 상위 · 키보드) · `FE-REQ-067`(머리 내비). 결정 대기 D1(투자 하위 내비만 머리로 vs 도메인 레일을 머리로 — FE-REQ-054 뒤집기) · D2~D5. 원천 없는 칸(인기 · 뜨는 산업 · 결과 탭)은 BFF · 서버 짝 REQ 착수 때 |
| 2026-11-09 | F016 단계 C · FE-065 확인 2회차 — 결함 둘(주말 재기동 지수 날짜 판정 · 국내 프리뷰 소식 제목만 남음) · 낡은 문장 넷(전 영역 계획 · `SRV-REQ-051` FR-4 · 8 · `FEATURE-016` OQ6 · 업종 회차 주석) · 빠진 이력(`FEATURE-008` · `011` · `FE-REQ-029` 번들) · 수용 기준 체크 |
| 2026-11-09 | `FE-REQ-049` to-do → in-progress — FR-12 탭 제목 실시간 가격 + 파비콘 = 종목 로고(디자인 묶음에서 먼저) |
| 2026-11-09 | **NEWS-BODY 뉴스 모달 기사 본문 done** — `SRV-REQ-054` · `DB-REQ-042` · `BFF-REQ-053` · `FE-REQ-068`(신규 · done) · `FE-REQ-065` FR-4 · 5 정정 · `ADR-009` 개정(본문은 사람이 읽는 화면만 · AI 입력 0) · `FEATURE-016` FR-9. 결정(저작권 — 비상업). 루트 `NEWS-BODY-article-body-slice.md` |
| 2026-11-09 | NEWS-BODY 확인 2회차 — 결함 일곱(SSRF 리다이렉트 · `javascript:` 원문 · 짧은 문장 손실 · 긴 제목 0건 · 줄인 제목 · 실패 로그 0 · BFF 예산 · 비로그인 요청) · 낡은 문장 여섯 · `DB-REQ-036` 부록 A 표 아홉. **판단 상세 504 고침**(`DB-REQ-017` — 성적 집계 한 쿼리 · 풀 인덱스 · 5분 들고 있기, 6~46ms) |
| 2026-11-09 | 확인 3회차 — **판단 상세 504 진짜 원인**: API 프로세스 안 지표 갱신이 2분마다 49만 행 Decimal 해석(CPU 320%). `::float8` · `LATERAL … LIMIT` 로 같은 종류 다섯 · 달력 역산 유니버스로 · 기동 연결 채우기 · 워커 listen 뒤 15초 — 결과 대조 전부 같음 · BFF 460회 504 0(`DB-REQ-017` · `DB-REQ-033`, 규칙 `workers-external.md`) |
| 2026-11-09 | 업종 지수 종가 회차 15:40 → 15:55 — 분봉 회차와 같은 분이라 KIS 한도에 밀려 업종 1/19 만 저장(`SRV-REQ-051`). 새 시각 실회차 11-10 |
| 2026-11-09 | **FE-066 · 067 검색 모달 · 머리 내비 1단계** — `FE-REQ-067`(to-do → in-progress — D1 안 B: 왼쪽 레일 → 머리 글자 링크 · 검색칸 200×32 · `/`) · `FE-REQ-066`(to-do → in-progress — 1단계 FR-1~7: 모달 · 최근 검색 칩 × · 거래대금 상위 · 키보드 · `/search` 는 연 채로, FR-8 2단계 남음). 결정 D1~D5 기록. 정정 `FE-REQ-054` FR-1 · `047` FR-1 · `010` FR-70 · 72 · 76 · `011` FR-80 · 규칙 `screen-desktop` §1 · §3 · `layered-architecture` · `fsd-widgets`. 실화면 결함 넷 고침(최근 검색 저장 유실 · ★ 단추 axe · 등락 글자 대비 · 1원 밑 시세 "0원" — 공용 `formatPrice`). 계약 변경 0. 루트 `FE-066-067-search-header-slice.md` |
| 2026-11-09 | FE-066 · 067 확인 2회차 — 결함 넷(`보유` 배지 퇴행 `FE-REQ-010` FR-72 · ★ 포커스 Esc 두 단계 · 다른 모달 위 `/` · 비소유자 국내 404 반복 — `FE-REQ-041` `retryOnMount`) · `FE-REQ-065` 미검증 행 닫히는 때 정정 · 주인 REQ 줄마다 커밋 해시 |
| 2026-11-10 | **FE-066 검색 모달 2단계 done** — `SRV-REQ-055`(신규 · done — 결과 묶음 업종 · 지수 · 뉴스 · 지금 뜨는 업종 · 곁 칸, DDL 0) · `BFF-REQ-054`(신규 · done — `/api/app/search/{groups,rising-sectors,related}`) · `FE-REQ-066`(in-progress → done — FR-8 탭 · 두 칸 · 뉴스 모달 · 업종 · 지수 → 국내 탭). 곁 칸 근거 정정(국내 제목은 종목 하나 — 결정: 같은 업종 · 함께 태그). 실호출 · 실화면에서 고친 공용 둘(`SRV-REQ-051` 시황 제목 제어 문자 39행 · `FE-REQ-005` 이니셜 판 대비 불변식 테스트). 장중 ai-coach 504 는 AI 코치 세션으로. 루트 `FE-066-067-search-header-slice.md` |
| 2026-11-10 | **남은 결함 둘** — 장중 ai-coach 504 = 주기 작업이 연결 풀(17)을 통째로 잡음 → 시세 · 캔들 쓰기 한 문장 · 지표 동시 20 → 4 · 기계 검사 `noParallelRowWrites.test.ts`(`DB-REQ-017` 4회차 · `SRV-REQ-007` · `006`, p99 719 → 70ms) · 프리뷰 뉴스 모달 새로고침(`FE-REQ-065` — 주소에 종목 `?newsOf=`). 규칙 `done-checklist` §1 · `prisma-database` · `workers-external` |
| 2026-11-10 | **FE-066 · 067 슬라이스 done** — `FE-REQ-067` in-progress → done: zone 전환 A/B(머리 내비 전 · 뒤, 운영 빌드 · Chrome 157) prerender 적중 10/10 · 10/10 · 누름→보임 중앙 1~2ms · 미적중 80~119ms — 퇴행 0. 재는 법 보완(올린 직후 끊기 · 설치된 Chrome) `microfrontend.md` §5 · `FE-REQ-054` FR-6. 루트 슬라이스 done/ |
| 2026-11-10 | **FE-069 투자 머리 메뉴 · 레일 복원 · 포트폴리오 done** — `FE-REQ-069`(신규 · done): 왼쪽 레일 복원(`FE-REQ-067` D1 되돌림 · `FE-REQ-054` FR-1) · 투자 zone 머리 = 코인 · 주식 · 포트폴리오 · 리포트 · 코치 설정 + 검색칸(다른 zone 검색칸 없음 — `FE-REQ-066` FR-1 정정) · `/portfolio`(보유를 리포트에서 뗌) · 자산군은 `?asset=`. 리서치(참고 증권 웹 둘). 번들 `/investments` 166 → 156 kB. 규칙 `screen-desktop` · `layered-architecture` · `fsd-widgets` · `fsd-pages` · `microfrontend`. 루트 `FE-069-invest-header-portfolio-slice.md`. 다음: 비로그인 공개 시세 |
| 2026-11-09 | **F017 기획**(`docs/ai-coach-best-case`) — 진단: 코치 판단이 관망 날 근거 문장 0개로 `reasons_missing` 막힘(표본 문제 아님). 딥리서치 `2026-11-09-ai-coach-best-case.md` · `ADR-010`(제안 — 근거 = 엔진이 본 사실) · `FEATURE-017` · `SRV-REQ-053` · `BFF-REQ-052` · `FE-REQ-064` · `FC-REQ-028` · 전 영역 계획 `F017-ai-coach-best-case-global-plan.md`. 결정 대기 D1~D5 |
| 2026-11-11 | **F017 v2 단계 5 — 단타 방향 확률(시나리오 카드)**(`feat/f017-s5-short-direction`) — 사전등록 `short-direction@1` · 업비트 1시간봉 백필(356만 봉) · walk-forward 시험 · 라이브 예측 · 채점 · `GET /api/coach/scenario`(소유자) · BFF · 변동 범위 카드 삭제 → 시나리오 카드. @1 무효(기준 둔함 · 날짜 안 셔플이 시간봉에서 샘 · 피처 누수 없음) → `short-direction@2`(기준 = 피처 없는 같은 보정 모델 · 플라시보 8~30일 미룸 · 같은 기간을 봤으니 화면은 라이브 증명 뒤). **통과 0 → 화면 확률 0**. @2 기준 (4)도 결함(확신 99% '안 오름' — 늘 안 오른다와 같음) → 카드 성적에 늘 안 오른다 · '안 올랐어요(내렸거나 그대로)'. `FC-REQ-028` FR-1 구현 · FR-4 몫 · `DB-REQ-043` FR-2 · `SRV-REQ-053` FR-5 · `BFF-REQ-052` FR-4 · `FE-REQ-064` FR-4 done. 루트 슬라이스 `F017-v2-stage5-scenario-slice.md`. **@3 전진 시험 시작**(등록 뒤 예측만 · 판정 2027-01-10 · 02-09 · 03-11 · 첫 회차 결함 셋 고침: 만기 뒤 기록 · 시각 이중 · σ 등록대로 · 매시 2분 launchd). 남음: 판정 날짜 · 국내 장중 |
| 2026-11-11 | **F017 v2 단계 4 — 등급 참고 · 검증됨 · 주의**(`feat/f017-s4-grade`) — 사전등록 `judgment-tier@1`(결과보다 먼저) · 예측 매일 배치(spread · 날짜 군집 부트스트랩 · Holm · 유효 n · 두 반 · 13주 강등) · `forecast.judgment_tier` · 뷰 · 판단 원장 export 뷰 · 서버 읽기만 · BFF · 판단 이름 아래 글자 + 이유 한 줄. 지금 네 칸 참고(`no_candidate` — 규칙이 '살 만함'을 낸 적이 없다). `FC-REQ-028` FR-6 · `DB-REQ-043` FR-6 · `SRV-REQ-053` FR-7 · `BFF-REQ-052` FR-1 · `FE-REQ-064` FR-1 done · `FEATURE-017` FR-7 Done. 루트 슬라이스 `F017-v2-stage4-tier-slice.md` |
| 2026-11-11 | **F017 v2 단계 3 — 해설 늘**(`feat/f017-s3-explain-always`) — 해설 스냅샷(`DB-REQ-043` FR-1) · 배치가 지문(판정 · 관측 쪽 · 꼬리표 · 맨 위 뉴스 · 버전)이 바뀐 종목만 로컬 CLI → Gemini · 검증기 → 저장 · 읽기 4단(최신 · 이전 · 사실표 · 없음) · 문장마다 출처 칩 · 국내 상세 해설 칸 · 옛 즉석 해설 · SSE 스트림 · 클라이언트 헤더 삭제. `SRV-REQ-053` FR-3 · `BFF-REQ-052` FR-2 · `FE-REQ-064` FR-2 done. 루트 슬라이스 `F017-v2-stage3-explain-slice.md` |
| 2026-11-11 | **F017 v2 단계 2 — 점검 + 맨 위 쉬운 한 줄**(`feat/f017-s2-checks-plain-line`) — 사전등록 `base-rate@1`(결과보다 먼저) · 기저율(국내 12 · 코인 9행, 시장 풀링 · 유효 n · Holm) · 라이브 문턱(정의는 예측 한 곳) · `GET /api/coach/check` · BFF · AI 패널 · 상세 둘 맨 위 칸 · 점검 원장 · 채점. `FC-REQ-028` FR-2 done · FR-4 점검 몫 · `DB-REQ-043` FR-3 · FR-7(신규) · `SRV-REQ-053` FR-4 · `BFF-REQ-052` FR-3 · `FE-REQ-064` FR-3 done. 남음: 장중 조건 `@2` · 사례 줄. 루트 슬라이스 `F017-v2-stage2-checks-slice.md` |
| 2026-11-11 | **F017 v2 단계 1c**(`feat/f017-s1c-collection`) — `SRV-REQ-057` · `DB-REQ-044` to-do → in-progress(FR-1~7 구현 · FR-2 첫 30일 채움 · FR-3 ≤ 1% 미충족) · `OPS-003` to-do → **done** · `SRV-REQ-053` FR-8 done · `FE-REQ-064` FR-1 빠진 관망 본 값 줄. 실측: d1 RSI 없음 0 · 국내 5개장일 구멍 0 · 기동 일봉 실패 0 · KIS 초과 31 → 6.5% · 실 수면 깸 · 상태 점검 2.7초 · 3종 결함 0 |
| 2026-11-10 밤 | **F017 v2 1b 뒤 — FR-61 v2 국내 판단 원장 행**(`c8de7501`, 자산군 열 · 국내 100행) · **결정**: 국내 장기 24시간 변화는 지금 유지 · 라이브 전진 시험 `kr-long-change24h@1`(`59cdc475` — 바꾸면 국내 장기 3종 과거 검산을 못 써 몇 달 결함) · 확인 2회차 결함 둘(성적표 출처 `9ae64b24` · 504 회귀 `a7e63e9d`) |
| 2026-11-10 밤 | **F017 v2 단계 1b**(`feat/f017-s1b-triad-backfill`) — 사전등록 둘을 결과보다 먼저(`signal-skill@1` `03771c6f` · `rule-ic-kr@1` `5b10f36d`). 코인 장기 · 코인 단타 · 국내 단타 과거 검산(출처 라벨 `backtest_full` · `backtest_price_only`, 업비트 2026-09-29 전은 규칙을 고른 기간이라 `backtest_seen` 리포트만) · 국내 단타 라이브 원장(다음 거래일 종가) · 국내 IC(장기 24시간 변화 가중 0, 나머지 유지 — 반영은 새 규칙 버전) · 화면 문구 둘. 실측 서버 150요청 · 300모드: 3종 결함 **160 → 6**(남은 6 = 코인 장기 피하기 — 판단 날 8 < 10) · p95 40ms. 루트 슬라이스 `F017-v2-stage1-foundation` |
| 2026-11-10 밤 | **F017 v2 단계 1a · 1d 구현**(`feat/f017-s1a-judgment-caveats`) — 서버 `judgmentCaveats` · 3종 채움 · 국내 단타 막음 삭제 · BFF 판별 union 폐지 · FE 꼬리표 문장 · 같은 숫자 두 번 제거. 실측 BFF 150요청 · 300모드(코인 상위 100 + 국내 50): 판단 보임 300/300(전 코인 단타 33 · 장기 0 · 국내 단타 0 · 국내 장기 38/57) · 3종 다 있음 코인 단타 90 · 국내 장기 50(21 은 과거 검산으로 채움) · p50 33ms · p95 94ms · 3종 결함 160 → 1b. 루트 슬라이스 `F017-v2-stage1-foundation` |
| 2026-11-10 밤 | **F017 v2 — 우선순위 바꿈**. 딥리서치 셋(`2026-11-10-v2-easy-decision-ui.md` · `-signal-validation.md` · `-collection-reliability.md`) · `ADR-010` v2(판단 막지 않음 · 3종 늘 — 비면 과거 검산으로 채움 · 등급 · 국내 단타) · §6 기준 1 종목 판단 문장 · `FEATURE-017` v2(FR-7 등급 · FR-8 수집) · 전 영역 계획 v2 · `SRV-053` · `BFF-052` · `FE-064` · `FC-028` · `DB-043` 개정 · **신규 `SRV-REQ-057` · `DB-REQ-044` · `OPS-003`** · `SRV-040` FR-60 · 61 · 63 재개 · 옛 REQ 25개 v2 대체 표시(F004 · F010 · F011 · RN) · 규칙 `pr-convention.md` · PR 템플릿 · `ddd-domain.md` · `ddd-presentation.md` · `msa-services.md` · `fsd-entities.md` · 정리 화면 v2.1. 결정 넷(국내 단타 채점 · 등급 3단계 · 점검 n ≥ 100 · 국내 분봉 장중). 정정: 코인 14개 "일봉 수집 결함" → 거래소 이력 짧음(원인 지표 50봉 문턱) |
| 2026-11-10 | **F017 개정 — 범위 "잘 사고 잘 팔기"** — 전 종목 실측(코인 100 · 국내 57, 1,056 요청) 결함 여섯 고침(호가 1.5~22초 → 15~190ms · 코인 상세 1.9 → 0.04~0.16초 · 판단 상세 504 → 마지막 판단 · 거시 일정 전 코인 · 국내 표 멈춘 7행 · 국내 소식 최근 7일). `FEATURE-017` · 전 영역 계획 다시 씀 · `SRV-053` · `BFF-052` · `FE-064` · `FC-028`(몫 바꿈) in-progress · `DB-043` 신규 · `ADR-010` 채택 · `ADR-009` 개정(측정 태그) · 리서치 `2026-11-10-ai-coach-scenario.md` · 정리 화면 `pm/docs/2026-11-10-ai-coach-scenario.html` |
| 2026-11-12 | **F017 v2 단계 4b — 등급용 후보 규칙**(`feat/f017-s4b-candidate-rule`) — 사전등록 `mode-decision@3`(후보 문턱 70 → 60 · 원장은 @2 그대로 · 표본 밖 관문) · `signal-skill@2` · `judgment-tier@2` → 관문 **hold**: 국내 단타 후보 비용 뒤 −0.203%/일 [−0.280, −0.127] · 비용 전 0 — 09-28 표본 안 결과 재현. 라이브 규칙 · 코드 변경 0 · 등급 그대로 참고. 후보는 새 신호가 있어야(사용자와). `SRV-REQ-053` · `FC-REQ-028` · `FEATURE-017` FR-7 · 슬라이스 4 |
| 2026-11-12 | **F016 단계 D done** — `SRV-REQ-052`(to-do → done) · `DB-REQ-041` FR-8 · 9 · `BFF-REQ-051` FR-1 `summary` · `gate` · FR-7 · `FE-REQ-063` FR-1 ③ · `FC-REQ-027` FR-4~6(→ done) · `FEATURE-016` FR-4 · 5 · 6 · 11 · 짝(공유 파일) `SRV-REQ-008` · `024` · `025` · `040` · `042` · `048` · `050` · `053` · `056` · `DB-REQ-043` · `FC-REQ-016`. 루트 `F016-D-move-summary-slice.md` |
| 2026-11-12 | F016 단계 D 확인 2회차 · 마무리 — 결함 다섯 고침 · `ADR-009` §5 영향 둘 반영(§6 공통 기준 4 에 설명 3종 · FE `i18n-policy` 원인 단정어) |
| 2026-11-12 | **서버 S3b 구현**(`MONEY-S3b-identity-accounts`) — `SRV-REQ-048` FR-8 · 9 · `DB-REQ-040` FR-1 · 5(수용 기준 충족) · `DB-REQ-036` B1 · B5 · `BFF-REQ-045` FR-5 · 짝 `SRV-REQ-009` · `SRV-REQ-044` · `SRV-REQ-053` · `SRV-REQ-056` · `DB-REQ-017` · `DB-REQ-033` · `DB-REQ-043`. 규칙 `auth-security` · `msa-services` · `kotlin-platform` · `server-architecture` 갱신. 로컬 운영: Flyway V2 · 가져오기 적용, Prisma 마이그레이션 승인 대기 |
| 2026-11-12 | 서버 S3b 마이그레이션 적용 — 사용자 FK 0 · 옛 표 셋 삭제 · 새 가입자 Express 쓰기 확인 |
| 2026-11-12 | 서버 S3b 확인 2회차 — 변이 11/11 · 실스택 넷 · 새 결함 0 |
| 2026-11-12 | **서버 S3c done**(`MONEY-S3c-identity-my-data`) — `SRV-REQ-048` FR-3 · 4 · `DB-REQ-040` FR-4 · `BFF-REQ-046` FR-7 · `FE-REQ-055` FR-5 · FEATURE-015 FR-3. 짝 `DB-REQ-037` · `038`(원장 지우기 예외) · `SRV-REQ-045` · `046` · `047` · `BFF-REQ-045` · `DB-REQ-017` · `FE-REQ-009` · `053`. 분류 · 계측은 S3d |
| 2026-11-12 | 서버 S3c 확인 2회차 — 새 패널 대비 결함 셋 고침 · EXPLAIN · 로딩 · 실패 · 갱신 소비처 · 경로 충돌 0 |
| 2026-11-12 | 서버 S3c 확인 3회차 — 지워지는 범위 BFF 소유(결함 1) · main 나란히 · 운영 빌드 |
| 2026-11-12 | S3c 브랜치 — 로그아웃 빨강 뺌 · lint `danger-only-irreversible` · done 체크리스트 §1 한 줄 |
| 2026-11-13 | **서버 S3d done**(`MONEY-S3d-identity-classify-usage`) — `SRV-REQ-048` FR-6 · 7 · `DB-REQ-040` FR-6(정정) · 7 · `BFF-REQ-046` FR-10 · 11 · `FE-REQ-055` FR-7 · 9 · `OPS-002` FR-8 · FEATURE-015 FR-5 · 6. 짝 `BFF-REQ-045` · `DB-REQ-017` · `FE-REQ-009` · `013` · `035` · `053` · `056` · `057` · `058` · `067` |
| 2026-11-13 | **F017 v4 순서 1a — 시나리오 늘 done**(`feat/f017-v4-s1-scenario-always`) — 모든 종목 · 지평 넷에 과거 실제 결과("100번 중 n번 올랐어요") · 모델 확률은 소유자 + 시험을 넘은 칸만 · 접힌 자리에서 꺼냄. `SRV-REQ-053` FR-10 done(1d · 5d — 장중은 순서 3) · `BFF-REQ-052` FR-4 개정 · `FE-REQ-064` FR-8 머리. 루트 슬라이스 `F017-v4-stage1-panel`(1b~1f 남음) |
| 2026-11-13 | **F017 v4 순서 1b — 원인 → 근거 → 결과 done**(`feat/f017-v4-s1-scenario-always`) — 서버 계산 · LLM 0, 단계 = 받치는 근거 수(가장 유력 · 가능성 · 확인된 소식 없음) · 국내 업종 · 수급 · 소식 뒤 30분 · 코인 비트코인 몫 · 거래소 표시 · 상장 나이 · '왜 움직였나' 카드 맨 위 · 미리보기 원인 줄. `SRV-REQ-053` FR-11 · 17 done · `BFF-REQ-052` FR-6 일부 · `FE-REQ-063` FR-9 일부 · `DB-REQ-041` 장중 수급 보관 35일. 전 종목 157 실측 원인 칸 빈 곳 0 |
| 2026-11-13 | **F017 v4 순서 1c — 3종 문장 done**(`feat/f017-v4-s1-scenario-always`) — 해설 네 단 모두 맨 뒤에 '얼마나 믿을까'(적중률 · 기준) · '틀렸던 때'를 서버가 판단 블록과 같은 값으로(LLM 0 · 314칸 대조 0). `SRV-REQ-053` FR-16 일부(나머지는 1f) · `BFF-REQ-052` FR-2 · `FE-REQ-064` FR-2 · 해설 카드 제목 순서 결함(main 에도) 고침 |
| 2026-11-13 | **F017 v4 순서 1d — 패널 한 번 응답 done**(`feat/f017-v4-s1d-coach-panel`) — 서버 `GET /api/coach/panel` · BFF `GET /api/app/ai-coach/panel` — 칸별 경로와 같은 유스케이스 · 뷰모델을 한 번에, 칸마다 `tier` · `status` · 칸 표 11줄(`OPS-004` 전제) · 한 칸 실패 = 그 칸만 결함 · 내 기준(평단 · 내 선 · 매입가 숨김). `SRV-REQ-053` FR-13 · 15 · `BFF-REQ-052` FR-6 · 8 done. 해설 두 모드 재료 한 번 읽기로 동시 4 p95 371 → 140ms · BFF 157종목 실패 0 · main 942응답 대조 0 · 변이 26/26 |
| 2026-11-13 | **F017 v4 순서 1e — 한 장 패널 UI done**(`feat/f017-v4-s1d-coach-panel`) — `widgets/scenario-panel` 코인 · 국내 같은 패널(머리 · 기간 탭 · 큰 숫자 · 부채꼴 · 보통은(점검) · 원인 근거 결과 · 회사 사정 · 틀리는 때 · 성적 · AI 해설 · 내 기준) · 같은 숫자 두 번 금지로 판단 카드 성적 · 원인 칸을 끔 · 칸별 BFF 경로 둘 은퇴 · 옛 해설 카드 삭제. `FE-REQ-064` FR-8 · 9 · 11 · 13 done · FR-10 일부 · `BFF-REQ-052` FR-6 마저. 운영 빌드 153 kB(변화 0) |
| 2026-11-13 | **F017 v4 순서 1f — 해설 스트림 · 해설 v2 done**(`feat/f017-v4-s1d-coach-panel`) — 서버 `GET /api/coach/explain/stream`(생성 하나에 구독 여럿 · 배치와 같은 등록부) · 해설 4~6문장(줄 문지기 하나 — 칸 상한 · 전체 6 · 되풀이 · 단계 이름) · 원인 재료 · 이름 머리말 · 이전 AI = 지금 검증기 글만 · BFF 중계 · 웹 `features/stream-explanation`. `SRV-REQ-053` FR-9 · 16 · `BFF-REQ-052` FR-7 · `FE-REQ-064` FR-10 done. **순서 1 끝** — 다음 `OPS-004` · 순서 2(공시 · 본문) |
| 2026-11-13 | **`OPS-004` 패널 칸 채움 점검 — FR-1~5 done**(`feat/f017-v4-s1d-coach-panel`) — 서버 워커가 하루 두 번 150종목 패널을 불러 종목 × 칸 단을 `panel_cell_check` 에 · `ops/salt.sh status` '패널 칸 채움' 줄(결함 ✗ · 멈춘 종목 · 새 종목 · 본문 덮임 `?`). 첫 실측 결함 = 회사 사정 150 · 성적(장기) 코인 9 · 나머지 0 |
| 2026-11-14 | **F017 v4 순서 2a — 기사 본문 AI 경로 done**(`feat/f017-v4-s2-disclosure-body`) — `SRV-REQ-058` FR-1~5 · 7 done · FR-6 줄 · 리포트 · **목표 개정**: 매체 21곳 robots · 약관 원문 판정 → 국내 3곳(인포스탁데일리 · 파이낸셜 · 컨슈머타임스) · 코인 5곳만 켜짐(한경 · 이투데이 · 뉴스핌 · 머니투데이 · 딜사이트 약관 금지 · 연합 등 7곳 robots AI 봇 막음) → 덮임 목표 = 켜진 매체 기준 ≥ 90%. `OPS-004` FR-6 done. 루트 슬라이스 `F017-v4-stage2-sources` 신규 |
| 2026-11-14 | **F017 v4 순서 2c — 사실 추출(기사 본문) done**(`feat/f017-v4-s2-disclosure-body`) — `SRV-REQ-053` FR-14 · `DB-REQ-043` FR-9: LLM 은 읽기만(종류 = 예측 사전 · 숫자 · 단위 원문 대조 · 문장 저장 0) · 표 `extracted_fact` · LLM 상한 몫 순서 셋(해설 → 한 줄 → 추출). 첫 실측 본문 38 → 사실 200 · 실패 0 |
| 2026-11-14 | **F017 v4 순서 2d — 회사 사정 칸 done**(`feat/f017-v4-s2-disclosure-body`) — `SRV-REQ-053` FR-12 · `BFF-REQ-052` FR-6 · `FE-REQ-064` FR-9 ③: 한 줄 · 실적 · 오늘 · 업계 · 걸리는 점(늘) · 출처 칩. 정정 — 한 줄은 서버 규칙 · `company_brief` 표 없음. 남은 것 2b 공시(OpenDART 키) |
| 2026-11-14 | **F017 v4 순서 2b — DART 공시 done · 순서 2 끝**(`feat/f017-v4-s2-disclosure-body`) — 서버가 주요사항 · 거래소 공시(유니버스) 원문을 받아 AI 경로 본문 → 사실(`source_kind = disclosure`) → 회사 사정 칸. `FC-REQ-026` 정정(서버가 받고 예측은 뷰로) · 한 줄 순위 · '최근' 칸 · 상태 줄 둘 |
| 2026-11-14 | **F017 v4 순서 2 베스트 케이스** — 국내 회사 사정 50/50(DART 1년 백필 · 공시 목록 사실 LLM 0 · 창 = 게시 시각) · 해설 재료에 회사 사정(`SRV-REQ-053` FR-16 done, 프롬프트 @3 · 검사기 @4) · LLM 하루 상한 300 → 360(해설 몫 270 유지) |
| 2026-11-17 | **`QA-001` 1회차**(`feat/f008-slice24-s2-earnings-window`) — 임시 소유자 계정(초대 코드 → 앱 삭제 경로로 지움) + 소유자 목록만 다른 별도 서버 · BFF + API 로 넣은 데이터. Q-1 · 2 · 3 · 5 닫힘 · Q-4 일부 · Q-6 남음 · 원래 체크리스트 31파일 85줄에 결과. 발견 결함 하나 고침(국내 머리 지표 열 — `FE-REQ-041` · `FE-REQ-064`). **결정 대기**: 200% 확대가 1280 · 1440 화면에선 768 미만 안내(`FE-REQ-043`)로 바뀐다 |
| 2026-11-18 | **KIS 굶는 요청 0**(`fix/kis-pacer-aging`, `SRV-REQ-057` FR-9) — 11-17 국내 장기 3종 결함 50 원인: 5분봉 1년 백필(분봉 줄)이 전 종목 일봉 · 시황 제목을 몇 시간 굶김(같은 종류 2회차). 페이서 나이 들이기(마감 = 선 시각 + 우선순위 × 30초) + 지난 날 5분봉 백필 줄(유니버스 `bulk` · 새 종목 `backfill`). 실회차 · 결함 0 은 16:15 뒤 · 백필 완주 뒤 |
| 2026-11-18 | **돈 관리 O4 구현**(`feat/fc-req-024-personal-projection-scoring`, `FC-REQ-024` in-progress) — 예측 채점(export 뷰 · 해시 · 원천에서 사라지면 지움) · 커버리지 뷰 · ECOS 소비자물가 742개월 · 저축 FR-6 · 10 done · 가계부 쌓인 적중 · 화면 두 곳. `ADR-007` §3 · `FC-REQ-024` FR-1 · 5 · `DB-REQ-037` FR-4 정정. 실화면 중 가계부 머리 링크 390 넘침 145px 고침. 다음 칸은 §4-1 에서(3a 남은 것 `FC-REQ-023` · 순위 4) |
| 2026-11-18 | **예측 설정 정리**(`feat/fc-req-024-personal-projection-scoring`, `FC-REQ-007`) — 읽는 곳 0 이던 `FORECAST_EXTRA_SYMBOLS` 삭제(동작 변경 0). 루트 `requirements/specs/done/FORECAST-drop-extra-symbols-slice.md` |
| 2026-11-18 | **F008 O3 해설 에이전트 구현**(`feat/fc-req-023-agent-tools`, `FC-REQ-023` in-progress · `SRV-REQ-059` 신규 in-progress · `DB-REQ-045` 신규 done) — 고르기만 하는 에이전트 · 예측 계약 함수 넷 · O2 관문 표 · 블라인드 A/B 두 회차(① 20:0 · ② 3:17 → 14:5) · `f_neighbors` p95 고침. 켜기는 사용자 판정 대기. 루트 `requirements/specs/done/F008-O3-agent-tools-slice.md` |
| 2026-11-18 | **F008 O3 done — 켜지 않음**(`FC-REQ-023` · `SRV-REQ-059` done) — 원인 분리 3회차: 같은 작성 프롬프트 줄 · 도구 사실 0 대조군 10 : 에이전트 6(평가자 셋). 측정 경로 · 계약은 남김. 남는 단서: 그 한 줄을 운영 해설에(별도 REQ). 루트 `requirements/specs/done/F008-O3-agent-tools-slice.md` |
| 2026-11-18 | **F008 O3 후속 done**(`SRV-REQ-060` 신규 done) — 근거 줄 A/B 근거 줄 8 : 지금 7 · 같음 4 · 갈림 1(opus 8:8 · sonnet 8:6 · haiku 9:9) → 켜지 않음. 작성기 공통 결함 셋 — 입력이 말하지 않은 "마감"(운영 8건) · 주의 칸 내부 문구(8건 → 칸을 비움) · 원인 단계 '없음'의 뒤집기("평소 범위 안이라 소식이 없어요" 18건 → 원인 줄은 서버 문장). 프롬프트 @4 · 검증기 @5 |
| 2026-11-18 | **F006 코치 대화 1단계**(`feat/f006-coach-conversation`, `SRV-REQ-028` · `029` · `DB-REQ-021` · `022` · `BFF-REQ-027` · `028` · `FE-REQ-031` · `032` to-do → in-progress, `FE-REQ-030` 갱신) — 질문을 규칙으로 가르고(칩 넷 + 주문 요청 · 그 밖) 필요한 기존 계산만 불러 서버 규칙 문장으로 답(LLM 0 — 해설 A/B 결과로 A/B 먼저) · POST → SSE(문장 = 이벤트 id · 재연결 다음 문장부터) · 대화 표 둘(등급 주석 · 계정 삭제 목록) · 투자 zone `/coach/chat` · 머리 메뉴. 실데이터에서 손익률 단위 · 조사 결함 고침. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md` |
| 2026-11-18 | **F006 코치 대화 2단계**(`feat/f006-coach-conversation-s2`, `SRV-REQ-028` FR-50~54 · `SRV-REQ-029` FR-5 · `DB-REQ-021` FR-4 · 5 · `DB-REQ-022` FR-10~14(FR-12 정정 — 막힌 카드 = 내용 없는 게이트 칸) · `BFF-REQ-027` FR-3 · 42 · `BFF-REQ-028` FR-3 · 4 · `FE-REQ-030` FR-31 · 35 · 36 · 38 · 39 · `FE-REQ-031` FR-5 · 20 · 21 · `FE-REQ-032` FR-21 · 51 · 52) — 코치 상세 추천 조립을 공용으로(게이트 한 곳) · 카드는 팔기 · 이번 주 금액 답에만 · 메시지에 사본 · `GET /api/coach/briefing`(저장 0) · 대화 스크롤 칸 · 위로 더 읽기 · 새 답 따라가기. 짝 `BFF-REQ-023` · `026` · `DB-REQ-040` · `043` · `FE-REQ-028` · `SRV-REQ-025` · `048`. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md` 2단계 |
| 2026-11-18 | **F006 포지션 1단계**(`feat/f006-position-overview`, `SRV-REQ-028` FR-80~84 · 89 · `BFF-REQ-027` FR-70~72 · `BFF-REQ-028` FR-40 · `FE-REQ-030` FR-100~103 · 107 · `FE-REQ-031` FR-90~93 · FEATURE-006 G절 FR-70~73 · 78) — 서버 개요 · 흐름 두 경로(흐름은 그날 실제 수량 × 일봉, 수익률 · MDD 는 시간가중 — 옛 성과 계열은 지금 수량 × 과거 가격이라 정정) · 레이더 원천별 실패 격리 · 상한은 `env.ts` · `@repo/ui` RadarChart · 공용 `useElementWidth` 콜백 ref(늦게 붙는 칸 결함) · 보유 행 → 상세. 루트 `requirements/specs/in-progress/F006-position-overview-slice.md`. 다음 칸 포지션 2단계 또는 알림 화면 |
| 2026-11-18 | **F006 포지션 2단계**(`feat/f006-position-trades`, `SRV-REQ-028` FR-85~87 · `DB-REQ-022` FR-70~74(FR-73 정정 — FIFO) · `BFF-REQ-027` FR-80~85(FR-82 정정 — 4xx 그대로) · `BFF-REQ-028` 거래 계약 · `FE-REQ-030` FR-104~109(FR-106 정정 — `/portfolio/transactions` · 시트 안 확인) · `FE-REQ-031` FR-80~83 · FEATURE-006 G절 FR-74 · 75 · 77 · 85) — 원장 쓰기 셋이 한 길(한 트랜잭션 · advisory 잠금 · 거래일 순서 음수 = 롤백) · 미리보기 같은 규칙 · 남의 거래 404 · 거래 시트(바텀시트/모달) · 목록. 파일만 걸침 `DB-REQ-017` · `033` · `036` · `FE-REQ-009` · `026` · `065` · `070` · `SRV-REQ-048`. 루트 `requirements/specs/in-progress/F006-position-trades-slice.md`. 다음 칸 알림 화면 |
| 2026-11-18 | **F006 알림 화면**(`feat/f006-alerts-screen`, `BFF-REQ-027` FR-90~93 · `BFF-REQ-028` FR-26 · 45 · 48 · `FE-REQ-030` FR-80 · 81 · 110~113 · `FE-REQ-031` FR-72 · 100~103 · `FE-REQ-032` FR-64 · 65 · 68)(§4-1 순위 4 F006 줄 "다음: 알림 화면"). 서버(Kotlin notification, S2c)는 그대로 — BFF 가 안 읽은 수 · 읽음 · 모두 읽음 · 쪽(`nextPage`) · 갈 곳 코드(`invest.symbol` · `invest.coach` · `savings.goals` · `household.board`)를 열고 `@repo/core/alerts` 와 글자 대조. 셸 `/alerts`(첫 쪽 서버 · 다음 쪽 무한 · 문장은 화면 한 곳 · 모르는 코드 줄 0) · 모든 zone 머리 벨(배지 0 숨김 · 99+ · 폴링 0). 문장에 쓰는 이름표(목표 틀 · 가계부 분류 · 코치 모드)는 `@repo/core/labels` 한 벌로 올림. 실화면 결함 셋 고침. 루트 `F006-alerts-screen-slice.md`. 다음: PC 격자 또는 F003(재기획부터). |
| 2026-11-19 | **F006 PC 격자**(`feat/f006-pc-panel-grid`, `DB-REQ-021` FR-20~24 · `SRV-REQ-029` 패널 배치 · FR-30 · `BFF-REQ-027` FR-50~52 · `BFF-REQ-028` · `FE-REQ-030` FR-50~58 · FEATURE-006 A절 FR-5 · 6)(§4-1 순위 4 F006 줄 "다음: PC 격자"). `/coach/chat` 1280 이상에서 같은 대화를 왼쪽 칸에 두고 오늘의 추천 · 포지션 요약을 옆 칸에 · 끌기 + 칸 메뉴(키보드) · 사람마다 배치 저장(실패해도 기본 배치). 경로 정정 `/api/coach/panel-layout` · `/api/app/coach/panel-layout`. 같이 고친 것: `MovableGrid` 새 가지 id 겹침 · 서버 · BFF 본문 너무 큼 500 → 413 · `Menu` 두 줄 꺾임 · 위로 열기 · 포커스 복귀 · 막힌 카드 보조 글 대비(`FE-REQ-047` FR-13). 루트 `requirements/specs/in-progress/F006-pc-panel-grid-slice.md`. 다음: F003(재기획부터) 또는 3a 날짜 작업 |
| 2026-11-19 | **서버 Swagger 응답 키 중복**(`fix/kr-stock-swagger-dup-401`, `SRV-REQ-040` · F018 후속) — 국내 주식 경로 파일이 `401` 두 번으로 API 문서에서 통째로 빠져 있었다(11-10 ~). 옛 줄 지움 · `swagger.test.ts`(`failOnErrors`) — `done-checklist.md` §1 행 |
| 2026-11-19 | **F003 v2 재기획**(`docs/f003-v2-replan`, `FEATURE-003` to-do → in-progress). 원천 판정: 코스피 PER · 배당(ECOS `901Y014`, 월 2004~) · 지수 · 시가총액(ECOS `802Y001`) · BTC MVRV + 시가총액(Coin Metrics) 쓴다, KRX 정보데이터시스템은 약관 제10조 자동 수집 금지라 제외. 신설: 배수는 과거 검산(밴드 적립 vs 정액, 워크포워드)이 이겼을 때만 — 코스피 PER 은 이익이 꺼질 때 튄다. 금액은 서버 · 지표 · 검산은 예측 · 화면은 투자 zone `/plan`. 루트 `F003-v2-band-accumulation-global-plan.md` |
| 2026-11-19 | **F003 v2 순서 1 예측**(`feat/f003-v2-s1-band-forecast`, `FC-REQ-029` 신규 · `DB-REQ-013` 개정). 사전등록 `band-accumulation@1`(결과 전 커밋) → @2(코스피 신선도 어긋남만). ECOS 코스피 PER · 배당 · 지수 · Coin Metrics 시가총액 · 가격 수집 · MVRV Z · PER 백분위(월 사이 추정) · 김프 · 52주 검산(배수 가중 − 정액, 블록 부트스트랩 90%) · 관문 · 실패 사례 · `forecast.accumulation_band` + 뷰. 첫 결과: BTC +11.5%p(−20.3 ~ +41.8) · 코스피 −0.5%p → 둘 다 관문 실패, 화면 배수 1.0. 루트 `F003-v2-s1-band-forecast-slice.md` |
| 2026-11-19 | **F003 v2 순서 2 서버**(`feat/f003-v2-s2-plan-server`, `SRV-REQ-020`~`022` · `DB-REQ-013` · `014` 개정 → in-progress · 짝 `FC-REQ-029` · `DB-REQ-036`). `plan` 컨텍스트 = portfolio 서비스(`ADR-006` §1 행). 서버는 금액만(기본액 × 예측 배수, 1,000원) · 배수 · 성적 · 실패 사례 · 김프는 예측 뷰. 경로 다섯 · 사람 표 둘 · 주 생성은 읽을 때 멱등(월요일 cron 은 맥이 꺼져 놓친다) · 예측 회차 전엔 굳히지 않음 · 예측 행에 밴드 표 + 주별 뷰. 실 DB: 월 130만 → 이번 주 15만 + 15만(둘 다 관문 실패 정액) · 김프 +2.94%. 루트 `F003-v2-s2-plan-server-slice.md`. 다음: 순서 3 화면 |
| 2026-11-19 | **F003 v2 순서 3 화면**(`feat/f003-v2-s3-plan-screen`, `BFF-REQ-019`~`021` · `FE-REQ-022`~`024` to-do → in-progress). BFF 경로 넷(계약 `@repo/core/plan` 글자 대조 · 게이트 fail-closed · 422 경계 숫자 전달) · 투자 zone `/plan`(큰 숫자 · 자산별 분해 · 근거 · 밴드 표 · 과거 성적 · 빗나간 때 · 김프 · 완료 체크 · 이번 달 · 월 적립액) · 머리 메뉴 "적립" · 홈 투자 카드 한 줄. 실화면 결함 1(더블 클릭 2회) 고침. 루트 `F003-v2-s3-plan-screen-slice.md`. |
| 2026-11-19 | **데스크톱 기능 닫기 — 성능 · 마이그레이션 REQ 정리**(`feat/web-perf-close`). 9월 성능 · 마이그레이션 REQ 18개(F003 `FE-REQ-025` · `BFF-REQ-022` · `SRV-REQ-023` · `DB-REQ-015` · `016` / F004 `SRV-REQ-027` · `DB-REQ-019` · `020` / F006 `FE-REQ-033` · `BFF-REQ-029` · `030` · `SRV-REQ-030` · `031` · `DB-REQ-023` · `024` / F000 `DB-REQ-002` · `004` · `SRV-REQ-011`)를 FR 마다 코드와 대조(충족 · 대체 · 측정 충족 · 범위 이동). 결함 하나 — 피드백도 같은 `ai_coach` 타입에 쌓여 피드백 한 건 뒤 저장 추천 카드가 계속 비던 것(키 접두사로 추천 · 점수 재료 조회 셋에서 뺌). 생성 기록 90일 보존(생성마다) · 코치 상세 병렬 · plan `no-store` · 거래 시트 지연 로딩(첫 진입 −8.6 kB). 취소 버튼 · 말풍선 memo · 구분선 transform 은 실측으로 불필요. 실측 전 경로 예산의 수 %. 루트 `WEB-perf-req-close-slice.md`. 다음: 순위 5 디자인 |
| 2026-11-19 | **`FE-REQ-047` 데스크톱 화면 틀 done**(`feat/fe-req-047-desktop-shell`)(§4-1 순위 5). 공용 내비 본문 한 곳에 패널(`#FBFCFD` · 모서리 12 · 여백 12) · 바탕 `#F4F5F8` · 토큰 `colors.desk` · `deskType` · 시스템 서체(`next/font` 제거) · 틀 `PageFrame`(1536 가운데 정렬 10화면 → 가득 찬 폭 · 사이드 312) · 투자 사이드(미리보기 없는 화면만) · 섹션 탭 진하기로만 · 필터 칩 · 상세 뒤로 + 이동 경로 · 표 탭 `?tab=` · 뒤로 스크롤 복원. 변경 금지 세그먼트 그대로 · 배경 행 표기. 실측 결함 둘(뒤로 판정 referrer · 스크롤 중간 값) 고침. 단 밖 글자 크기 래칫 시험. FR-6 → `FE-REQ-049` · FR-8 시세 띠 범위 밖. 루트 `F000-desktop-shell-slice.md`. 다음: `FE-REQ-049` 상세 |
| 2026-11-19 | **`FE-REQ-048` 데스크톱 홈 구현 1차**(`feat/fe-req-048-home-desktop`, to-do → in-progress). 리서치(참고 증권 웹 홈 실측 + 공개 자료 7) → 카드 2열(최대 560) · 사용자 3D 아이콘(가계부는 같은 화풍으로 새로) · 오른쪽 312 목록 행(시작하기 · 바로 적기) · 저축 팁 칸 뺌 · 빈 카드 작게. 3D 아이콘 8.2MB · 490KB → 10 · 9KB. 같이 `FE-REQ-064` — 시나리오 큰 숫자 44 → 24 · 100칸 점 빨강 · 회색(시안 대로). FR-9 웹뷰 목록 행 남음. 루트 `F000-home-desktop-slice.md` |
| 2026-11-19 | **F006 코치 대화 재설계**(`feat/f006-coach-chat-redesign`, `FE-REQ-030` · `031` · `SRV-REQ-028` · `029` · `BFF-REQ-027` · `028`). 가운데 한 줄 대화(720) · 답 본문 · 내 질문 말풍선 · 브리핑 카드 · 입력 박스 하나(Enter · Shift+Enter · 한글 조합) · 시작 질문 2×2 / 이어 묻기 3 · 출처 한 줄 · 면책 한 번 · PC 이동식 격자 → 고정 옆 칸. 같이 "이번 주 얼마" 답을 밴드 적립 주간 계획으로(전에는 "아직 없어요") — 링크 `plan` 계약 서버 · BFF · 화면. 루트 `F006-coach-chat-redesign-slice.md` |
| 2026-11-19 | **`FE-REQ-049` 종목 상세 재설계 done**(`feat/fe-req-049-detail-redesign`)(§4-1 순위 5). 049 알약 탭과 `FE-REQ-064` FR-12 4블록 충돌 →: 개요 탭 = 차트 → 한 장 패널(판단 · 3종 한 패널) · 펼침 → 탭(코인 일정 / 국내 호가 · 투자자 · 소식 · 일정) · 내 거래 = 오른쪽 고정 열 360(1280 미만 탭). 머리 2줄 88px(범위 막대 · 핵심 4칸 · [더 보기]) · `@repo/ui` `Tabs variant="pill"`(미끄러지는 선택 면) · `@repo/web-shared/ui` `DetailTabs` · 상세 패널 면 `detailPanel`. 같은 날 반영 — 한 장 패널 두 단 · 큰 숫자와 부채꼴 한 줄 · 해설 전체 폭, 팝오버 · 꺾쇠 · 누름 · 탭 등장. 코치 대화 정렬(제목 · 입력 · 옆 칸, `FE-REQ-030`) 같은 브랜치 다른 커밋. 국내 상세 2,934 → 2,385px · 번들 +2 kB. 루트 `F000-detail-redesign-slice.md`. 다음: `FE-REQ-060` 돈 관리 화면 |
| 2026-11-19 | **F006 코치 대화 보관 한도 · 무한 스크롤**(`feat/f006-coach-chat-history`, `SRV-REQ-028` FR-113 · `SRV-REQ-029` FR-49 · `DB-REQ-022` FR-85 · `BFF-REQ-027` FR-113 · `BFF-REQ-028` FR-49 · `FE-REQ-030` FR-128 · `FE-REQ-031` FR-25 정정 · FR-123). 질문 100개 · 90일 중 먼저 닿는 쪽까지(질문마다 정리 · 짝 보존) · 맨 위 보관 안내(숫자는 서버) · 미리 불러오기 600px · 측정 중 찾은 커서 되풀이 결함(BFF 가 틀린 커서를 버림 → 400). 600개 기준 DOM 2,457 → 1,005 · 불러오기 12.1 → 5.1초. 루트 `F006-coach-chat-history-slice.md`. 다음: `FE-REQ-060` 돈 관리 화면 |
| 2026-11-19 | **`FE-REQ-060` 돈 관리 화면 1단계 가계부**(`feat/fe-req-060-money-screens`, to-do → in-progress)(1 가계부 → 2 저축 → 3 팁 → 4 앱 웹뷰). 가계부 한 달 화면 = 요약 띠 · 날짜 묶음 쓴 내역 | 달력(그날 돈 · `?day=`) · 사이드(바로 적기 · 봉투 · 분류 가로 막대 · 착지 · 도구) · 예산 봉투 행 · 지출 적기 틀. 회색 상자 12곳 → 정보 상자. 공용 `SummaryBand` · `ListRow` desk · `Button` desk. 서버 · BFF 0. 루트 `MONEY-desktop-household-slice.md`. 다음: 2단계 저축 |
| 2026-11-19 | **`FE-REQ-060` 돈 관리 화면 2단계 저축**(`feat/fe-req-060-s2-savings`). `/goals` = 요약 띠 → 목표 행 \| 미리보기(`?goal=` · 넣기) · 사이드(나눠 넣기 · 저울 · 엽서 접힘) · 상세 = 머리 2줄 · `DetailTabs`(진행 · 기록 · 회고) · 고정 열 넣기 → 비상시. 띠 합이 응답에 없어 서버 `GET /api/savings/overview`(`SRV-REQ-045` FR-20 · 쿼리 2회) · BFF 그대로 전달(`BFF-REQ-047`) — 더하기만. 번들 +3 · +2 kB. 루트 `MONEY-desktop-savings-slice.md`. 다음: 3단계 금융 팁 |
| 2026-11-20 | **`FE-REQ-060` 돈 관리 화면 3단계 금융 팁**(`feat/fe-req-060-s3-tips`). `/tips` · 글 · 카드 모음 = 데스크톱 틀(공개 껍데기 1024 이상 본문 패널) · 목록 행(유효기한 오른쪽 · 폭 920) · 사이드(맞힌 카드 · 내게 맞춘 팁 — 새 feature `tips-for-me`, 기존 `for-me` 두 맥락). 썸네일 칸 정정(글에 그림 없음). 공개 글 +34 kB 를 찾아 서버 페이지 틀 입구 `@repo/web-shared/ui/frame`(레이어 예외 하나) → 118 → 121 kB · 같은 원인 가계부 지출 적기 −27 kB. 서버 · BFF 0. 루트 `MONEY-desktop-tips-slice.md`. 다음: 4단계 앱 웹뷰 모바일 배치 |
| 2026-11-20 | **대시보드 홈**(`feat/fe-req-048-home-card-preview`). `FE-REQ-048` FR-12 · 13 신설(카드 미리보기 — 목표 진척 · 날마다 쓴 돈 · 1개월 흐름, 빈 카드 예시 + 첫 행동, 둘째 줄 최근 기록 · 다가오는 일) · `BFF-REQ-046` FR-12 · 13(`preview` · `action` · `recent` · `upcoming`, 예산 따로 600 · 700ms, BREAKING 0) · `FE-REQ-060` FR-14 · 15(저축 목표 0개 템플릿 타일 · 가계부 본문 재배치 · 빈 달 시작 카드) · `FE-REQ-054` 레일 fixed · `FE-REQ-049` · `041` 호가 · 투자자 한 탭 · `FE-REQ-022` 설정 전 한 패널 · `FE-REQ-030` · `031` 시작 질문 카드. 짝 `BFF-REQ-027` · `047` · `048` · `FE-REQ-013` · `055` · `056` · `057`. 서버 · DB 0. 루트 `F000-home-dashboard-slice.md`. 웹뷰 390 은 `FE-REQ-060` 4단계 |
| 2026-11-20 | **`FE-REQ-060` 4단계 앱 웹뷰 모바일 배치 — `FE-REQ-060` · `FE-REQ-048` done**(`feat/fe-req-060-s4-webview-mobile`). 앱 웹뷰(UA `SALTApp/`) 가계부 · 저축 · 홈 = 흰 한 열 · 주인공 숫자 30 + 아래 줄 · 목록 행(원 40 · t5 · t7) · 가계부 세그먼트 넷(목록 · 달력 · 분류 · 봉투) · 하단 고정 "지출 적기" · "넣기" → 바텀 시트(뒤로 · 바깥 누름 · Esc 로 닫힘) · 목표 행 → 상세 push · 홈 카드 = 목록 행 + 시작하기 한 줄 배너(닫기) · 터치 44 · 글자 13 이상 · 글자 ×2 넘침 0. 같은 HTML 에 두 배치 — CSS 로 고름(수화 갈림 0). 모바일 글자 토큰 `appType`(웹뷰 선택자 안에서만 — 래칫 시험). 데스크톱 배치 변화 0 · 첫 로드 +1~2 kB. 서버 · BFF 0. 루트 `requirements/specs/done/MONEY-webview-mobile-slice.md`. 다음 칸은 §4-1 에서(순위 6 앱) |
| 2026-11-20 | **모바일 = PWA — RN 폐기**(`feat/pwa-mobile-zone`, `ADR-012` · `FEATURE-019` · 루트 `F019-mobile-pwa-global-plan.md` · 리서치 `requirements/reports/research/2026-11-20-pwa-mobile-zone.md`). 같은 origin `/m/*` 표면 zone 하나(`ADR-005` 개정) · 웹뷰 배치는 PWA 로 옮김 · 오프라인 = 마지막 화면 한 벌. 삭제: `RN-REQ-*` 49 · RN 규칙 3 · `FEATURE-007` · `BFF-REQ-031`~`034` · `SRV-REQ-032`~`035` · `DB-REQ-025`~`028` · `FE-REQ-061`(영상 안내 개편 — 문구만 "데스크톱으로 이동해 주세요"). 새 REQ `FE-REQ-071`~`073`(to-do). 다음: 순서 1 |
| 2026-11-20 | **F019 순서 1 — 휴대폰 PWA zone 골격 · `FE-REQ-071` done**(`feat/fe-req-071-pwa-zone-skeleton`). `apps/web-mobile`(`/m/*` · 3006 · 레지스트리 표면 zone) · 매니페스트 · 서비스 워커(범위 `/m/`, 정적 청크 · 오프라인 한 장만) · 하단 탭 넷(문서 이동 0) · `/m/login`(셸 로그인 폼을 `@repo/web-shared/layout/sign-in` 으로 내려 한 벌) · 데스크톱 zone 다섯 미들웨어 휴대폰 문서 이동 302(`@repo/core/mobile`, 대응표는 로그인만) · 레이어 `mobile-domain` · 휴대폰 글자 `appType` 래칫. Chrome 설치 진단 오류 0. 서버 · BFF 0. 실기기는 `QA-001` Q-7. 루트 `F019-s1-mobile-zone-slice.md`. 다음: 순서 2 `FE-REQ-072` |
| 2026-11-20 | **F019 순서 2 — 휴대폰 화면 옮기기 · `FE-REQ-072` done**(`feat/fe-req-072-mobile-screens`). 도메인 패키지 `src/mobile` 진입점(레이어 `mobile` — pages 형제) · `/m` 한 빌드의 `@/…` 는 `tsconfig` 폴백 배열(슬라이스 이름 유일 시험) · `/m/home`(BFF 카드) · `/m/goals` · `/m/goals/[id]` · `/m/household` · `/m/investments` · `/m/investments/[symbol]` · `/m/coach/report` · 대응표 다섯(+`except`) · 앱 웹뷰 계약(`SALTApp/` · 첫 스크립트 · `data-embed`) 지움 → `/m` 서버 HTML 표지 `data-surface` · 디자인 시스템 크기 표지 넷. 390 · 360 11화면 넘침 · 13 미만 · 44 미만 · ×2 잘림 0(결함 22곳 고침) · main 과 나란히 데스크톱 11화면 배치 변화 0 · 데스크톱 첫 로드 JS 22쪽 1~1.7 kB 감소. 서버 · BFF 0. 실기기는 `QA-001` Q-8. 루트 `F019-s2-mobile-screens-slice.md`. 다음: 순서 3 `FE-REQ-073` |
| 2026-11-20 | **F019 순서 2b — 휴대폰 탭 · 상세 안쪽 · `FE-REQ-074` done**(`feat/fe-req-074-mobile-tab-interiors`)(메모 순서: 탭 안쪽 디자인 → 데스크톱 개편 → `FE-REQ-073`). 저축 · 가계부 요약 = 금액 카드(아이콘 판 44 · 금액 22 · 바닥 줄) · 목록 판 44 · 모서리 12 · 낱말 단위 줄바꿈 · 투자 탭 바로가기 카드 · 바닥 회색 알약(`MobileShortcuts` · `DesktopViewFoot` — 홈과 한 벌) · 종목 상세 머리(이름 → 가격 30 → 등락 줄) · 상세 패널 = 흰 섹션(공용 `surface.css` `/m` 값) · 리포트 머리 겹침 0. 같이 고침: `AssetIcon` 대체 글자("KR" · "00") · 글자 래칫 `MOBILE_ROOT`. 390 · 360 9화면 넘침 · 오류 · 13 미만 0 · 데스크톱 대조 변화 0. 서버 · BFF 0. 루트 `F019-s2b-mobile-interiors-slice.md`. 다음: 데스크톱 같은 느낌 개편(새 REQ) → 순서 3 `FE-REQ-073` |
| 2026-11-20 | **시세 등락 기준 바로잡기 — `SRV-REQ-061` · `FE-REQ-075` done**(`fix/crypto-change-basis`) — `FE-REQ-074` 검증 2회차에서 찾음. 업비트 등락 · 고저는 당일(오전 9시) · 전일 종가 대비인데 LLM 프롬프트 · AI 입력 공개 · 화면이 "24시간"이라 불렀다(진짜 24시간은 거래대금). 계약 필드 이름은 그대로 · 원천 어댑터에 창 표 · 해설 문장 검사 `wrong_change_window`(저장 실문장 50 오탐 0) · 코인 상세 "당일 범위 · 24시간 거래대금" · 요약 기준 `CryptoDay`. 값 · 채점 변화 0. 루트 `MARKET-change-basis-slice.md`. 머지 뒤 `ops/salt.sh restart server` |
| 2026-11-20 | **데스크톱도 휴대폰 같은 느낌으로 1단계 — `FE-REQ-076` in-progress**(`feat/fe-req-076-desktop-mobile-feel`) · 범위 결정 "틀은 두고 부품만" · "투자는 안 해도 돼 나머지". `PageFrame surface="cards"`(패널 자리 회색 판 · 사이드 선 없음) · 공용 카드(흰 · 모서리 20 · 선 0 — 판 위 공용 패널도) · 아이콘 판 44 · 금액 카드 `SummaryBand icon` · 홈 카드 주인공 24 + 회색 알약(`@repo/core/labels` 한 벌) · 목록 행 판 40. 홈 · 저축 · 가계부 · 알림 · 설정. 1440 · 1280 · 1024 · 390 넘침 0 · 휴대폰 변화 0. 서버 · BFF 0. 루트 `F000-desktop-mobile-feel-slice.md`. 다음: 2단계(하위 화면 · 팁) → `FE-REQ-073` |
| 2026-11-20 | **데스크톱도 휴대폰 같은 느낌으로 2단계 — `FE-REQ-076` done**(`feat/fe-req-076-stage2-subscreens`). 하위 화면 9(목표 만들기 · 상세 · 지출 적기 · 예산 · 매달 · 챌린지 · 이야기 · 리볼빙 · 사람 장부) · 금융 팁 3 카드 판. 기능 폼 상자 10여 개를 `formBox` 한 벌로 — 판 위 흰 카드 · 카드 안 정보 상자를 판이 정함(휴대폰 값 그대로) · 판 위 대기 칸이 판과 같은 회색이던 결함 → `Skeleton` `data-skeleton`(탭 화면도) · 지출 적기 사이드 빈 목록 한 줄. 1440 · 1280 · 1024 선 상자 0 · 빈 · 로딩 · 실패 · 390 · 360. 팁 공개 화면은 가짜 응답으로(플래그 꺼짐 그대로). 서버 · BFF 0. 다음: `FE-REQ-073` |
| 2026-11-21 | **F011 날마다 다른 국내 장 시간**(`fix/kr-shifted-session`) — 수능일 · 새해 첫 개장일 장 시간을 날별 표로. `SRV-REQ-040` Changelog · `DB-REQ-033` Changelog(파일만) · 체크리스트 · 회고. 루트 `F011-kr-shifted-session-slice.md`. 계약 무변경 · 예측 후속은 범위 밖 |
| 2026-11-21 | **F011 날마다 다른 국내 장 시간 2단계 — 예측**(`fix/fc-kr-shifted-session`) — 일봉 공개 시각 날별(수능일 17:00 — 누수 고침) · 5분봉 그날 정규장 · 장 밖 봉 정리. `FC-REQ-009` 주인 · `FC-REQ-005` · `020` · `021` · `022` · `027` · `028` · `SRV-REQ-040` Changelog(파일만) · 체크리스트 · 회고. 루트 `F011-kr-shifted-session-slice.md` 2단계. 계약 무변경 |
| 2026-11-21 | **F019 순서 3 — 휴대폰 오프라인 마지막 화면 · 설치 안내 · `FE-REQ-073` done**(`feat/fe-req-073-mobile-offline-install`) · 진행 중 "모바일 배터리 신경써야". 홈 · 저축 · 가계부 표시용 글자 한 벌을 IndexedDB 에(키 화면 · 행마다 사용자 id — 다르면 0, 로그아웃 · 세션 죽음 · 새 로그인에 지움) · 오프라인 문서 이동은 서비스 워커 한 장의 인라인 스크립트가 "오프라인 · HH:MM 기준" 띠와 함께 · 받기 실패는 화면 안 "불러오지 못했어요" · 쓰기 막기(이유 한 줄 · 열린 시트 `fieldset disabled`) · 설치 카드(첫 진입 0 · iOS 그림 시트 `Illustration` `addToHome` · Android 설치 사건 · standalone 0 — 몸통은 보일 때 받는 청크). 서버 · BFF 변경 0. 오프라인 시험은 서비스 워커 요청까지 끊어야 한다(Playwright 플래그 — `mobile-design.md` §5). 배터리 후보(실시간 소켓 숨김 처리 · 글래스 흐림)는 범위 밖. `F019-s3-mobile-offline-install-slice.md` |
| 2026-11-21 | **F019 순서 3b — 휴대폰 배터리 · `FE-REQ-077` done**(같은 브랜치 `feat/fe-req-073-mobile-offline-install`). 간격 조회 14곳은 TanStack 기본(숨으면 멈춤)이라 그대로 · 실시간 소켓 숨김 쉼(휴대폰 10초 · 데스크톱 5분 — 실브라우저 10.0초 닫힘 · 숨은 동안 프레임 0 · 보이면 다시) · 하단 탭 흐림 측정(스크롤 GPU 작업 약 2.4배 · 버린 프레임 0 그대로). `F019-s3b-mobile-battery-slice.md` |
| 2026-11-21 | **F019 순서 4 — 휴대폰 웹 푸시 · `SRV-REQ-062` · `DB-REQ-046` · `BFF-REQ-056` · `FE-REQ-078` done**(`feat/f019-s4-web-push`). Kotlin notification 이 알림 한 건마다 그 사람 기기에 한 번(표시 먼저 · 30분 지난 것 0 · 410 지움 · 알려진 푸시 서비스 주소만) · 암호화 · VAPID 는 JDK 만(RFC 8291 부록 A 바이트 일치) · 잠금 화면 문장 종류마다 고정(금액 · 이름 · 종목 0) · BFF `/api/app/me/push` 셋 · 휴대폰 홈 알림 칸(설치 앱에서만 · 도메인 셋 = 데스크톱 설정 한 벌) · 서비스 워커 push · 열 때 대조. 실경로 11/11(설치 Chrome → BFF → Kotlin → FCM → 서비스 워커). 루트 `requirements/specs/done/F019-s4-web-push-slice.md` |
| 2026-11-26 | **`FE-REQ-062` 화면 움직임 done**(`feat/fe-req-062-interaction-motion`) → §4-1 칸이 다 끝나 남은 셋 중 고름. 토큰 `duration.hover` · `loop` · `easing.standard` · `staggerRow`(옛 `transitions` 지움 — 속성 없이 쓰여 `all`) · `@repo/ui/transition` · 데스크톱 전역 `:where()` 바닥값(호버 전환 · 버튼 누름 · 본문 목록 행 차례 등장) · 막대 열한 곳 `transform` 차오름 · `ProgressBar` `scaleX` · 스켈레톤 반짝임 · 요약 주인공 숫자 굴림(`RolledText`) · 차트 드러남(SVG 바깥 `clip-path` — 안쪽 사각형은 레이아웃 70 → 248 이라 버림 · 캔버스 rAF) · `FilterTabs` 미끄러짐(시세 표 필터가 대기 분기에 다시 마운트되던 결함 고침) · `RouteMain` 같은 zone 본문 투명도. 15화면 전환 44% → 100% · `all` 180 → 0 · 레이아웃 전환 2 → 0. 기계 검사 `motionBudget.test.ts`. 걸친 REQ 20. 서버 · BFF 0. 루트 `F000-interaction-motion-slice.md` |
| 2026-11-26 | **서버 S4a — 밴드 적립(plan) → Kotlin portfolio**(`feat/srv-req-049-s4-portfolio`) → §4-1 칸이 다 끝나 남은 둘 중 S4. `SRV-REQ-049` to-do → in-progress(FR-1 밴드 적립 · FR-7 옛 Express `src/plan` 2,246줄 삭제) · `DB-REQ-036`(plan 표 둘 Flyway 주인 · `svc_portfolio` 로그인 · 예측 뷰 둘 SELECT · 가져오기 대조 0 · 0) · `SRV-REQ-028` · `029`(코치 답 재료 = 요청마다 받은 사실 `X-Salt-Weekly-Plan`) · `BFF-REQ-027` · `045` · `046` · `FE-REQ-055`(이름표 `portfolio`). 파일만 걸침 13. 그림자 0(읽기가 쓴다 — 은퇴 경로) · 응답 · 오류 코드 무변경. 옛 public 표 drop `20261126100100` 적용(덤프 · 복원 시험) · 지연 `/plan/weekly` p95 5ms · 설정 실화면. 규칙 `msa-services.md` · `server-architecture.md` 레지스트리 · `kotlin-platform.md` §4. 루트 `MONEY-S4a-portfolio-plan-slice.md` |
| 2026-11-26 | **데스크톱 홈 대시보드 · 저축 목록 채우기 · 머리 간격**(`feat/fe-home-desktop-polish`) · 배치 A. `FE-REQ-048` FR-14~18(숫자 띠 · 같은 꼴 세 줄 · 그래프 늘 · 시장 · 코치 브리핑 · 증시 일정 · 최근 알림) · `FE-REQ-060` FR-16(이번 달 계획 대비 · 도달 예상) · `BFF-REQ-046` FR-14(`GET /api/app/home/market`) · `FE-REQ-054` 머리 60. 파일만 걸침 6 · 서버 0. `/home` 168 → 176 kB · `/goals` 163 → 166. 규칙 `screen-desktop.md` 머리 · 대시보드 행. 루트 `F000-desktop-dashboard-slice.md` |
| 2026-12-01 | **F016 국내 제목 구멍**(`fix/kr-news-title-gap`) — 맥 수면 4일(11-27 17:01 ~ 12-01 08:25) 뒤 점검에서 국내 시황 · 공시 제목만 영영 빈 것을 찾음(11-30 160건 · 평일 1,800건 안팎). 매분 수집은 최신 5쪽 앞을 버리고 1년 백필은 가장 이른 제목보다 뒤로만 간다. `SRV-REQ-064` 신규 in-progress — 구멍을 적고(`kr_news_title_gap`) 백필 회차에서 먼저 메운다. 루트 `requirements/specs/in-progress/F016-kr-news-title-gap-slice.md` |
| 2026-11-26 | **F017 해설 지난 날**(`feat/ai-commentary-history`). `SRV-REQ-063` · `BFF-REQ-057` · `FE-REQ-079` 신규 in-progress. 원인: 해설 지문에 날이 없어 판정이 같으면 큰 하락 날에도 새 해설 0 · 보존 5벌 · 재료에 최근 흐름 없음. 루트 `requirements/specs/in-progress/F017-explanation-days-slice.md` |
| 2026-12-02 | **F016 국내 제목 1년 백필 헛돌기**(`fix/kr-news-backfill-floor`) — 수집 점검에서 1년 백필이 11-20 부터 10-28 위치 · 매분 새 0건인 것을 찾음. 시황 제목 TR 직접 호출로 원천이 시각 `000000` 을 그날 맨 끝으로 읽는 것을 확인(원천은 2025년까지 준다). `SRV-REQ-065` 신규 in-progress — 쪽 입력 `krNewsPageCursor`(자정 → 전날 235959) 세 곳 공용 · 백필 위치는 뒤로만. 같은 날 `SRV-REQ-064` 이미 난 구멍 닫힘 확인(0행 · 11-30 3,010건) |
| 2026-12-02 | **`OPS-006` 백필 모니터 — 신규 to-do**. 백필 아홉 목록 · 멈춤 판정(회차는 도는데 위치가 그대로 — 11-20 헛돌기) · 읽기 전용 · `ops/salt.sh` 상시. 발견: `salt-server.log` 11-20 에서 멈추고 `.log.1` 이 재기동마다 새로 시작해 11-20 ~ 12-02 서버 로그가 없음(별도 `SRV-REQ` 후보) |
| 2026-12-02 | **`OPS-006` 개정 — 전체 수집 모니터**(`docs/ops-006-collect-monitor`). 딥리서치 넷(수집기 전수 · 데이터 관측 · 대시보드 UX · 그라파나 대 자체 앱) → 자체 앱 결정. 실측 결함: 로그 회전(`ops/lib-run.sh`) · 예측 `target_weight_live` LedgerMismatch · `market_sentiments` 11-16 뒤 멈춤 · `price_history` 크기 정정(1.5GB, 12GB 는 `forecast.price_bar`) |
| 2026-12-02 | **`OPS-007` 로그 회전 결함 done**(`fix/ops-007-log-rotation`) — `OPS-006` 수집기 전수 조사에서 발견. 날짜 파일 + 링크 · 옛 기준 파일 보관 · 14일. 시험 `ops/lib-run.test.sh` 8/8 · 변이 6/8 실패 · 뉴스 · 서버 재기동 실측(옛 20 MB · 4 MB 보관) |
| 2026-12-02 | **`OPS-006` 수집 모니터 구현 → in-progress**(`feat/ops-006-collect-monitor`) — `ops/collect-monitor/` 59줄 판정(활동 시간 신선도 · 백필 헛돌기 · 공통 원인 억제 · 상태 바뀔 때만 알림) · 원장 · 로그 꼬리 · JSONL 30일 · 화면. `salt.sh` 의 신선도 · 로그 줄을 모니터로, OPS-003 · 004 SQL 문턱을 변수로. 시험 21 · 표본 10/10. 첫 알림: 예측 F1 · F2 · F3 중단(기존 결함). 장중 실화면 남음 |
| 2026-12-02 | **`BFF-REQ-058` 시세 null 가드**(`fix/bff-req-058-price-null-guard`) — 수집 모니터 W1(12-02 15:06 RITUAL 상장 뒤 서버 500). 티커 불변식 · 워커 거름 · 경계 12 · 변이 4/4 |
| 2026-12-02 | **실행 원장**(`feat/srv-req-066-collector-run`, 신규 `SRV-REQ-066` · `DB-REQ-047`). 스케줄 회차마다 한 행 · 진척 보고 · 모아 쓰기 · 30일. 실측 `kr-news-backfill` 위치 전/후 · skipped. 짝(파일만) `DB-REQ-017` · `040` · `SRV-REQ-040` · `051` · `057` |
| 2026-12-02 | **F017 코인 회사 사정 결함**(`fix/srv-req-072-coin-news-coverage`, 신규 `SRV-REQ-072`). 패널 칸 코인 회사 사정 결함 76/100 · 본문 덮임 허용 75% 원인 넷 실측(태그 결함 · 제목 경로 지연 · 사실 중복 · 원천 공백). 태그 규칙 한 곳 · 매체 RSS 제목 · 주소당 추출 한 번 · 덮임 셈. 루트 `F017-coin-news-coverage-slice.md`. 짝(파일만) `DB-REQ-033` · `SRV-REQ-006` · `048` · `053` · `054` · `055` · `057` · `058` · `OPS-004` |
| 2026-12-02 | **KIS 한도 초과율**(`fix/srv-req-071-kis-rate-limit`, 신규 `SRV-REQ-071`). 원인 증거 · 재생 시뮬레이션(실제 페이서 · 모형 셋 · 로그 5일 재생) · 새 신호만 쉬기 · 감속 창 스위치(기본 꺼짐). ≤ 1% 는 결정 대기(대기 · 받는 양과 맞바꿈). 짝(파일만) `SRV-REQ-006` · `040` · `048` · `051` · `057` · `FC-REQ-020` |
| 2026-12-03 | to-do `BFF-REQ-150` — BFF 린트(지금 `strict` 타입 검사 · 테스트뿐, 린트 명령 · 도구 없음). 기존 경고 47건 정리 · 서버와 같은 ESLint 9 설정 · `?? 0` 같은 BFF 규칙을 기계로 |
| 2026-12-03 | **BFF 린트**(`feat/bff-150-lint`, `BFF-REQ-150` done) — `npm run lint`(경고도 실패) · 기존 47건 + 17건 정리 · 컨트롤러 · 라우터의 서버 직접 호출 3파일을 서비스로 · 금액 기본값 `?? 0` 막음. 기존 8곳은 to-do `BFF-REQ-151`. 같이: done 검사가 스펙 `구현:` 줄로 맡은 파일 · 옮긴 줄을 센다(`F000-done-guardrails`). 루트 `requirements/specs/done/F000-bff-lint-slice.md` |
| 2026-12-03 | **금액 기본값 0 정리**(`fix/bff-151-amount-zero-default`, `BFF-REQ-151` done) — 적립 계획 · 행동 거울 뷰모델 8곳이 모르는 금액을 `null` 로. 적립 화면 `-` · 행동 거울 `—` · 적립 한도를 모르면 저장을 막음. 린트 예외 주석 0. 루트 `requirements/specs/done/F000-amount-zero-default-slice.md` |
| 2026-12-04 | **뉴스 북마크 화면**(`feat/fe-428-news-bookmark-ui`, `FE-REQ-428` done) — 뉴스 줄 오른쪽 끝 · 모달 머리 북마크 버튼(코인 기사만 · 로그인일 때만 · 낙관적, 실패면 되돌림 + 알림) · 저장한 뉴스 화면 `/investments/bookmarks`(투자 머리 메뉴 "저장한 뉴스" · 최근 저장 순 · 더 보기). 엔티티는 버튼 자리만 열고(`NewsActionProvider`) 기능 `toggle-news-bookmark` 가 채운다. 휴대폰 이동 예외 한 줄. 루트 슬라이스 `F000-news-bookmark` done |
| 2026-12-04 | **가계부 지난달 적중**(`feat/fe-429-household-landing-box`, `FE-REQ-429` done) — 이미 있던 이번 달 끝 상자를 월 화면 요약 띠 아래로 되살림(11-20 개편에서 사이드를 줄이며 빠졌다). 구간 숫자는 요약 띠에만 · 지난달 같은 날 구간 적중 · 빗나감 · 못 낸 이유 · 맞은 기록 · 지난 달은 한 줄. 임시 계정 실데이터로 상태 여섯 확인, 말일만 12-31. 찾은 것: 매일 같은 금액이면 서버 구간이 한 점(범위 밖). 루트 `requirements/specs/in-progress/MONEY-desktop-household-slice.md` |
| 2026-12-04 | **내 기준 폼 투자금 칸 · 안내**(`fix/fe-430-risk-budget-hint-copy`, `FE-REQ-430` done) — 목표 비중을 말하던 안내 두 곳을 고치고 투자금 칸을 뺐다. 투자금은 화면에서 빠진 목표 비중 계산만 써서 적어도 바뀌는 화면이 없었다(스펙 초안 문구 "게이지와 거래 크기 계산이 써요"는 서버와 달라 고쳐 씀). 저장된 투자금은 보내지 않아 남는다 — 실데이터로 확인. 루트 `requirements/specs/done/F010-slice5-target-weight-slice.md` |
| 2026-12-04 | **done 전 검사 7번**(`chore/dev-001-validate-rows`, DEV-001) — done 으로 옮긴 프론트 REQ 체크리스트에 validate 스킬 행(로딩 · 실패 · 로그아웃 · 폭 다섯 · 390 · 360 · main 대조 · 범위 밖)이 결과나 사유와 함께 없으면 실패. 스킬로 넣은 바로 다음 REQ 에서 행이 빠졌다. 루트 `requirements/specs/done/F000-done-guardrails-slice.md` |
| 2026-12-03 | **뉴스 북마크 API**(`feat/bff-148-news-bookmark-api`, `BFF-REQ-148` done) — `/api/app/news/:id/bookmark` 저장 · 해제(204) · `/api/app/news/bookmarks` 목록(미리보기 모양 · 상한 50). 재확인에서 동시 저장 500 을 찾아 서버 저장을 한 문장(`skipDuplicates`)으로. 같은 모양 관심 종목은 to-do `SRV-REQ-249`. 머지 뒤 재기동한 서버에서 동시 저장 60번 전부 성공. 화면은 `FE-REQ-428` 남음. 루트 `requirements/specs/in-progress/F000-news-bookmark-slice.md` |
| 2026-12-02 | **코인 판단 입력 셋**(`fix/srv-req-067-069-coin-judgment-inputs`, 신규 `SRV-REQ-067` · `068` · `069` in-progress). 시세 반영 null 행 건너뜀(두 내부 경로 한 경계) · 코인 판단 고정 유니버스(`rule-ic@1` 의 상장 60일 · 거래대금 상위 30) · 심리 매시 계산 + 신선도 120분 · 시간대 없는 열 raw 비교 9시간 결함. 빈 원장 날(11-21 ~ 12-02)은 되살릴 수 없음. 짝(파일만) `DB-REQ-033` · `SRV-REQ-007` · `008` · `024` · `048` · `053` · `055`. 루트 `F010-coin-judgment-inputs-slice.md` |
| 2026-12-02 | **F017 KIS '인포스탁' 모음 원천**(`fix/srv-req-070-infostock-source`, 신규 `SRV-REQ-070` in-progress) — 수집 점검에서 본문 덮임(켜진 매체) 18% · 80% 가 `kr/infostock/unmatched`. 별칭이 KIS 제공처 '인포스탁' 을 인포스탁데일리에 묶어 RSS 에 없는 자동 속보가 분모에 들었다. 잇기 판정이 귀속을 정한다(RSS 에 있는 기사 14일 92건은 그대로 덮임) · 공시 경로 셈은 키 없어 범위 밖. 걸침 `SRV-REQ-058` · `OPS-004` |
| 2026-12-02 | **F008 이웃 함수 허브 성능 done**(`fix/fc-req-031-hub-neighbors-perf`, 신규 `FC-REQ-031` · `DB-REQ-048`) — 허브 성능 시험 실패(BTC 2홉 290ms) 원인 CTE 조인 위치(점 수²). 함수 둘 다시 씀 · 적용 · 결과 diff 0 · 허브 2홉 p95 82ms. 짝(파일만) `FC-REQ-023` · 규칙 `ontology.md` §6 한 줄 |
| 2026-12-02 | **`FC-REQ-030` 라이브 원장 늦은 봉 → in-progress**(`fix/fc-req-030-ledger-pending-bar`). `OPS-006` 첫 알림(예측 F1 · F2 · F3)을 따라감: 맥 수면으로 일봉이 40시간 늦어 원장에 `missing_bar` 5행 → 매일 `LedgerMismatch`. 결과는 as_of 까지의 봉이 t+7 에 닿은 뒤에만 · `source_status` 전부 실패일 때만 실패(다섯 작업 통일) · 바이낸스 현물 대상 현물 거래 중만(실패 44 → 0). 시험 원장 7 · 판정 9 · 실 DB 1 · 픽스처 1. 짝(파일만) `FC-REQ-005` · `008` · `013` · `014` · `017` · `DB-REQ-017` · `OPS-002` |
| 2026-12-02 | **국내 5분봉 다시 받기**(`fix/srv-req-073-minute-refetch`, 신규 `SRV-REQ-073` · `DB-REQ-049` in-progress) — 원장 · 실제 유스케이스 읽기 전용 재현으로 원인 다섯(마감 뒤 오늘 · 마감 분봉 없는 날 · 거래 정지일 · 합류 백필 · 빌린 락 진척). 받음 표 · 규칙 표 17 · 경계 6 · 원장 3 · 변이 7/7. 마이그레이션 미적용(적용 → 재기동 순서). 루트 `OPS-kr-minute-refetch-slice.md`. 짝(파일만) `SRV-REQ-040` · `066` · `DB-REQ-033` · `040` |
