---
id: SRV-REQ-211
split_from: SRV-REQ-048
feature: F015
area: server
kind: API
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
title: "계정 > 내 데이터 내보내기 · 계정 삭제 API 정의"
priority: high
labels: [API 정의, API 연동, 계정 · 알림]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

서비스별 내 데이터를 내보내고 계정을 지우는 API를 정의한다.

내보내기는 서비스마다 표 단위로 주고, 삭제는 비밀번호를 다시 확인한 뒤 서비스마다 지우고 계정을 마지막에 지운다.

---

## API Specs

### GET /api/<service>/me/data

- 그 서비스가 가진 내 데이터. identity 는 `/api/identity/me/data`, 투자(Express)는 `/api/investment/me/data`.

#### Path Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `service` | string | O | 서비스 이름. 모르면 404 |

#### Response — 200

```json
{ "success": true, "message": "success",
  "data": { "service": "savings", "tables": [ { "name": "goals", "columns": ["id", "name"], "rows": [["g1", "여행"]] } ] } }
```

| 필드 | 설명 |
|---|---|
| `rows` | 값은 전부 글자. 없으면 `null`. 시각은 UTC |
| 제외 | 비밀번호 해시, 아웃박스, 운영 로그 |

### POST /api/identity/me/erase-grant

- 비밀번호를 다시 확인하고 5분짜리 삭제 허가를 준다. 사용자마다 10분에 5번까지.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `password` | string | O | 1~200자 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `eraseToken` | 삭제 허가 |
| `expiresIn` | 남은 시간(초) |

#### Error

| 코드 | 경우 |
|---|---|
| 403 `REAUTH_FAILED` | 비밀번호가 틀림 |

### DELETE /api/<service>/me/data

- 그 서비스의 내 데이터를 지운다. 다시 불러도 안전하다.

#### Request Header

| 이름 | 필수 | 설명 |
|---|---|---|
| `X-Salt-Erase` | O | 삭제 허가 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `service` | 서비스 |
| `deleted` | 표 이름마다 지운 행 수 |

#### Error

| 코드 | 경우 |
|---|---|
| 403 `ERASE_GRANT_REQUIRED` | 허가가 없거나 만료, 다른 사람의 것 |

### DELETE /api/identity/me

- 마지막 단계. 계정을 지우고 서비스별 행 수를 기록한다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `deleted` | object | O | 서비스별, 표별 지운 행 수 |

#### Error

| 코드 | 경우 |
|---|---|
| `INVALID_DELETION_COUNTS` | 행 수 모양이 틀림 |
| 403 `ERASE_GRANT_REQUIRED` | 허가 없음 |

---

## API Integration

### 1. 요청 조건

- 본인만. 지우기는 접근 토큰과 삭제 허가가 같은 사람일 때만.

### 2. 응답 → 화면 매핑

| 값 | 화면 |
|---|---|
| 서비스별 `tables` | BFF 가 모아 zip 하나로 내려 준다(`BFF-REQ-046`) |

### 3. 조회 동작

- 내보내기는 서버에 사본을 저장하지 않고 요청의 응답으로 바로 준다.

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 지운 계정의 토큰 갱신 | 401 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| BFF | 서비스를 순서대로 지운 뒤 계정을 마지막에 지운다. 행 수를 그 자리에서 모아야 해서 이벤트를 쓰지 않는다 |
| 원장 | 판정 원장에는 사람 열이 없다. 사람의 예상 기록 둘은 지우고, LLM 호출 기록은 사람 열만 비운다 |

### 6. 검증

- 지운 뒤 그 사람의 행은 0, 남의 행은 그대로.
- 계정 삭제와 삭제 기록(사람 열 없음)은 한 트랜잭션이다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-048 의 Changelog 에 대응표가 있다
