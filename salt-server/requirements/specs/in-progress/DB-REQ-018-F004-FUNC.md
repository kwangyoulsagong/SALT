---
id: DB-REQ-018
feature: F004
area: db
kind: FUNC
title: "투자 > AI 코치 추천 데이터 불변식 스키마 정의"
priority: high
labels: [스키마 정의, db, invariant, render-gate, cooldown, feedback]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

F004의 데이터 불변식(3종 게이트 · 피드백 유일성 · 쿨다운 · 값 범위 · 종목 판단)을 정의한다.

근거 · 적중률 · 실패사례 3종이 없으면 저장 추천을 렌더하지 않는다. 실패사례는 판단 · 추천 스냅샷 원장(`symbol_judgment_snapshots` · `coach_recommendation_snapshots`)에서 읽는다.

## Data Definition

### 불변식

| ID | 불변식 | 지키는 장치 |
|---|---|---|
| INV-1 | 한 추천에 피드백 1건 | `@@unique([userId, insightId])` |
| INV-2 | 피드백은 존재하는 insight를 참조 | FK + `onDelete: Cascade` |
| INV-3 | `signalType`이 있으면 성적표를 찾을 수 있다 | 매핑 검증. 없으면 렌더하지 않음 |
| INV-4 | 실패사례가 없으면 렌더하지 않는다 | 원장 조회 + 게이트 |
| INV-5 | 5분 안에 두 번 재생성하지 않는다 | `CoachGenerationLog` + 쿨다운(`generationCooldown.ts`) |
| INV-6 | `score` 0~100 | CHECK |
| INV-7 | `action` 4종 | 서비스 검증 |
| INV-8 | LLM 프롬프트 · 응답 미저장 | 컬럼 없음 |
| INV-9 | 개별 미국 주식 신규 매수 추천 0 | 서비스 게이트 |
| INV-10 | `confidence`가 응답 · 새 컬럼에 없다(D3) | 응답 매퍼 · 스키마 리뷰 |
| INV-11 | 바이존 · 관찰 구간은 서버 계산, 수익률 · 목표가 없음(D2) | 응답 타입 · FR-63 |
| INV-12 | 종목 판단 스냅샷은 (종목 · 모드 · 시간 버킷)당 1건 | `dedupeKey` 유니크 |
| INV-13 | 게이지 표본 < 20이면 `lowSample` | 서비스 판정 |
| INV-14 | 미보유 개별 주식에는 관찰 구간 없음(D12) | 서비스 게이트 |

### 3종 게이트

| 요소 | 출처 |
|---|---|
| 근거 | `InvestmentInsight.payload.reasons` + `topCandidateFactors` |
| 적중률 · 실패사례 | 판단 · 추천 스냅샷 원장 채점(`SRV-REQ-024` FR-105 · FR-134 · FR-176, `GetCoachDetail.ts`) |

| 항목 | 규칙 |
|---|---|
| FR-1 | `signalType`이 `null`이면 차단 |
| FR-2 | `signalType` ↔ 성적표 매핑은 데이터로 관리 |
| FR-3 | 표본 20 미만은 `insufficient_sample`(`SRV-REQ-024` FR-176) |
| FR-4 | 성적표 데이터를 지우면 렌더되지 않는지 테스트 |
| FR-5 | 차단은 오류가 아니다. `renderable: false` + `blockedReason` |

### 피드백

| 항목 | 규칙 |
|---|---|
| FR-10 · FR-11 | 같은 추천은 upsert 1행. insight 삭제 시 함께 삭제 |
| FR-12 · FR-13 | `reasonCode` 4종 또는 `null`. `note` 500자 이하 |
| FR-14 | 점수 엔진 반영은 미결정. 기록만 |

### 쿨다운 (구현됨)

| 항목 | 규칙 |
|---|---|
| FR-20 · FR-23 | 5분, `CoachGenerationLog.requestedAt` 기준, 설정값 |
| FR-21 · FR-22 | 실패 · 거부(`status: cooldown_rejected`)도 로그. 응답 429 / 202 |
| FR-24 | 워커 생성(`source: worker`)은 대상 아님 |

### 값 범위

| 항목 | 규칙 |
|---|---|
| FR-30 | `score >= 0 AND score <= 100` CHECK |
| FR-31 | `action`: `buy` · `sell` · `hold` · `rebalance`. 서비스 검증 |
| FR-32 | `kind`: `recommendation` · `coach_feedback` · `behavior` · `risk` · `symbol_judgment`(`DB-REQ-017` FR-50) |
| FR-33 | `score`는 확률이 아니다. 응답에 `scoreNote` |

### LLM 데이터

| 항목 | 규칙 |
|---|---|
| FR-40 · FR-41 | 프롬프트 · 응답 원문 컬럼 없음. 해설 문장만 `payload.explanation.text` |
| FR-42 | `CoachGenerationLog`에는 `llmSource`(`llm` / `rule`) · `durationMs`만 |
| FR-43 | 프롬프트에 계좌 식별자 · 거래소 키를 넣지 않는다 |

### 추천 범위

| 항목 | 규칙 |
|---|---|
| FR-50 | `assetType == us_stock` && `action == buy` && 미보유 && 개별 종목이면 거부 |
| FR-51 · FR-52 | 판정 데이터: `InvestmentInsight.assetType` · `action` · `PortfolioHolding` · 지수/ETF 여부. 지수/ETF 분류가 `MarketAsset`에 없다 |
| FR-53 | `kr_stock`은 저장 추천에서만 제외. 실시간 · 판단 · 구간은 F011이 붙였다(소유자 전용) |

### 종목 판단 · 바이존 · 게이지 (구현됨)

| 항목 | 규칙 |
|---|---|
| FR-60 | `signalType` = `<mode>.<action>`(예: `scalp.review_short_opportunity`). 매핑은 데이터 시드(`DB-REQ-019` FR-20~24) |
| FR-61 | 시간 버킷당 1행(`dedupeKey = symbol_judgment:<symbol>:<mode>:<시간 버킷>`). 별도 표로 구현 |
| FR-62 | 신규 코드는 `InvestmentInsight.confidence`를 읽지도 쓰지도 않는다 |
| FR-63 | 바이존은 요청 시 계산. 보유 = `profit-plan` 3단계, 미보유 = `PriceHistory` 종가 분포 하단 · 중앙 · 상단. 수익률 · 목표가 · 도달 시점 저장 0 |
| FR-64 | 표본 부족이면 `zone.kind: unavailable` + `reasonCode`. 추정 0 |
| FR-65 | `GaugeTrackRecord.sampleCount < 20`이면 `lowSample: true`. 숨기지 않는다 |
| FR-66 | 30일 뒤 가격이 없는 최근 30일은 표본에서 제외 |
| FR-67 | 미보유 개별 `us_stock`은 `reasonCode: out_of_scope`(D12) |
| FR-68 | 보유 판정은 `PortfolioHolding`(`PortfolioTransaction` 집계, `ADR-002`) |

### 관련 · 남은 질문

| 대상 | 내용 |
|---|---|
| 선행 | `DB-REQ-017`(스키마) · `DB-REQ-013` |
| 구현 | `SRV-REQ-024` |
| 질문 | 지수/ETF 분류를 컬럼으로 둘지 화이트리스트(`VOO` · `SPY` · `QQQ`)로 둘지 — FR-50 선결 |
| 질문 | `signalType` 매핑(`DB-REQ-017`) · 피드백의 점수 반영(FR-14) |

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 이전: 실패사례 출처 `IndicatorTrackRecord.missesJson`, 적중률 `signal-performance` 계산(`InvestmentInsight` + `PriceHistory`), FR-2 · FR-4 는 `IndicatorTrackRecord.indicator` 기준. `kind` 4종
- **2026-10-29**: 전수 조사 — 실패사례 출처는 원장(`src` 에 `IndicatorTrack*` 0건). FR-3 "표본 1건 + `lowSample`"(B18, `SRV-REQ-024` FR-32) 폐기. FR-20~24 · 60~66 구현 확인, to-do → in-progress
- **2026-09-21**: 갭 감사 D11 ~ D13 — INV-14 · FR-67 확정, Q3 닫음
- **2026-09-21**: 갭 감사 — INV-10~14 · FR-60~68 추가(D2 · D3 · B9 · B10 · B18 · D11 · D12), FR-32 개정. 근거 `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
