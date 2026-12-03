---
id: SRV-REQ-240
split_from: SRV-REQ-063
feature: F017
area: backend
kind: FEAT
title: "코치 > 해설 > 지난 날 읽기 API 정의"
priority: high
labels: [API 정의, 코치]
created: 2026-11-26
revised: 2026-12-03
status: in-progress
---

## Summary

지난 날의 해설을 읽는 API를 정의한다.

날마다 마지막 저장본을 원문 그대로 최신 날부터 주고, 그날 등락과 그 뒤 지금까지 등락을 붙인다.

---

## API Specs

### GET /api/ai-coach/explanation/history

- 오늘 이전 날의 해설 목록을 준다. 로그인해야 한다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 1~20자 |
| `mode` | `scalp` \| `long_term` | O | 모드 |
| `days` | int | X | 1~14. 기본 7 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| 날마다 해설 | 그날 마지막 저장본 원문. 최신 날이 먼저 |
| `dayChangeRate` | 그날 종가의 전 봉 대비 등락. 못 읽으면 null |
| `changeSinceRate` | 그날 종가에서 지금까지 등락. 못 읽으면 null |

- `track` 과 `miss` 문장은 지금 값으로 만드는 것이라 담지 않는다.
- 빗나간 날도 고르지 않고 다 준다.

#### Error

| 코드 | 경우 |
|---|---|
| 400 | `days` 가 범위 밖 |

---

## API Integration

### 1. 요청 조건

- 저장값만 읽는다. 지난 해설을 지금 데이터로 다시 만들지 않는다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 일봉을 못 읽음 | 문장은 그대로 주고 두 등락만 null |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4 이 파일
