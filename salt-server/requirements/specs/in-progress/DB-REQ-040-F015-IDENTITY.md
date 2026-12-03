---
id: DB-REQ-040
feature: F015
area: db
kind: SCHEMA
title: "플랫폼 > 셸 identity 스키마 정의"
priority: high
labels: [스키마 정의, 플랫폼]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-home-onboarding.md
---

## Summary

`identity` 스키마의 사용자 · 초대 코드 · 도메인 선택 · 삭제 기록 · 서명 키 · 사용 계측 표와, 알림 설정과 민감 정보 등급 주석의 위치를 정의한다.

`User` · 초대 코드 · 온보딩 상태를 `identity` 스키마로 옮기고(서버 S3), 돈 관리 앱 셸에 필요한 설정을 더했다. 계정은 `svc_identity` 이고 Flyway V1~V5 가 쓴다.

## Data Definition

### user · invite_code — 사용자와 초대 코드 이동 (FR-1, FEATURE-015 FR-1)

| 항목 | 내용 |
|---|---|
| 이동 대상 | `user` · `invite_code`(`invite_codes` · `invite_code_attempts` 포함) 를 `DB-REQ-036` 에 따라 옮긴다 |
| Flyway | identity V2. 열 뜻 그대로, 시각은 timestamptz, `invite_codes` FK 는 커밋 때 검사한다 |
| 가져오기 | 관리자 `salt-platform/db/identity-import.sql`(대조 · 되돌리기 SQL 포함) |
| 옛 표 | drop 은 Prisma 마이그레이션이 한다. 가드: identity 에 다 있지 않으면 멈춘다. 로컬 운영에는 적용했다 |
| 온보딩 상태 | 옛 3스텝 상태는 저장된 적이 없다(요청마다 계산). 은퇴했고 새 온보딩 상태는 `user_domain_pref` 에 있다 |

### user_domain_pref — 도메인 선택 · 홈 카드 (FR-2, FEATURE-015 FR-1 · 2)

identity Flyway V1.

| 컬럼 | 설명 |
|---|---|
| 사용자 | 사용자 하나에 한 행 |
| 고른 도메인 | savings · household · invest. 쉼표 키 목록 + 모양 CHECK |
| 홈 카드 순서 · 숨김 | 쉼표 키 목록 + 모양 CHECK |
| `onboarded_at` | 온보딩 끝 |

### notification_pref — 알림 설정 (FR-3, FEATURE-015 FR-4)

- 도메인별 켬/끔이며 기본은 꺼짐이다(행이 없으면 꺼짐). F000 FR-50 알림 종류 게이트를 도메인 축으로 확장했다.
- 주인은 identity 가 아니라 notification 스키마(`notification.notification_pref`)다. 이벤트를 받을 때마다 읽는 쪽이 notification 이라서다(`msa-services.md` §4).

### account_deletion_log — 삭제 기록 (FR-4, FEATURE-015 FR-3)

identity Flyway V3.

| 컬럼 | 설명 |
|---|---|
| id · 시각 | 삭제 시각 |
| `counts` | `jsonb` — 서비스 → 표 → 행 수 |

- 사람을 가리키는 값(id · 이메일)은 없다.
- 내보내기 요청 표는 만들지 않는다. 파일을 저장하지 않고 요청한 응답으로 내려 보내 만료할 사본이 없다.

### signing_key — 서명 키 (FR-5, 아키텍처 S3)

- JWKS 키 id · 공개키 · 활성 구간(키 교체 · 이중 검증 기간)을 둔다.
- 공개 부분만 저장한다(개인키는 환경 변수뿐). `kid` 는 RFC 7638 지문이다.
- 기동 때 지금 키를 등록하고, `retired_at` 전까지 JWKS 에 낸다.

### 민감 정보 등급 — 표 주석 (FR-6, FEATURE-015 FR-5)

별도 표 `data_classification` 은 만들지 않는다. 표 단위 등급 주석을 쓴다.

| 항목 | 내용 |
|---|---|
| 형식 | `COMMENT ON TABLE … IS '<record\|financial\|sensitive>: <설명>'` |
| 쓰임 | 공개 문서의 원천 |
| 표 단위인 이유 | 사람 화면은 "무엇을 저장하나"를 묻는다. 열 단위로 나누지 않는다 |
| AI 입력 | LLM 전송 허용 칸 대신 AI 입력 목록은 코드가 쥔다(`SRV-REQ-048` FR-6) |
| 적용 | Flyway 여섯(가계부 V10 · 저축 V5 · identity V4 · 알림 V2 · 팁 V3 · ping V2) + Prisma `20261113090000_data_classification` |
| 바탕 | 서비스마다 "사람 행 / 개인 데이터 아님(이유)" 목록(`UserRows`)이 스키마의 모든 표를 덮는다(종단 테스트, S3c) |

### usage_day — 도메인 사용 계측 (FR-7, FEATURE-015 FR-6)

identity V5.

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `user_hash` | varchar | sha256 hex, CHECK |
| `on_day` | 날짜 | KST. 인덱스 있음 |
| `shell_domain` | varchar | 카드 넷 CHECK |
| `kind` | varchar | visit · card_click |
| `times` | 숫자 | 횟수 |

- 기본키는 네 칸(`user_hash` · `on_day` · `shell_domain` · `kind`)이라 하루 한 행 upsert 다. 시각 · 금액 칸은 없다.
- 열은 varchar 다(jOOQ 코드 생성이 text 키를 못 읽는다).

### 계약 영향

- 서버 `SRV-REQ-048`

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. FR 표를 표별 정의로 풀었다
  - 수용 기준(이전 본문): 기존 사용자 · 초대 코드 행 수 이동 전후 같음 — 완료(2026-11-12 S3b, 사용자 5 · 코드 6 · 시도 6, 두 번 돌려도 같음). 알림 설정 행이 없는 사용자는 모든 도메인 꺼짐 — 완료(2026-11-06 S2c). 삭제 기록에 사람을 가리키는 값 0 — 완료(2026-11-12 S3c, 종단 테스트 · 실스택). 내보내는 사람 표 전부 등급 주석 — 완료(2026-11-13 S3d, 플랫폼 종단 `unclassified()` 0 · Express 마이그레이션 SQL 대조). 계측 표에 금액 · 시각 · 사람 id 칸 0 — 완료(2026-11-13 S3d, `usage_day` 모양 · CHECK)
  - 정정: FR-1 은 `onboarding_state` 이동과 `legacy_step` 보존을 하려 했으나 3스텝 상태가 저장된 적이 없어 은퇴(2026-11-06 S3a). FR-4 은 `data_export_request`(요청 시각 · 형식 · 상태 · 만료, 파일은 24시간 뒤 삭제)를 만들려 했으나 만들지 않음. FR-6 은 `data_classification`(스키마.테이블.열 → 등급 · LLM 전송 허용)을 만들려 했으나 표 주석으로 대체(2026-11-13 S3d, 표를 만들 때 고칠 곳이 둘이면 갈라진다)
  - 확인: FR-1 이동 2026-11-12 S3b(`MONEY-S3b-identity-accounts`), FR-2 2026-11-06 S3a(커밋 `fc0207cb`), FR-3 2026-11-06 S2c, FR-4 2026-11-12 S3c(`MONEY-S3c-identity-my-data-slice`), FR-5 2026-11-12 S3b, FR-6 · 7 2026-11-13 S3d(`MONEY-S3d-identity-classify-usage-slice`). 로컬 운영 DB 적용
- **2026-12-02**: 실행 원장 짝(`feat/srv-req-066-collector-run`) — `prisma/schema.prisma` 에 `CollectorRun` 모델 — 사람 행 아님(user_id 없음), 이 REQ 의 분류 대상 아님. 근거 `SRV-REQ-066`
- **2026-12-01**: 파일만 걸침(`fix/kr-news-title-gap`) — `schema.prisma` 에 `KrNewsTitleGap` 모델 추가(`SRV-REQ-064`). 이 REQ 동작 변경 0
- **2026-11-26**: S4a 파일만 걸침 — Prisma schema 모델 둘 삭제. 이 REQ 의 동작 변경 0. 루트 `requirements/specs/in-progress/MONEY-S4a-portfolio-plan-slice.md`
- **2026-11-19**: F003 v2 순서 2 짝(`feat/f003-v2-s2-plan-server`, 파일만 걸침) — `salt-server/prisma/schema.prisma` 에 plan 모델 둘. 이 REQ 의 동작 변경 0. 루트 `F003-v2-s2-plan-server-slice.md`
- **2026-11-19**: 파일만 걸침(`feat/f006-pc-panel-grid`) — `schema.prisma` 에 `PanelLayout` 모델 추가(이 REQ 표 무변경). 이 REQ 동작 무변경
- **2026-11-18**: F006 대화 2단계 짝(`feat/f006-coach-conversation-s2`) — `schema.prisma`(머리 주인)에 `CoachMessage.cardPayload` · `insightId` · `InvestmentInsight.coachMessages` 관계(주인 `DB-REQ-021`). identity 표 변경 0
- **2026-11-18**: 이 REQ 머리의 파일에 F006 코치 대화 1단계가 더해졌다(대화 경로 · 메뉴 한 줄 · 엔드포인트 등) — 이 REQ 범위 · 계약 변경 0. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md`
- **2026-11-17**: F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`) — 짝(공유 파일 `schema.prisma`) — 새 표 `dart_earnings_filing` · `dart_earnings_sync`(사람 행 아님 · `user_id` 없음) · `news_ai_body.refetched_at`
- **2026-11-16**: F017 v4 순서 5 짝(루트 `requirements/specs/in-progress/F017-v4-stage5-ontology-slice.md`) — `schema.prisma`(머리 주인)에 `CauseSnapshot`(`cause_snapshot` — 시장 층 · 사용자 열 0 · 불변) · 마이그레이션 `20261116200000_cause_snapshot` · `20261116200100_forecast_ontology_cause`(forecast 스키마) — identity 모델 무변경
- **2026-11-14**: `schema.prisma` 끝에 `news_*` 표 다섯 모델을 더함(`SRV-REQ-058` 2a) — 이 REQ 의 identity 모델 무변경
- **2026-11-13**: `OPS-004` 짝 — `schema.prisma`(머리 주인)에 `PanelCellCheck`(`panel_cell_check` — 시장 층 · 사용자 열 0 · 30일) · 마이그레이션 `20261113200000_panel_cell_check`(표 하나 · 인덱스 하나 — 되돌리기 = 표 지우기)
- **2026-11-13**: 서버 S3d(루트 `requirements/specs/done/MONEY-S3d-identity-classify-usage-slice.md`): FR-6 done(정정 — 표 주석) · 새 FR-7 `usage_day` done. 로컬 운영 DB 적용
- **2026-11-12**: 서버 S3c(루트 `requirements/specs/done/MONEY-S3c-identity-my-data-slice.md`): FR-4 done(삭제 기록 V3 · 내보내기 요청 표 정정 — 만들지 않음). 발행 원장 둘의 계정 삭제 예외(저축 V4 · 가계부 V9). 로컬 운영 DB 적용. FR-6 은 S3d
- **2026-11-12**: 옛 public 표 drop 마이그레이션 로컬 운영 적용(사용자 승인). FR-1 남은 것 0
- **2026-11-12**: 서버 S3b(`MONEY-S3b-identity-accounts`): FR-1 이동 · FR-5 서명 키 done. 로컬 운영 DB Flyway V2 · 가져오기 적용. 옛 public 표 drop 마이그레이션은 승인 대기. 수용 기준 1 충족
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): FR-2 done(`identity.user_domain_pref`) · FR-1 정정(옛 3스텝 상태 보존 불필요 — 은퇴). 로컬 운영 DB 적용(`svc_identity` 로그인 · Flyway V1). 커밋 `fc0207cb`
- **2026-11-06**: 서버 S2c(notification, 루트 `requirements/specs/done/MONEY-S2c-notification-slice.md`): to-do → in-progress. FR-3 done · 주인 정정(identity → notification 스키마). 수용 기준 2 충족. 나머지는 S3
- **2026-10-30**: 신규(to-do)
