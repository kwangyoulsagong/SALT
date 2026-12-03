---
id: BFF-REQ-041
feature: F010
area: bff
kind: API
title: "투자 > 판정 > 목표 비중 API 정의 · 연동"
priority: high
created: 2026-09-29
revised: 2026-12-03
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §4-3 6 · §9-4 · §10 슬라이스 5
---

## Summary

목표 비중 안내 API를 정의한다.

비중과 금액은 서버 값 그대로다. BFF는 과거 성적, 근거, 실패 사례가 모두 붙었을 때만 비중을 내보낸다.

## API Specs

### 목표 비중 (FR-1 · FR-2)

```
GET /api/app/coach/target-weights
```

| 필드 | 설명 |
|---|---|
| 행 | `status`(부족 · 초과 · 맞음 · `no_room`), `gapCapped`, `currentValueKrw` |
| 합계 | `outsideRuleWeight` · `fundableKrw` |
| `excluded.reason` | `no_record` 등 |
| 과거 성적 | 규칙의 CAGR · 변동성 · 낙폭 · 상승 포착 · 평균 노출, 비트코인 보유의 CAGR · 낙폭, `claims`, 실패 사례, 기간, 등록 키, 수수료 |
| `altShare` | 알트 비중 검증 기록. 알트 비중 자체는 어디에도 없다 (FR-5) |
| `live` · `recordSource` | 실제 운영 기록 (FR-6) |

### 투자금 (FR-3)

- `PUT /api/app/coach/risk-budget`이 `investableCapital`을 받는다. 응답 `settings.investableCapitalKrw`는 0 이하면 `null`이다.

## API Integration

### 1. 요청 조건

- 1.5초까지 기다리고 한 번 다시 시도한다.

### 2. 응답 → 화면 매핑 (FR-2 · FR-4~7)

| 상황 | 결과 |
|---|---|
| 과거 성적이나 실패 사례(놓친 상승, 잃은 달 각 1건)가 없음 | `blocked: disclosure_missing` |
| 변동성이 없는 행 | 뺀다. 남는 행이 없으면 `blocked: no_volatility` |
| 서버 사유 `stale_inputs` | 그대로. 모르는 사유는 `no_volatility` |
| 모르는 상태나 0~1 밖 비중 | 그 행을 뺀다 |
| `claims`가 `true`가 아님 | 거짓 |
| 등록 키나 후보가 없음 | `altShare: null` |
| 운영 기록이 30주 미만이거나 빠진 값이 있음 | `live`로 표시하지 않는다 |

### 3. Empty / Error

| 상황 | 결과 |
|---|---|
| 주문 기능이 없다는 표시(`orderExecution: false`)가 없음, 5xx | 200 `unavailable` |
| 4xx | 그대로 |

## Changelog

- 관련 문서: `SRV-REQ-024` FR-182~186 · FR-196 · `BFF-REQ-040`
- 구현: `services/target-weight.viewmodel.ts` · `app-target-weight.service.ts`
  - `BFF-REQ-040` 은 F011 몫이라 이 REQ 는 041 이다(첫 커밋 `d04bbd2` 메시지에는 040, `11e7a65` 에서 주석 정정)
  - 출처: `requirements/reports/research/2026-09-27-ai-judgment-upgrade.md` §4-3
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-10-29**: 변경 없음. 프론트 `entities/coach/api/endpoints.ts` 의 다른 줄(리스크 예산 경로 주석 "게이지 3" → "게이지 · 측정")만 바뀌었다 — 이 REQ 를 가리키는 경로 상수 · 주석 무변경(F009 슬라이스 9)
- **2026-10-07**: FR-7 — 재료 정지 `stale_inputs`(F010 슬라이스 7, `1efb44d`)
- **2026-09-29**: 초판 · FR-1~3 완료(`d04bbd2` · 번호 정정 `11e7a65`)
- **2026-09-29**: FR-4~6 — target-weight@2 알트 규칙 밖 · 라이브 원장(`ae69599`)
