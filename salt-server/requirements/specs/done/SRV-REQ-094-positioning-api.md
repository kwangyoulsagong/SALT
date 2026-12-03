---
id: SRV-REQ-094
split_from: SRV-REQ-037
feature: F008
area: server
kind: API
title: "코치 > 쏠림 신호 API 정의"
priority: high
labels: [API 정의, 코치]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
---

## Summary

선물 펀딩비와 김치 프리미엄이 지금 어디쯤인지 주는 API를 정의한다.

지금 상태와 과거 같은 신호 뒤의 가격 분포를 소유자에게만 준다. 매매 신호나 과열 판정은 없다.

---

## API Specs

### GET /api/coach/positioning

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 1~20자 영문과 숫자 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `symbol` | 종목 |
| `asOf` | 기준 봉 마감(UTC 자정) |
| `blockedReason` | `not_generated` \| `stale_inputs` \| null |
| `funding` | `state`(`long_crowded`, `short_crowded`, `neutral`), `rate`, `percentile1y`, `sample`, `openInterest{usd, at, change7d}` |
| `kimchi` | 김치 프리미엄 |
| `reactions` | 신호 종류 4개 × 기간 3개의 반응 |
| `label` | `쏠림 신호 (매매 신호 아님)` |
| `disclaimer` | 고지 |

#### Error

| 코드 | 경우 |
|---|---|
| 404 | 소유자가 아니다 |

---

## API Integration

### 1. 요청 조건

- 주요 사건과 같은 소유자 판정이다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 배치가 3일 넘게 지남 | `stale_inputs` |
| 미결제약정이 1일 넘게 지남 | `openInterest` null |
| 모르는 상태 코드 | 그 항목을 뺀다 |

- 반응에는 주요 사건과 같은 근거 조건을 건다.

### 3. 조회 동작

- `current` 는 지금 쏠림이나 20일 안에 넘어선 상태다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-11 이 파일
