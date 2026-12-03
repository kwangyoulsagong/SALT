---
id: BFF-REQ-066
split_from: BFF-REQ-020
feature: F003
area: bff
kind: API
title: "투자 > 밴드 적립 > 적립 완료 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

밴드 적립 완료 기록 API를 정의한다.

자산별 적립 완료를 보내면 연속 주차와 누적 금액을 돌려준다.

---

## API Specs

### POST /api/app/plan/weekly/complete

- 이번 주 적립 완료를 기록한다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `weekOf` | string | 예 | `YYYY-MM-DD` |
| `executions[].asset` | string | 예 | `btc` · `kospi`. 겹치면 안 된다 |
| `executions[].amountKrw` | integer | 아니오 | 없으면 계획 금액 |

#### Response — 200

```json
{ "success": true, "data": { "weekOf": "2026-11-30", "streakWeeks": 4, "cumulativeKrw": 600000 } }
```

#### Error

| 코드 | 경우 |
|---|---|
| 400 `VALIDATION_ERROR` | 요청 모양이 틀렸다 |
| `PLAN_EXECUTION_INVALID` | 적립 금액이 틀렸다 |
| `PLAN_WEEK_NOT_CURRENT` | 이번 주가 아니다 |
| `PLAN_NOT_CONFIGURED` | 설정 전이다 |

---

## API Integration

### 1. 요청 조건

- 로그인해야 한다.
- 개인 금액이 있어 `Cache-Control: no-store`로 응답한다.
- 서버 `POST /plan/weekly/complete`를 3초 안에 한 번 부른다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-12 · 19 이 파일
- **2026-11-19**: FR 대조 정리, in-progress → done
- **2026-11-19**: F003 v2 순서 3 구현
- **2026-09-21**: 설정 계약 변경(D9), 이번 달 합계 신설(B20), 온보딩 저장 경로(B12)
