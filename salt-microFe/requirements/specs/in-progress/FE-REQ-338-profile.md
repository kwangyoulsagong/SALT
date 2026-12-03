---
id: FE-REQ-338
split_from: FE-REQ-028
feature: F004
area: fe
kind: API
title: "투자 > 코치 설정 API 연동 정의"
priority: critical
labels: [API 연동, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 설정 조회와 저장의 API 연동을 정의한다.

처음 모드, 매도 돌아보는 기간, 매입가 숨김을 서버에 저장한다.

---

## API Specs

### 설정 조회

`GET /api/app/ai-coach/profile`

Response — 200

| 필드 | 타입 | 설명 |
|---|---|---|
| `hidePurchasePrice` | boolean | 매입가 숨김 |
| `defaultMode` | `scalp` \| `long_term` \| null | 처음 모드 |
| `panicSellWindowHours` | number \| null | 1~168 |

### 설정 저장

`PATCH /api/app/ai-coach/profile`

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `hidePurchasePrice` | boolean | N | 바꾼 값만 보낸다 |
| `defaultMode` | string | N | |
| `panicSellWindowHours` | number | N | |

---

## API Integration

### 1. 요청 조건

| 항목 | 값 |
|---|---|
| 저장 | 바꾼 필드만, 다시 시도 0회 |
| 먼저 바꾸기 | 하지 않는다 (매입가 숨김 표시 전환 제외) |

### 2. 응답 → 화면 매핑

| 응답 | 화면 |
|---|---|
| `null` 필드 | 그 항목만 불러올 수 없음 |

### 3. 조회 동작

| 항목 | 값 |
|---|---|
| 저장 성공 | 응답을 설정 값으로 쓰고 종목 판단과 리포트를 다시 불러온다 |

### 4. Empty / Error

| 상황 | 동작 |
|---|---|
| 설정 없음 | 서버가 만들어 준다 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 코치 설정 | 설정 폼 |

### 6. 검증

- 알림 수준 항목은 두지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-50~52
