---
id: SRV-REQ-213
split_from: SRV-REQ-048
feature: F015
area: server
kind: API
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
title: "계정 > 사용 계측 · 데이터 등급 공개 API 정의"
priority: high
labels: [API 정의, API 연동, 계정 · 알림]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

사용 횟수를 세는 API와 저장하는 데이터의 등급을 알리는 API를 정의한다.

계측은 도메인과 종류만 받고, 등급 공개는 서비스마다 같은 모양이다.

---

## API Specs

### POST /api/identity/me/usage

- 화면 방문과 홈 카드 누름을 센다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `domain` | string | O | `savings`, `household`, `invest`, `tips` |
| `kind` | string | O | `visit`, `card_click` |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `counted` | `true` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `IDENTITY_USAGE_INVALID` | 모르는 도메인이나 종류 |

### GET /api/<service>/me/data-classification

- 그 서비스가 저장하는 사람 표와 등급. 누구에게나 같은 답. identity 는 `/api/identity/me/data-classification`.

#### Response — 200

```json
{ "success": true, "message": "success",
  "data": { "service": "household", "tables": [ { "table": "person_entry", "grade": "sensitive", "about": "person names and gift amounts" } ] } }
```

| 필드 | 설명 |
|---|---|
| `grade` | `record`, `financial`, `sensitive` |
| `about` | 표 설명 |

---

## API Integration

### 1. 요청 조건

- 로그인한 사용자만.

### 2. 응답 → 화면 매핑

| 값 | 화면 |
|---|---|
| 분류 | 저장하는 것과 AI 로 보내는 것의 공개 |

### 3. 조회 동작

- 등급과 설명의 원천은 표 주석 하나다(`"<등급>: <설명>"`, `DB-REQ-040`).
- AI 에 보내는 필드 목록은 투자 코치의 작성 지시가 읽는 필드와 테스트로 묶는다. LLM 을 부르는 곳은 코치 배치 둘뿐이고 사용자 id 는 보내지 않는다.

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 사람 표에 주석 없음 | 테스트가 실패한다 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| `usage_day` | 하루, 도메인, 종류마다 한 행에 횟수. 사람 열은 `sha256(user_id)` |
| 집계 | HTTP 로 열지 않고 `ops/salt.sh usage` 로 본다(`OPS-002`) |

### 6. 검증

- 계측 행에 금액, 시각, 사람 id 가 없다.
- 계정 삭제 때 함께 지워진다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: SRV-REQ-048 의 Changelog 에 대응표가 있다
