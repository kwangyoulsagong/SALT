---
id: BFF-REQ-110
split_from: BFF-REQ-024
feature: F004
area: bff
kind: API
title: "투자 > 코치 > 성적 · 행동 기록 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, bff, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

신호 성적과 행동 코치 API를 정의한다.

---

## API Specs

### GET /api/app/signal-performance

- 신호 성적을 읽는다.

**Query Parameter**

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | - | 대문자로 |
| `signalKey` | string | - | 신호 |

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `status` · `signalType` | string \| null | 표본 20 미만이면 `insufficient_data` |
| `metrics` | object | `sampleCount`, `winRate`, `avgReturn`, `worstObservedReturn`, `lowSample`, `horizonHours`, `alwaysUpRate`, `excessWinRate` |
| `samples` · `generatedAt` | — | 서버 값 |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |

### GET /api/app/behavior-coach

- 행동 기록을 읽는다.

**Response — 200**

| 필드 | 타입 | 설명 |
|---|---|---|
| `status` · `tags` · `recommendedRules` · `evidence` | — | 서버 값 |
| `cards[]` | array | `id`, `title`, `message`, `severity`(`danger` 80 이상, 아니면 `warning`), `confidence`, `factCode`, `params` |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |

---

## API Integration

### 1. 요청 조건

- 토큰을 전달한다. 다시 시도하지 않는다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| `alwaysUpRate` 등이 없음 | `null` |
| `factCode`가 없음 | `null`과 `{}` |

### 3. 조회 동작

- 기본값을 채우지 않는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 4xx | 그대로 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 코치 화면 | 성적과 행동 |

### 6. 검증

- 주문 전 체크는 `BFF-REQ-002`, 익절 카드는 `BFF-REQ-004`다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-17 · FR-38 은 BFF-REQ-002 · FR-39 · FR-40 이 파일
- **2026-09-28**: 성적표 `insufficient_sample` 등 통과(FR-40)
