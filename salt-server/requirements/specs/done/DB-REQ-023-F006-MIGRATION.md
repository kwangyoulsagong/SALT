---
id: DB-REQ-023
feature: F006
area: db
kind: MIGRATION
title: "코치 > 대화 · 패널 배치 마이그레이션 스키마 정의"
priority: high
labels: [스키마 정의, 코치, db, migration, conversation, fx-kind]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F006 코치 대화와 PC 패널 배치를 만드는 마이그레이션 세 개의 순서 · 되돌리기 · 보존 규칙을 정의한다. 새 표만 만들고 기존 데이터를 건드리지 않아 위험이 낮다.

마이그레이션은 `20261118300000_coach_conversation`(대화 · 메시지), `20261118400000_coach_message_card`(메시지 카드), `20261119100000_panel_layout`(패널 배치)이고 모두 적용됐다. 아카이브는 `DB-REQ-021` FR-11 로 옮겼다.

## Data Definition

### 마이그레이션 순서

| 단계 | 이름 | 내용 | 롤백 |
|---|---|---|---|
| M1 | `20261118300000_coach_conversation` | `coach_conversations` · `coach_messages` 신설 | 표 drop |
| M2 | `20261118400000_coach_message_card` | `coach_messages` 에 `card_payload` · `insight_id`(FK `ON DELETE SET NULL`) 추가 | 컬럼 drop |
| M3 | `20261119100000_panel_layout` | `panel_layouts` 신설 | 표 drop |

| 항목 | 내용 |
|---|---|
| 새 표만 (FR-1) | M1 ~ M3 은 새 표 · 새 컬럼만 만든다. 한 릴리스에 배포할 수 있다 |
| 순서 (FR-2) | M2 는 M1 뒤여야 한다(FK) |
| `insightId` FK (FR-3) | `onDelete: SetNull`. insight 정리가 대화를 지우지 않는다 |
| 덤프 (FR-5) | drop 이 없어 `pg_dump` 는 필수가 아니다 |

### 보존 규칙

| 항목 | 내용 |
|---|---|
| 자동 삭제 (FR-24) | 실제 삭제는 사용자 요청 때만 한다. 자동 삭제는 0건이다(Must) |
| 아카이브 | `DB-REQ-021` FR-11 이 주인이다(`archivedAt`) |

### 추천 질문은 DB 에 두지 않는다

추천 질문 4개("지금 팔아야 하나?" · "이번 주 얼마 넣을까?" · "내 포트폴리오 위험한가?" · "내가 뭘 잘못했나?")는 프론트 문구다.

| 항목 | 내용 |
|---|---|
| 위치 (FR-30) | DB 에 두지 않는다. 문구는 프론트 `features/ask-coach/model/messages.ts` 에 있다 |
| 이유 (FR-31) | 질문 문구는 UI 문구이고 사용자별로 다르지 않다. DB 에 두면 i18n 정책(금지 표현 검사)을 벗어난다 |

### 되돌리기

| 단계 | 롤백 |
|---|---|
| M1 · M2 · M3 | 표 · 컬럼 drop. 대화 데이터가 손실되므로 사용자에게 알려야 한다(FR-40) — 배포 뒤 되돌리려면 `pg_dump` 가 필요하다 |

| 항목 | 내용 |
|---|---|
| 끄기와 drop (FR-41) | 대화 기능을 끄는 것과 표를 drop 하는 것을 구분한다. 끄기는 경로 해제로 충분하다. drop 전 덤프는 `performance-database.md` 규칙이다 |
| 기존 데이터 (FR-54) | 포지션 세그먼트는 마이그레이션이 없다 — `PortfolioTransaction` 을 그대로 쓴다 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. Acceptance Criteria · 의존 · 열린 질문 · 정리 표 · 은퇴한 단계를 Changelog 로 옮겼다
  - 구현: 본문 마이그레이션 이름을 실제 적용된 `20261118300000_coach_conversation` · `20261118400000_coach_message_card` · `20261119100000_panel_layout` 로 썼다(옛 계획 이름은 아래)
  - 옛 계획 이름: M1 `20260909_coach_conversation`(`CoachConversation` 신설 + `User` 역참조) · M2 `20260909_coach_message`(`CoachMessage` 신설 + FK 3개) · M3 `20260909_panel_layout`
  - 은퇴한 단계 M4 `20260909_fx_kind_current`(보류 2026-09-21 — `FxRate` 가 없다, `ADR-002`, 감사 Q2 이후) · FR-4 · FR-10 · FR-11 · FR-12 · FR-13 · FR-14 · FR-15: `FxRate.kind = 'current'` 추가(`fx-rate.worker` 가 `settlement_base` 와 `current` 둘 다 수집 · 1시간마다 · `@@unique([base, quote, rateDate, kind])` · 최신값만 남음 · 총자산은 `kind = 'current'` 최신 행 · `current` 가 없으면 `settlement_base` 로 폴백하지 않고 `degraded`). 환율은 미국 주식 착수 때
  - 은퇴한 단계 M5 `20260921_user_alerts_onboarding`(`User.alertsEnabled` default `true` · `User.firstHoldingSkippedAt` nullable) · FR-50 · FR-51 → 안 만듦. 알림 켜짐은 Kotlin `notification_pref`(행 없음 = 꺼짐, `SRV-REQ-048` FR-5), 첫 보유 건너뛰기는 온보딩 은퇴. M6 `20260921_notification_dedupe_key`(`InvestmentNotification.dedupeKey` nullable + `@@unique([userId, type, dedupeKey])`) · FR-52 · FR-53 → 알림 표가 Kotlin 으로 옮겨 삭제(`20261106120000_drop_legacy_notification`, 삭제 전 덤프). 옛 `tax_deadline` 알림 행은 지우지 않고 조회에서 제외하기로 했었다
  - 은퇴한 아카이브 FR-20 · FR-21 · FR-22 · FR-23: `archivedAt` 으로 아카이브 · 기준 마지막 메시지 90일 또는 사용자당 최근 50개 대화 · 배치로 나눠 UPDATE · 아카이브된 대화는 목록에서 제외하되 조회 가능 → `DB-REQ-021` FR-11 로 범위 이동
  - 머리 배너(2026-10-29 전수 조사): Q2 닫힘 — 환율 결정 시점은 미국 주식 착수 때. 머리 배너(2026-09-21 개정): `ADR-002` — M4(`FxRate.kind = 'current'`)는 `FxRate` 의 출처(`DB-REQ-005`)가 삭제돼 보류. `User` 컬럼 2개(M5)와 알림 `dedupeKey`(M6)를 추가했다. 근거: 스토리보드 갭 감사 D5 · D9 · B12
  - 정리 2026-11-19(루트 `requirements/specs/done/WEB-perf-req-close-slice.md` 대조): 바뀐 전제 넷 — ① 대화 답은 서버 규칙 문장이다(LLM 0, 루트 `F006-coach-conversation-slice.md` 판단 1) ② 홈 3블록은 F015 홈 요약 카드로 대체(`FE-REQ-055` FR-2 · 서버 `/api/home` · `homebriefing` 없음) ③ 알림은 Kotlin `notification` 서비스(`SRV-REQ-048` FR-5) ④ 3탭 IA 는 만들지 않는다(`FE-REQ-069`). 관측 카운터 · RUM 은 보낼 곳이 없어 `OPS-001`. LLM 경로는 `SRV-REQ-028` LLM FR(A/B 먼저)이 주인
  - 정리 표: M1 · M2 · FR-1 · 2 충족 · M3 충족 · FR-3 충족 · FR-4 · 10~15 대체(보류 그대로) · FR-5 · 24 충족(drop 0 · 자동 삭제 0) · FR-20~23 범위 이동 · FR-30 · 31 충족 · FR-40 · 41 충족 · FR-50 · 51 대체 · FR-52 · 53 대체 · FR-54 충족(포지션 마이그레이션 0)
  - 옛 세부: `fx-rate.worker` 가 `kind: 'settlement_base'` 와 `kind: 'current'` 둘 다 수집, 같은 `rateDate` 에 두 kind 공존, `current` 는 하루 여러 번 갱신돼도 upsert 로 덮임. M5 `alertsEnabled` 는 `NOT NULL DEFAULT true`, 기존 행 `dedupeKey = null` 이라 유니크 충돌 없음(Postgres 는 `NULL` 을 서로 다르게 봄). 추천 질문 문구는 프론트 `shared/i18n` 정책 아래. 정리 브랜치 `feat/web-perf-close`. 옛 `PanelLayout`(M3 대상 모델) 이름
  - 옛 설명: 마이그레이션 `신규 테이블 3개 + User 컬럼 2개 + 알림 dedupeKey`(2026-09-21 개정 — `FxRate.kind` 확장은 보류). 총자산은 현재 환율, 세금은 결제일 기준환율을 쓰던 두 값이 다르다는 근거
  - 옛 Acceptance Criteria: M1~M3 · M5 · M6 각각 독립 마이그레이션(M4 보류) · M2 가 M1 이후 FK 정상 · `CoachMessage.insightId` `onDelete: SetNull` · `FxRate` 관련 5항목(M4 보류) · M5 후 기존 사용자의 `alertsEnabled` `true` · M6 이 기존 행과 충돌 없이 적용 · 옛 타입 알림 행 삭제 없음 · 대화 아카이브 기준 문서화 · 자동 삭제 0건 · 추천 질문 DB 0건 · `prisma migrate status` clean + `npm run build` 통과
  - 의존(옛): 선행 `DB-REQ-021`(스키마), `DB-REQ-005`(`FxRate`)는 `ADR-002` 로 삭제. 구현 `SRV-REQ-030`(F006 DATA — 워커)
  - 열린 질문(옛): `current` 수집 주기 1시간이 적절한가(총자산이 홈 첫 블록이라 더 자주 필요할 수 있으나 환율 소스 호출 한도가 제약). 대화 아카이브 기준 90일 vs 50개(사용자 10명 이하면 아카이브를 미룰 수도). 대화 표 drop 시 데이터 손실 알림(배포 전 백업이 실질적 답). M6(`dedupeKey`)을 두지 않고 생성 로직에서 같은 insight id 알림을 조회해도 되나 유니크가 동시 생성을 막아 기본안은 컬럼
- **2026-11-19**: **정리 · done** — FR 대조(루트 `WEB-perf-req-close-slice.md`). M1~M3 은 F006 슬라이스 마이그레이션 셋, M5 · M6 대체(Kotlin 알림 · 온보딩 은퇴), 아카이브는 `DB-REQ-021` FR-11 로 범위 이동
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: ADR-002 머리 배너. M4 · FR-10~15(`FxRate.kind`) 보류. 시드 FR-30 추천 질문 문구 개정. 추가: M5(`User.alertsEnabled` · `firstHoldingSkippedAt`) · M6(알림 `dedupeKey`) · FR-50~54. 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` · `ADR-002`
