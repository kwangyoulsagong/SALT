---
id: SRV-REQ-197
split_from: SRV-REQ-046
feature: F013
area: server
kind: API
title: 가계부 > 빠른 입력과 파싱 API
priority: high
labels: [API 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
---

## Summary

빠른 입력 제안과 한 줄, 결제 문자 파싱 API 를 정의한다.

파싱은 저장하지 않고 후보만 돌려준다. 결제 문자 원문은 저장하지도 로그에 남기지도 않는다.

---

## API Specs

모든 경로는 로그인한 사용자 본인의 기록만 다룬다. 응답은 `{ success, message, data }` 형식이고 금액은 원 단위 정수다.

### GET /api/household/suggestions

| 필드 | 설명 |
|---|---|
| `merchants` | 최근 30일 가맹점. 횟수 순 8개와 마지막 분류, 금액, 횟수 |
| `categories` | 보관하지 않은 분류 `{ key, bucket, name, custom, archived }` |
| `emotions` | 감정 태그 키 |

### POST /api/household/parse

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `mode` | O | `line`(한 줄) 또는 `messages`(결제 문자) |
| `text` | O | 원문. 길이 상한이 있다 |

```json
{ "candidates": [{ "amount": 4500, "merchant": "카페", "spentOn": "2026-12-03", "installmentMonths": null,
  "paymentMethod": "card", "category": "cafe", "categorySource": "history" }], "skipped": [] }
```

| 필드 | 설명 |
|---|---|
| `categorySource` | `history`(최근 같은 가맹점), `rule`(낱말 표), `null` |
| `skipped` | 후보로 만들지 못한 줄 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `PARSE_MODE_INVALID` | 모르는 방식 |
| 400 `PARSE_TEXT_TOO_LONG` | 길이 초과 |

---

## API Integration

### 1. 파싱 규칙

| 항목 | 동작 |
|---|---|
| 금액 | 정규식으로 확정한다. 만, 천, 쉼표 표기를 읽는다 |
| 분류 | 최근 같은 가맹점, 다음은 낱말 표. LLM 은 쓰지 않는다 |
| 가림 | 카드번호, 이름, 누적 금액은 파싱 전에 지운다 |
| 원문 | 요청을 처리하는 동안만 메모리에 둔다. 예외 메시지에도 넣지 않는다 |
| 취소 문자 | 버린다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2, FR-3, FR-4
- **2026-11-04**: 구현. 분류 제안에서 LLM 을 뺌
