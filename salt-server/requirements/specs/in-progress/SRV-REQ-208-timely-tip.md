---
id: SRV-REQ-208
split_from: SRV-REQ-047
feature: F014
area: server
kind: API
title: "금융 팁 > 때맞춘 팁 조회 API 정의"
priority: medium
labels: [API 정의, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
---

## Summary

로그인한 사용자에게 지금 맞는 팁 0~1건을 주고 닫는 API를 정의한다.

저축과 가계부에서 온 일과 달에 따라 팁을 고르며, 닫은 글은 다시 나오지 않는다.

---

## API Specs

### GET /api/content/me/tip

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `context` | `home`, `savings`, `household` | X | 보여 줄 화면 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `tip` | `slug`, `title`, `summary`, `trigger`, `sourceUrl`, `sourceName`, `validUntil` 또는 `null` |

### POST /api/content/me/tips/{slug}/dismiss

- 두 번 닫아도 같은 응답이다.

#### Response — 200

| 필드 | 설명 |
|---|---|
| `slug`, `dismissed` | `dismissed: true` |

---

## API Integration

### 1. 조회 동작

| 신호 | 내용 |
|---|---|
| `savings.GoalCreated` | 결혼, 주거 목표 |
| `savings.GoalReached` | 목표 달성 |
| `household.FixedCostIncreased` | `housing`만. 금액과 가맹점은 읽지 않는다. 월세 세액공제 글로 잇는다 |
| 달 | 5월, 11월, 12월 |

- 일에서 온 팁이 먼저, 그다음 최근 신호, 원문 순서다.

### 2. Empty / Error

| 상황 | 결과 |
|---|---|
| 공개 꺼짐, 맞는 글 없음 | `tip: null` |
| 닫은 글, 확인 필요 글 | 후보에서 뺀다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-047` 첫 파일의 대응 줄 참고
