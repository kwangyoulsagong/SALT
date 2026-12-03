---
id: SRV-REQ-027
feature: F004
area: srv
kind: PERF
title: "코치 > F004 AI 코치 추천 — 서버 성능 스키마 정의 (조회 예산 · 쿨다운 · 인덱스)"
priority: critical
labels: [스키마 정의, 코치, performance, budget, n+1, llm, cooldown]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F004 코치 API 의 응답 시간 예산, 쿼리 수, 쿨다운, 인덱스, 응답 크기, 측정 항목을 정의한다.

성능은 두 병목으로 정해졌다 — 성적표의 200 쿼리 N+1 과 LLM 호출 수십 초. 성적표는 추천 스냅샷 원장 집계로, 생성은 비동기 + 저장으로 풀었다. 종목 판단은 숨기지 않는다: 판단 · 관측 · 성적 · 실패사례는 늘 나가고 예전 막힘 사유는 꼬리표 `caveats[]` 로 붙는다(`FEATURE-017` v2 · `ADR-010` v2).

## Data Definition

### 예산

| 작업 | 예산 | 비고 |
|---|---|---|
| `GET /api/ai-coach` (최신 조회) | 50ms | 실측 p95 0.8ms |
| `GET /api/coach/detail` (조립) | 400ms | 추천 + 성적표 + 실패이력 + 익절 + 행동 |
| `GET /api/signal-performance` | 300ms | 실측 쿼리 6 |
| `GET /api/coach/scoreboard` (그룹) | 300ms | 실측 p95 26.8ms |
| `GET /api/profit-plan` | 150ms | 보유 종목별 |
| `GET /api/behavior-coach` | 200ms | 거래 집계 |
| `POST /api/trade-preflight` | 100ms | 계산만 |
| `POST /api/ai-coach/feedback` | 50ms | upsert |
| `GET /api/coach/generation-status` | 20ms | 인덱스 1회 |
| `POST /api/ai-coach/generate` | 6s (p95) · 비동기 | LLM 포함. 동기로 만들지 않는다 |
| `GET /api/ai-coach?symbol&mode` (종목 판단) | 150ms | 두 모드 × (판단 · 게이트 · 성적표 · 실패 이력 · 구간) + 게이지 적중률 |
| `symbol-judgment-snapshot` 워커 | 1회 실행 < 30s | 추적 자산 ≤ 10 + 보유, 사용자 ≤ 10 |
| `gauge-track-record` 워커 | 종목당 < 5s | 일 1회 |

### 성적표 조회

예전에는 insight 100건 × `PriceHistory` 2회 = 200 쿼리였다. 지금은 추천 스냅샷 원장 집계다.

| 항목 | 내용 |
|---|---|
| insight 조회 (FR-1) | insight 를 1회 조회한다(`kind` 컬럼 조건, 인덱스) |
| 쿼리 수 (FR-4) | 쿼리 수를 `log: ['query']` 로 재서 기록한다. 실측 6 · p95 1.8ms(원장 집계) |
| p95 (FR-6) | 개선 전/후 p95 를 재서 기록한다. `signal-performance` p50 0.8 / p95 1.8ms |

### 생성 · 쿨다운

| 항목 | 내용 |
|---|---|
| 비동기 (FR-10) | 추천 생성은 비동기다. `POST /generate` 가 202 를 돌려주거나, 워커가 만든 것을 조회한다 |
| 쿨다운 (FR-20) | 수동 재생성 5분 쿨다운. 판정은 `CoachGenerationLog` 인덱스 1회(20ms) |
| 실패 · 거부 기록 (FR-21) | 실패 · 거부 요청도 로그에 남긴다. 실패를 빌미로 무한 재시도하면 LLM 비용이 폭발한다 |
| 429 (FR-22) | 쿨다운 안이면 429 + `retryAfterSeconds` |
| 설정값 (FR-23) | 쿨다운은 설정값이다(`env.ts` `COACH_REGENERATE_COOLDOWN_SECONDS`, 기본 300) |
| 보존 (FR-24) | 생성 로그 보존 90일(`COACH_GENERATION_LOG_KEEP_DAYS`). 생성이 끝날 때마다 `pruneBefore` 로 지운다. 실패해도 생성은 계속한다 |

### 조립 (`/coach/detail`)

소스가 6개다: 추천 · 성적표 · 실패이력 · 익절 · 행동 · 후보.

| 항목 | 내용 |
|---|---|
| 병렬 (FR-30) | 6개를 병렬로 조회한다. `await` 연쇄 0건 |
| 일부 실패 (FR-31) | 하나가 실패하면 그 필드만 `null` 이고 나머지가 응답한다 |
| 종목 판단 실패 (FR-32) | 성적표 · 실패이력 조회가 실패해도 종목 판단은 나가고 꼬리표 `track_record_unavailable` 이 붙는다(결함으로 센다). 저장 추천 게이트는 그대로 |
| 쿼리 수 (FR-33) | 조립 1회의 쿼리 수가 15개 이하다. 실측 11 |

### 종목 판단 경로

근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` D2 · D3 · B9 · B10. 투자 화면에서 행을 고를 때마다 불린다 — 코치 탭보다 호출이 한 자릿수 많다.

| 항목 | 내용 |
|---|---|
| 지연 (FR-70) | p95 150ms. 쿼리 상한은 없다 — 실측 16 · 20(`recentCases` 4 포함), p95 4.2ms(`DB-REQ-020` FR-70) |
| 두 모드 (FR-71) | 두 모드를 한 번에 계산한다. 모드 전환이 서버 호출을 만들지 않는다 |
| 병렬 (FR-72) | 조립 소스(시세 · 보유 · 심리 · 지표 · 대량 체결 · 성적표 · 실패 이력 · 구간 × 2 · 게이지 적중률)를 병렬로. `await` 연쇄 0건 |
| 게이지 적중률 (FR-74) | 요청 시 집계 0건 — 사전 집계 읽기 1회 |
| 워커 큐 (FR-76) | 스냅샷 워커 · 게이지 워커는 cron 이라 LLM 뒤에 서지 않는다 |
| 관측 (FR-77) | 종목 판단 p95 · 쿼리 수, 경로 · 모드별 게이트 미렌더율, 구간 `unavailable` 사유별 비율, 게이지 `lowSample` 비율, 스냅샷 워커 소요 |

### 인덱스

| 항목 | 내용 |
|---|---|
| 쿨다운 (FR-43) | `CoachGenerationLog @@index([userId, requestedAt DESC])` 가 쿨다운을 덮는다(schema.prisma:526) |

### 응답 크기

| 항목 | 내용 |
|---|---|
| 필드 (FR-50) | `payload` 전체를 응답에 담지 않는다. 필요한 필드만 |
| 성적표 (FR-51) | 성적표 샘플은 20건까지(`PERFORMANCE_SAMPLE_LIMIT = 20`) |
| 실패 이력 (FR-52) | 최근 3건까지(`JUDGMENT_CASE_LIMIT = 3`) |
| 후보 (FR-53) | 상위 3개까지(`DETAIL_CANDIDATE_LIMIT = 3`) |

### 관측

| 항목 | 내용 |
|---|---|
| 측정 항목 (FR-60) | 게이트 렌더/미렌더(사유별) · LLM 성공률 · 지연 · 폴백률 · 성적표 쿼리 수 · 지연 · 재생성 호출 수 · 쿨다운 거부 수 · 피드백 분포 · 조립 지연. 원본은 행으로 남는다 — 3종 결함 10분 줄(`ReportTriadGaps`) · `coach_generation_logs` 상태 · `LlmCallLog` |
| 사유별 카운터 (FR-61) | 게이트 미렌더 사유별 카운터가 가장 중요하다. 초기에 대부분 막힐 수 있고, 그 사실을 숫자로 봐야 정책을 정한다. v2 에서는 미렌더 대신 3종 결함으로 센다 |
| 원문 (FR-62) | 프롬프트 · 응답을 로깅하지 않는다. 토큰 수와 지연만(`LlmCallLog`) |
| 수치 (FR-63) | 성능 수정 커밋에 before/after 수치를 남긴다 |

### 연관 문서

| 항목 | 내용 |
|---|---|
| 선행 | `SRV-REQ-024`~`026` · `DB-REQ-020`(DB 성능) |
| 규칙 | `performance-server.md` · `performance-database.md` |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 옮긴 것: 머리 블록 두 개(v2 대체 · 2026-10-29 전수 조사), 취소선 문구, 대체된 FR 본문, Acceptance Criteria, Open Questions, `정리 2026-11-19` 표를 이 Changelog 로
  - v2 대체(2026-11-10, `FEATURE-017` v2 · `ADR-010` v2): 이 문서에서 바뀐 FR 은 FR-32. 저장 추천 카드 게이트 · 전망 게이트는 그대로
  - 2026-10-29 전수 조사: FR-10 비동기 202 · FR-20~23 쿨다운 429 + `retryAfterSeconds` · FR-43 `coach_generation_logs (user_id, requested_at DESC)` 인덱스는 구현됨 — 측정 FR 만 남음. FR-1~6 의 N+1 전제는 지난 일 · FR-32 실패사례 출처는 스냅샷 원장
  - FR-4 옛 문구: 목표 쿼리 3회(2026-11-19 정정 — 쿼리 수를 측정해 기록). FR-70 옛 문구: 쿼리 10개 이하(2026-11-19 정정 — 실측 16 · 20). FR-32 v1: 성적표 · 실패이력 실패는 `renderable: false` 로 이어진다(정상 동작)
  - 본문에서 뺀 대체 FR: FR-2 · FR-3 · FR-5(성적표 N+1 — 심볼당 최신가 1회 · `entry` 범위 조회 1회 · `signalType` 집계 DB, 원장 집계로 대체) · FR-11 · FR-13 · FR-14 · FR-15 · FR-16(LLM 호출 트랜잭션 밖 · 타임아웃 기본 20s · 재시도 지수 백오프 2회 · LLM 워커 별도 큐 · LLM 성공률 · 지연 측정 — 저장 추천 생성은 LLM 을 안 부름) · FR-12 · FR-17(해설 생성 시 1회 저장 · `explain` 5분 캐시 + rate limit — 옛 `explain` 경로 삭제) · FR-34 Projection 4개(`DB-REQ-020` FR-30) · FR-40 · FR-41 · FR-42 · FR-44(`@@index([userId, type, createdAt DESC])` · `@@index([userId, kind, createdAt DESC])` · `@@index([userId, signalType, createdAt DESC])` · `EXPLAIN` 첨부 · `Seq Scan` on `investment_insights` 0건) · FR-73(관찰 구간 메모리 캐시 단타 5분 · 장기 1시간 — 측정상 불필요, `DB-REQ-020` FR-72 가 이리로) · FR-75(`explain` 판단 미렌더일 때 LLM 0 · 초기 LLM 비용 0 관측). 예산 표의 `POST /api/ai-coach/explain` 행(6s · 5분 캐시 · 판단 미렌더면 LLM 없이 50ms)도 같은 이유로 뺌
  - 수용 기준(옛 체크 목록): 성적표 쿼리 수 200 → 3 이하 · 최신가 심볼당 1회 · `signalType` 집계 DB · `GET /api/signal-performance` p95 < 300ms · `GET /api/ai-coach` 최신 조회 < 50ms · `GET /api/coach/detail` p95 < 400ms · 조립 쿼리 ≤ 15 · 6개 소스 병렬 · 소스 하나 실패 시 그 필드만 `null` · 추천 생성 비동기(동기 6s 응답 0건) · LLM 호출 트랜잭션 밖 · 해설 1회 · LLM 타임아웃 20s + 재시도 2회 · LLM 워커 별도 큐 · LLM 성공률 · 폴백률 · `explain` 5분 캐시 + rate limit · 5분 내 재생성 429 + `retryAfterSeconds` · 쿨다운 판정 20ms · 실패 · 거부 로그 · 보존 정책 · 인덱스 4개 `EXPLAIN` · `payload` 전체 응답 금지 · 성적표 샘플 ≤ 20 · 후보 ≤ 3 · 게이트 미렌더 사유별 카운터 · 프롬프트 · 응답 로깅 0건 · 종목 판단 p95 < 150ms · 쿼리 ≤ 10 · 모드 전환 서버 호출 0건 · 종목 판단 조립 병렬 · 게이지 적중률 요청 시 집계 0건 · 판단 미렌더일 때 `explain` LLM 호출 0건 · 스냅샷 · 게이지 워커가 LLM 큐 뒤에 서지 않음 · 경로 · 모드별 게이트 미렌더율 · 구간 `unavailable` 사유 비율
  - 열린 질문(당시): 성적표 표본이 실제로 몇 건인지(표본 실측이 F004 의 첫 작업) · LLM 타임아웃 20s 가 적절한가(Gemini 응답 시간 실측) · `entry` 조회를 범위 1회로 합칠 수 있는가(`DB-REQ-020`) · 추천 생성을 워커만 하게 하고 수동 재생성을 없앨지(사용자 ≤10명이면 워커 주기 6시간으로 충분할 수 있음) · 종목 판단 150ms 예산이 두 모드 × 구간 계산을 담는가(못 담으면 구간을 스냅샷 워커로 사전 계산)
  - 정리 2026-11-19 FR 대조(루트 `requirements/specs/done/WEB-perf-req-close-slice.md`, 브랜치 `feat/web-perf-close`): FR 마다 코드로 대조했다 — 9월 본문의 두 병목(성적표 N+1 · 생성 LLM)은 둘 다 사라졌다. 실측은 워커 없는 임시 서버 4020(`PRISMA_LOG_QUERIES=1` 로 요청당 쿼리 줄을 셈) · 임시 BFF 4011, 예열 2회 뒤 10~20회 순차, 측정 뒤 임시 계정 지움. 1회차에는 FR-4 · 6 · 70 · 73 · 77 의 측정 몫과 예산 표의 `GET /api/ai-coach` · `scoreboard` 행을 재지 않아 to-do → in-progress 였다. 2회차(같은 날)에 새 임시 계정으로 쟀다(서버 직접 · 예열 2 뒤 20회 · 쿼리는 예열 뒤 한 번 · 측정 뒤 계정 지움). 쿼리 상한 둘(FR-4 · 70)은 정정, 대시보드는 `OPS-001` 로. 판단은 루트 슬라이스 판단 9. 남은 FR 없음 → done
    - FR-1 · 2 · 3 · 5 · 대체: 성적표가 추천 스냅샷 원장으로 바뀌어 N+1 경로가 없다(`SRV-REQ-024` FR-176). `GetSignalPerformance.ts:36-39` 병렬 2호출 · 집계는 DB(`PrismaRecommendationSnapshotStore.ts:110-125` aggregate · count) 
    - FR-4 · 정정 · 측정 충족(2회차): 목표 쿼리 3 → 정정. 실측 `GET /api/signal-performance` 쿼리 **6**(원장 aggregate 1 · count 4 · `recentCases` 1) · p95 1.8ms — 3으로 줄여 얻을 지연이 없다 
    - FR-6 · 측정 충족(2회차): `signal-performance` p50 0.8 / p95 **1.8ms**(예산 300ms) 
    - FR-10 · 충족: `RequestCoachGeneration.ts:42-66` 202 · 뒤에서 생성(`void this.generate` :57) 
    - FR-11 · 13 · 14 · 15 · 16 · 대체: 저장 추천 생성은 LLM 을 부르지 않는다 — `GenerateCoachRecommendation.ts:66`(`llmSource` 늘 `rule`) · 트랜잭션 없음(:68). LLM 성공률 · 지연은 `LlmCallLog`(schema.prisma:532) 
    - FR-12 · 17 · 대체: 요청 경로 해설 LLM 0 — 배치가 미리 만든 저장본 읽기(`GenerateExplanationSnapshots.ts:62` · `aiCoach.routes.ts:11-16`, F017 v2 단계 3 · `SRV-REQ-053`). 옛 `explain` 경로 삭제 
    - FR-20 · 측정 충족: 쿨다운 판정 = `(user_id, requested_at DESC)` 인덱스 1회(`PrismaCoachGenerationLogStore.ts` `lastAcceptedManualAt`). 같은 인덱스를 읽는 `generation-status` 쿼리 2 · 서버 p95 1.0ms · BFF p95 1.6ms 
    - FR-21 · 충족: 거부도 기록 — `RequestCoachGeneration.ts:49` → `recordRejected`(`cooldown_rejected`) · 실패는 `GenerateCoachRecommendation` 이 `failed` 로 닫음 
    - FR-22 · 충족: 429 + `retryAfterSeconds`(`RequestCoachGeneration.ts:48-51`, 슬라이스 13) 
    - FR-23 · 충족: `env.ts:124` `COACH_REGENERATE_COOLDOWN_SECONDS`(기본 300) 
    - FR-24 · 충족(2026-11-19): 보존 90일 — `GenerateCoachRecommendation.ts:75` `COACH_GENERATION_LOG_KEEP_DAYS` · 생성이 끝날 때마다 `pruneBefore`(:124-127, cron 0 · 실패해도 생성 계속) · `PrismaCoachGenerationLogStore.pruneBefore`. 시험 `generateCoachLogging.test.ts:99` 외 1 · 실 DB(100일 전 1건만 지움) 
    - FR-30 · 충족(2026-11-19): `GetCoachDetail.ts:96` 첫 묶음 병렬 · `:109` 변동성 · 추천 카드도 `Promise.all`(전엔 두 await 연쇄) 
    - FR-31 · 충족: 소스마다 `.catch` 폴백(`GetCoachDetail.ts` 행동 · 변동성 · 국내 표본) 
    - FR-32 · 대체: v2 — 종목 판단은 꼬리표 `caveats[]`(`FEATURE-017` v2 · `ADR-010` v2) 
    - FR-33 · 측정 충족: coach detail 쿼리 **11**(≤ 15) · 서버 p50 3.2 / p95 **5.0ms** · BFF p50 4.5 / p95 9.1ms(예산 400ms) 
    - FR-34 · 대체: Projection 4개 전제(`DB-REQ-020` FR-30)가 원장 · 저장소 메서드로 대체 
    - FR-40 · 41 · 42 · 44 · 대체: 컬럼 승격을 하지 않았다 — `ai_coach` 는 사용자당 `main_coach` 한 행 upsert(표 45행). 성적표 인덱스는 원장 표에(schema.prisma:621-623 · 662-669) 
    - FR-43 · 충족: schema.prisma:526 `@@index([userId, requestedAt(sort: Desc)])` 
    - FR-50 · 충족: 상세는 필요한 필드만 매핑(`GetCoachDetail.ts` 반환부) 
    - FR-51 · 52 · 53 · 충족: `PERFORMANCE_SAMPLE_LIMIT = 20`(`policy/signalPerformance.ts:37`) · `JUDGMENT_CASE_LIMIT = 3`(`policy/symbolJudgment.ts:126`) · `DETAIL_CANDIDATE_LIMIT = 3`(`policy/coachDetail.ts:197`) 
    - FR-60 · 61 · 충족(기록) · 범위 이동(대시보드 → `OPS-001`): 카운터의 원본은 행으로 남는다 — 3종 결함 10분 줄(`ReportTriadGaps` · `app.ts:48-49`, v2 에서 "미렌더" 대신 결함) · `coach_generation_logs` 상태(재생성 · 쿨다운 거부) · `LlmCallLog`. 보내고 보는 대시보드는 배포가 없어 `OPS-001` 로 
    - FR-62 · 충족: `LlmCallLog` 는 토큰 수 · 지연만(schema.prisma:532~) 
    - FR-63 · 충족: 루트 슬라이스 실측 표가 수치 기록 
    - FR-70 · 측정 충족(지연) · 정정(쿼리 상한): `?symbol=BTC` 쿼리 16 · p50 3.0 / p95 **4.2ms** · `&mode=long_term` 16 · 2.1 / 2.7ms · `?symbol=005930` 20 · 3.4 / 4.1ms(응답 5.9~6.8 kB) — 예산 150ms 의 3%. 쿼리 구성: 판단 스냅샷 4(모드마다 맞은 · 빗나간 사례 `recentCases` — `ADR-010` v2 3종 채우기) · 시세 자산 2 · 원시 SQL 5(전망 뷰 등) · 심리 · 고래 · 프로필 · 보유 각 1. 상한 10 은 v2 이전 설계 — 줄이려면 동결된 3종 로더를 고쳐야 하고 얻는 지연이 없어 정정. `DB-REQ-020` FR-70 이 이리로 합쳐졌다 
    - FR-71 · 72 · 충족: `GetSymbolCoach.ts:192-193` 두 모드 · 구간 · 게이지 한 `Promise.all` · 재료는 `:147` 병렬 
    - FR-73 · 측정상 불필요(2회차): 구간 메모리 캐시 없음 — 종목 판단 p95 4.2ms 라 캐시로 얻을 것이 없다. `DB-REQ-020` FR-72 가 이리로 
    - FR-74 · 충족: 게이지는 저장값 읽기(`GetSymbolCoach.ts:132-134`) · 집계는 일 1회 워커 한 쿼리(`RefreshGaugeTrackRecords.ts:28-32`) 
    - FR-75 · 대체: 요청 경로 LLM 0(FR-12 와 같음) 
    - FR-76 · 충족: 게이지 · 스냅샷은 cron(`investment-insight.worker.ts:83`) — LLM 큐가 없다 
    - FR-77 · 측정 충족(p95 · 쿼리 수) · 범위 이동(대시보드 → `OPS-001`): 종목 판단 p95 · 쿼리 수는 FR-70 행. 미렌더율 · `unavailable` 비율 · `lowSample` 비율 · 스냅샷 워커 소요를 보내고 보는 곳은 배포가 없어 `OPS-001` 
    - 예산 `GET /api/ai-coach` 50ms · `scoreboard` 300ms · 측정 충족(2회차): 최신 조회 쿼리 1 · p50 0.6 / p95 **0.8ms** · 성적표 쿼리 6 · 서버 p50 23.5 / p95 **26.8ms** · BFF 25.1 / 27.5ms 
- **2026-11-19**: 2회차 실측(`WEB-perf-req-close-slice.md` 판단 9) — 종목 판단 p95 4.2ms(쿼리 16 · 20) · `signal-performance` 쿼리 6 · p95 1.8ms · 최신 조회 0.8ms · 성적표 26.8ms. FR-4 · FR-70 쿼리 상한 정정(행에 정정 표기) · FR-6 · 70 지연 · 예산 표 측정 충족 · FR-73 측정상 불필요. FR-60 · 61 · 77 대시보드 · 관측은 **`OPS-001`** 로 범위 이동. 남은 FR 없음 → in-progress → **done**
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — 충족 · 대체 · 측정 충족 표. 이번 코드: 생성 기록 보존 90일(FR-24) · 상세 두 await 병렬(FR-30). 실측 coach detail 쿼리 11 · p95 5.0ms(FR-33) · generation-status p95 1.0ms(FR-20). `DB-REQ-020` FR-70 · 72 · 지연 수용 기준을 FR-70 · 73 · 6 으로 받음. 관측 대시보드는 `OPS-001` 로. 남은 측정(FR-4 · 6 · 70 · 73 · 77 · 예산 두 행) 때문에 to-do → **in-progress**
- **2026-11-10**: v2 대체 표시 — FR-32 (`FEATURE-017` v2 · `ADR-010` v2)
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. 예산에 종목 판단 · 두 워커 추가, `explain` 미렌더 경로 50ms. 신규 FR-70~77(두 모드 1회 계산 · 병렬 조립 · 게이지 사전 집계(B9) · 초기 LLM 비용 0 · 경로별 미렌더율 관측)
