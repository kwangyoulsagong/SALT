---
id: DB-REQ-020
feature: F004
area: db
kind: PERF
title: "코치 > F004 AI 코치 추천 DB 성능 정의 (JSON 조건 제거 효과 · 성적표 집계)"
priority: high
labels: [스키마 정의, 코치, db, performance, index, json-to-column, projection]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F004 AI 코치 추천이 DB 에서 지켜야 할 성능 요구를 정의한다. 처음 동기는 `payload` JSON 조건 쿼리와 성적표의 200쿼리 N+1 이었고, 지금은 원장 표로 해소돼 남은 요구는 피드백 행 가름 · 생성 기록 보존 · 조회 크기 한도다.

종목 판단 패널 · 지연 수용 기준은 같은 요구가 `SRV-REQ-027` 에 있어 그리로 옮겼다(그쪽 FR-70 · 73 · 6). 코치 상세 조립은 쿼리 11개(≤ 15) · 서버 p95 5.0ms · BFF p95 9.1ms 로 측정됐다.

## Data Definition

### 피드백 행 가름 (FR-1 · FR-4)

| 항목 | 요구 |
|---|---|
| 조건 (FR-1) | 피드백 행이 최신 추천을 가리지 않게 키 접두사로 거른다 — 도메인 `FEEDBACK_KEY_PREFIX`(`coach/domain/ports.ts:105`) · 저장소 `EXCLUDE_FEEDBACK`(`PrismaCoachInsightStore.ts:65-66`)를 최신 추천(:97) · 이력(:186) · 점수 재료(:86) 세 조회에 건다. 접두사 없는 피드백 키는 거절한다(:154-156) |
| 이유 | `InsightType` 은 enum 이라 타입을 늘리면 `ALTER TYPE` 이 든다 — 유니크 인덱스 열인 키를 썼다 |
| `payload` 조건 (FR-4) | 새 조건은 키 열이다. `payload` 조건 쿼리는 0건이다(`EXCLUDE_FEEDBACK`) |
| 인덱스 (FR-2) | 키 조건은 기존 `@@unique([userId, type, dedupeKey])` · `@@index([userId, type])`(`schema.prisma:589-590`) 위에서 돈다 — 사용자당 추천 1행 + 피드백 |
| 시험 | `infrastructure/__tests__/feedbackRowsExcluded.test.ts` · `application/__tests__/recordCoachFeedbackKey.test.ts` · 변이 확인 · 실 DB(임시 사용자, 지움) |

### 성적표 (FR-10 ~ 15)

| 항목 | 요구 |
|---|---|
| 성적표 | 저장 추천 스냅샷 원장에서 읽고 집계는 DB 가 한다(`PrismaRecommendationSnapshotStore.ts:110-125` · `SRV-REQ-024` FR-176) |
| 쿼리 수 | 옛 200쿼리 N+1 은 없어졌다. 새 경로 수치는 `SRV-REQ-027` 정리 표 |

### 인덱스 (FR-20)

| 항목 | 요구 |
|---|---|
| 생성 기록 | `coach_generation_logs (user_id, requested_at DESC)` 인덱스가 있다(`schema.prisma:526`) |
| 성적표 | 인덱스는 원장 표에 있다(`schema.prisma:621-623` · `662-669`). 종목 경로는 `symbol_judgment_snapshots` 인덱스(`schema.prisma:663` · `669`, `DB-REQ-017` 같은 날) |
| 부분 인덱스 (FR-21 · 22) | `investment_insights` 는 45행 · 사용자당 `main_coach` 1행이라 대상이 없다 |

### 조회 구성 (FR-30 · 31)

| 항목 | 요구 |
|---|---|
| 조회 메서드 (FR-30) | 원장 저장소 메서드 `summarize` · `recentCases` · `findLatestRecommendation` · `lastAcceptedManualAt` 가 맡는다 |
| 쿼리 수 (FR-31) | 코치 상세 렌더 1회의 쿼리 수는 15개 이하다 — 실측 11 · 서버 p95 5.0ms · BFF p95 9.1ms |

### 쿨다운 · 생성 기록 (FR-40 ~ 42)

| 항목 | 요구 |
|---|---|
| 쿨다운 판정 (FR-40) | 인덱스 1회 조회(`lastAcceptedManualAt`)다. 로그 전체를 읽지 않는다. 같은 인덱스의 `generation-status` 는 쿼리 2 · 서버 p95 1.0ms |
| 보존 (FR-41) | 최근 90일 — `GenerateCoachRecommendation.ts:75` `COACH_GENERATION_LOG_KEEP_DAYS` · 생성이 끝날 때마다 `pruneBefore`(:124-127). 시험 `generateCoachLogging.test.ts:99` 외 1 · 실 DB(100일 전 1건만 지움) |
| 나눠 지우기 (FR-42) | 큰 표의 일이다 — 표 0행 · 48kB, 기록은 생성 때만 늘어나(사용자 ≤ 10 · 수동 쿨다운 5분) 한 번에 지울 행이 하루치 안팎이라 한 문장으로 지운다. `PrismaCoachGenerationLogStore.ts:72-79` 주석에 근거 |

### 종목 판단 패널 (FR-71 · 73 · 74)

| 항목 | 요구 |
|---|---|
| 관찰 구간 (FR-71) | 모드당 범위 1회 + DB `percentile_cont`(`market/infrastructure/PrismaPriceHistoryRepository.ts:168-184`). 행을 전부 애플리케이션으로 끌어와 정렬하지 않는다 |
| 게이지 적중률 (FR-73) | 요청 시 집계하지 않는다. 저장값을 읽는다(`GetSymbolCoach.ts:132-134`) |
| 집계 워커 (FR-74) | 전 종목을 한 쿼리로 읽는다(`RefreshGaugeTrackRecords.ts:28-32` `sentimentForwardReturns`). 시점마다 조회하지 않는다 |
| 스냅샷 쓰기 (FR-75) | upsert 가 아니라 append-only 스냅샷 한 문장 insert 다(`PrismaSymbolJudgmentStore.ts:185` `createMany`). 긴 트랜잭션이 없다 |

### MVCC (FR-50 · 51)

`investment_insights` 의 upsert 대상은 사용자당 `main_coach` 1행(표 45행)이라 autovacuum 조정 대상이 아니다.

### 응답 크기 (FR-60 ~ 62)

| 항목 | 요구 |
|---|---|
| 필요한 필드만 (FR-60) | `payload` 전체를 응답에 담지 않는다 |
| 성적표 샘플 (FR-61) | 20건까지다(`policy/signalPerformance.ts:37`) |
| 실패 이력 (FR-62) | 최근 3건이다(`policy/symbolJudgment.ts:126` · `lib/recommendationCard.ts:58`) |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 머리 안내 · 대체된 FR · 예산표 · 수용 기준 · 열린 질문을 Changelog 로 옮겼다
  - 전수 조사(2026-10-29) 정정: "지금 문제"의 200쿼리 N+1(`signal-performance.service.ts`) · `payload` fallback 체인은 삭제됨(`SRV-REQ-024` FR-176) — 성적표는 스냅샷 store 에서 읽는다. 이 REQ 의 동기는 해소, 남은 FR 은 착수 때 재검토
  - 옛 지금 문제: `signal-performance.service.ts` 가 `findMany({ ..., take: 100 })` 로 insight 100건을 읽고, 거래마다 `PriceHistory` 를 `findFirst` 두 번(`entry` · `latest`) — insight 100건 × 쿼리 2회 = 200 쿼리, `latest` 는 심볼별로 같은 값인데 매번 조회
  - 옛 예산표: 최신 추천 조회 50ms · 코치 상세 조립 400ms · 신호 성적표(그룹별) 300ms(현재 200 쿼리 → 3 쿼리) · 실패 이력 30ms · 익절 플랜 150ms · 행동 기록 200ms(`behavior-coach`) · 후보 목록 50ms · 피드백 저장 50ms · 쿨다운 판정 20ms(`CoachGenerationLog` 인덱스) · 추천 생성(LLM 포함) 6s 비동기 · 종목 판단 패널 조립 150ms · 관찰 구간 40ms(`PriceHistory` 범위 1회 + `percentile_cont`) · 게이지 적중률 조회 10ms(`GaugeTrackRecord` 유니크 1회) · 게이지 집계 워커 일 1회 · 종목당 < 5s
  - 대체된 FR(2026-11-19 정리, `WEB-perf-req-close-slice.md`, 브랜치 `feat/web-perf-close`): FR-2 `@@index([userId, kind, createdAt DESC])`(`kind` 열이 없다) · FR-3 개선 전/후 측정(전 값 N+1 이 없어짐) · FR-10 ~ 15 성적표 N+1 제거(심볼별 한 번 · `latest` 심볼당 1회 · `entry` 범위 1회 · 목표 쿼리 3회 이하 · `log: ['query']` 로 200 → 3 측정 · 그룹 집계는 DB — 추천 스냅샷 원장으로 대체) · FR-20 신규 인덱스 4개(컬럼 승격 없음. 피드백 분포 인덱스 `@@index([helpful, reasonCode])` 는 피드백 표가 없어 대상 없음) · FR-21 · 22 `EXPLAIN (ANALYZE, BUFFERS)` 첨부 · `Seq Scan` 0 · 부분 인덱스 `@@index([userId, createdAt DESC]) WHERE kind != 'coach_feedback'` 검토(대상 없음) · FR-30 Projection 4개 도메인 Port(`InsightProjection.latestRecommendation` · `SignalPerformanceProjection.byType` · `FeedbackProjection.distribution` · `GenerationLogProjection.lastRequestedAt` → 원장 저장소 메서드) · FR-75 종목 단위 커밋 · FR-76 `@@index([symbol, kind, mode, createdAt DESC])`(`DB-REQ-017` FR-52)
  - 범위 이동: FR-70(패널 조립 1회가 두 모드를 함께 · 쿼리 수 10개 이하) → `SRV-REQ-027` FR-70 · FR-72(관찰 구간 서버 메모리 캐시 — 단타 5분 · 장기 1시간, Should) → `SRV-REQ-027` FR-73 · 수용 기준 성적표 p95 300ms · 최신 추천 50ms · 종목 판단 패널 → `SRV-REQ-027` FR-6 · 예산 표 · FR-70(같은 측정)
  - 수용 기준(옛): 신규 인덱스 4개 · `EXPLAIN` 결과 · 성적표 쿼리 수 200 → 3 이하 · 성적표 p95 < 300ms · 코치 상세 p95 < 400ms · 코치 상세 쿼리 ≤ 15 · 쿨다운 20ms 이내 · 보존 정책 · 정리는 배치 · upsert 빈도 확인 + autovacuum 조정 · 응답에 `payload` 전체 금지 · 샘플 20건 이하 · 종목 판단 패널 p95 < 150ms · 쿼리 ≤ 10 · 게이지 집계 워커 N+1 0건
  - 열린 질문(옛): `kind != 'coach_feedback'` 부등호 인덱스 효율(부분 인덱스가 나은지, FR-22) · `entry` 조회를 범위 1회로 합칠 수 있는가(insight 100건의 시각이 흩어져 있으면 심볼별 전체 구간을 받아 애플리케이션에서 매칭) · `CoachGenerationLog` 보존 기간 · 단타 관찰 구간이 `m5` 캔들 24시간(288행)을 전제 — `PriceHistory` 에 `m5` 가 그만큼 쌓여 있는지(없으면 `unavailable`)
  - MVCC 옛 요구: `InvestmentInsight` 는 insert 위주 + `@@unique([userId, type, dedupeKey])` upsert 가 UPDATE 를 유발(FR-50 upsert 빈도 확인 · FR-51 autovacuum 임계값 테이블 단위로 낮춤, Should) · `CoachFeedback` upsert · `CoachGenerationLog` insert 만(보존 정책 필요). 의존: `DB-REQ-017`~`019` · `DB-REQ-004` FR-20(인덱스) · 구현 `SRV-REQ-027`(F004 PERF) · 규칙 `performance-database.md`
  - 측정(2026-11-19): 실 DB(100일 전 1건만 지움) · coach detail 쿼리 11
  - 옛 FR 상세(대체 · 정리): FR-1 옛 문장 `payload.kind === 'coach_feedback'` 필터를 `WHERE kind != 'coach_feedback'` 로 바꾼다. FR-10 insight 100건의 심볼을 모아 `PriceHistory` 를 심볼별로 한 번씩 · FR-11 `latest` 는 심볼당 1회 · FR-12 `entry` 는 `(symbol, timestamp)` 범위 조회 1회로 여러 insight 를 커버 · FR-13 쿼리 3회 이하(insight 1 + latest 1 + entry 1) · FR-14 쿼리 수 측정 200 → 3 · FR-15 `signalType` 별 그룹 집계를 DB 에서(`signal-performance` 루프 금지)
  - 옛 인덱스 표: `WHERE userId=? AND type='ai_coach' ORDER BY createdAt DESC LIMIT 100` → `@@index([userId, type, createdAt DESC])`(`DB-REQ-004` FR-20 에서 이미 요구) · `WHERE userId=? AND kind!='coach_feedback' ORDER BY createdAt DESC` → `@@index([userId, kind, createdAt DESC])` · `WHERE userId=? AND signalType=? ORDER BY createdAt DESC` → `@@index([userId, signalType, createdAt DESC])` · `WHERE symbol=? AND timeframe=? AND timestamp>=?` → `PriceHistory @@index([symbol, timeframe, timestamp])`(기존 충분) · `WHERE userId=? ORDER BY requestedAt DESC LIMIT 1` → `CoachGenerationLog @@index([userId, requestedAt DESC])` · `WHERE userId=? AND insightId=?` → `CoachFeedback @@unique([userId, insightId])` · 피드백 분포 집계 → `@@index([helpful, reasonCode])` · `WHERE indicator=?` → `IndicatorTrackRecord`(F003 이 담당)
  - 옛 Projection 표: `InsightProjection.latestRecommendation`(`WHERE userId AND type AND kind ORDER BY createdAt DESC LIMIT 1` — 100건 로드 후 첫 번째를 대체) · `SignalPerformanceProjection.byType`(`GROUP BY signalType` + 가격 조인) · `FeedbackProjection.distribution`(`GROUP BY helpful, reasonCode`) · `GenerationLogProjection.lastRequestedAt`(`ORDER BY requestedAt DESC LIMIT 1`) — `domain` Port 선언 + `infrastructure` 구현
  - 옛 응답 크기: `payload` 중 필요한 필드만(`reasons` · `risks` · `candidates` · `topCandidateFactors`) · 성적표 샘플 20건(`SRV-REQ-005` 기존 계약) · 실패 이력 `missesJson` 은 최근 3건. FR-72 관찰 구간 캐시 키 (symbol, mode, 시간 버킷). FR-74 입력 `MarketSentiment @@index([symbol, calculatedAt])`(기존) · FR-71 `percentile_cont(0.2/0.5/0.8)` · 기존 `@@index([symbol, timeframe, timestamp])`. FR-50 `dedupeKey` 유니크로 같은 키가 계속 UPDATE 된다. F003 의 `IndicatorTrackRecord` 실패 이력 조회 30ms
  - 정리 문서: 루트 `requirements/specs/done/WEB-perf-req-close-slice.md`
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — 피드백 행 결함 고침으로 FR-1 충족(키 접두사 `FEEDBACK_KEY_PREFIX` · 세 조회 `EXCLUDE_FEEDBACK`) · 생성 기록 보존 90일로 FR-41 · 42 충족(나눠 지우기는 한 문장 — 0행 · 48kB) · coach detail 쿼리 11 측정 충족(FR-31). FR-70 · 72 · 지연 수용 기준은 같은 요구인 `SRV-REQ-027` FR-70 · 73 · 6 으로 범위 이동. 남은 FR 없음 → to-do → **done**
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. 예산에 종목 판단 패널 · 관찰 구간 · 게이지 적중률 추가. 신규 FR-70~76(두 모드 1회 조립 · DB 백분위수 · 게이지 적중률 사전 집계(B9) · 스냅샷 쓰기 단위)
