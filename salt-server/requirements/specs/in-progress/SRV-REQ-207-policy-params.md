---
id: SRV-REQ-207
split_from: SRV-REQ-047
feature: F014
area: server
kind: API
title: "금융 팁 > 제도 파라미터 조회 API 정의"
priority: medium
labels: [API 정의, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
---

## Summary

제도 숫자를 키와 기준일로 주는 API를 정의한다.

저축과 가계부 계산이 읽으며, 공개 설정과 무관하게 인증 없이 부른다.

---

## API Specs

### GET /api/content/policy-params/{key}

#### Path Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `key` | string | O | 제도 키 |

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `on` | `YYYY-MM-DD` | X | 기준일. 없으면 오늘(한국 시간) |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `key`, `validFrom`, `validTo` | 키와 적용 기간 |
| `value` | 숫자 문자열(비율 `0.40` 그대로) 또는 `null` |
| `text`, `unit` | 글 값, 단위 |
| `sourceUrl`, `asOf` | 출처, 기준일 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `INVALID_DATE` | `on` 형식 오류 |

---

## API Integration

### 1. 조회 동작

- 원문을 동기화할 때 줄마다 `content.PolicyParamChanged` 이벤트를 낸다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-047` 첫 파일의 대응 줄 참고
