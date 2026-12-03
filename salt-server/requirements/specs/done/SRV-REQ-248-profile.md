---
id: SRV-REQ-248
split_from: SRV-REQ-001
title: "코치 > 투자 성향 프로필 API 정의"
priority: high
labels: [API 정의, 코치]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

투자 성향 프로필의 조회와 저장 API를 정의한다.

성향, 비중 한도, 기본 모드, 알림 수준, 매입가 숨김을 사용자마다 저장한다.

---

## API Specs

### GET /api/ai-coach/profile

- 내 프로필을 준다. 로그인해야 한다.

#### Response — 200

| 필드 | 설명 |
|---|---|
| `riskTolerance` | 투자 성향. 기본 `medium` |
| `maxSingleAssetWeight` | 단일 자산 비중 한도. 기본 0.6 |
| `rebalanceBand` | 리밸런싱 밴드. 기본 0.1 |
| `panicSellWindowHours` | 급한 매도를 판정하는 시간. 기본 24 |
| `defaultMode` | 기본 모드. 없으면 null |
| `notificationLevel` | 알림 수준. 없으면 null |
| `hidePurchasePrice` | 매입가 숨김. 기본 false |

### PATCH /api/ai-coach/profile

- 보낸 값만 바꾼다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `riskTolerance` | `low` \| `medium` \| `high` | X | 투자 성향 |
| `maxSingleAssetWeight` | number | X | 0.05~1 |
| `rebalanceBand` | number | X | 0.01~0.5 |
| `panicSellWindowHours` | int | X | 1~168 |
| `defaultMode` | `scalp` \| `long_term` | X | 기본 모드 |
| `notificationLevel` | `low` \| `medium` \| `high` | X | 알림 수준 |
| `hidePurchasePrice` | boolean | X | 매입가 숨김 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 범위를 벗어난 값 |

---

## API Integration

### 1. 요청 조건

- 로그인한 사용자 본인의 값만 읽고 쓴다.

---

## Changelog

- **2026-12-03**: 번호를 바꿈. 나눌 때 매긴 `SRV-REQ-073`은 먼저 열린 국내 5분봉 작업이 쓰고 있었다
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-001 에서 프로필 부분
