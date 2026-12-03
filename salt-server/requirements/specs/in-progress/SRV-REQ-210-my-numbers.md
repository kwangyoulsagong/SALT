---
id: SRV-REQ-210
split_from: SRV-REQ-047
feature: F014
area: server
kind: API
title: "금융 팁 > 내 숫자로 다시 읽기 API 정의"
priority: medium
labels: [API 정의, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
---

## Summary

사용자의 저축 목표와 급여를 받아 글의 숫자를 다시 계산하는 API를 정의한다.

BFF가 사실을 읽어 넘기고, content 서비스는 저장하지 않은 채 오늘 유효한 제도 파라미터로 계산한다.

---

## API Specs

### POST /api/content/me/tips/{slug}/my-numbers

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `goals` | 배열(최대 200) | X | `null`이면 저축을 못 읽음. 빈 배열은 목표 없음 |
| `goals[].template`, `status`, `saved` | string | O | 목표 종류, 상태, 모은 금액(원 정수 문자열) |
| `goals[].monthlyPlan`, `targetDate` | string | X | 월 계획, `YYYY-MM-DD` |
| `wage.state` | `set`, `not_set`, `unread` | O | 급여 상태 |
| `wage.basis`, `amount` | `hourly` 또는 `monthly`, 금액 | `set`일 때 | 급여 |
| `wage.monthlyHours` | 1~400 | X | 월 근로 시간 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `slug`, `kind` | 글과 계산 종류 |
| `figures[]` | `key`, `label`, `amount`(원) 또는 `ratio` |
| `checks[]` | `key`, `label`, `state`(`met`, `not_met`, `unknown`), `note` |
| `emptyReason`, `estimated` | 비는 사유, 추정 여부 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `INVALID_GOAL_FACT` | 없는 날짜 |
| 400 `INVALID_WAGE_FACT` | `set`인데 `basis`나 0보다 큰 금액이 없음 |
| 404 `TIP_MY_NUMBERS_NOT_FOUND` | 계산이 없는 글 |
| 404 | 공개 꺼짐 |

---

## API Integration

### 1. 요청 조건

- 대상 글은 주택청약, 결혼, 예금보호, 월세 네 가지다.
- 받은 사실은 저장하지 않고 로그에 남기지 않는다.

### 2. 응답 → 화면 매핑

| 값 | 규칙 |
|---|---|
| 요건 | 원천을 못 읽었거나 앱이 모르는 요건(무주택, 세대주, 금융회사, 주택 규모, 받은 적)은 `unknown` |
| 경계 | 그 값까지 포함 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-047` 첫 파일의 대응 줄 참고
