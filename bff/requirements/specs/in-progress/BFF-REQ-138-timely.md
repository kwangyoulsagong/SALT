---
id: BFF-REQ-138
split_from: BFF-REQ-049
feature: F014
area: bff
kind: API
title: "금융 팁 > 때맞춘 팁 API 정의 · 연동"
priority: medium
labels: [API 정의, API 연동, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-047-money-tips-query-api.md
---

## Summary

때맞춘 팁 조회와 닫기 API를 정의한다.

지금 상황에 맞는 팁을 많아야 하나 보여주고, 닫을 수 있다.

---

## API Specs

### GET /api/app/tips/for-me

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `context` | string | 예 | `home` · `savings` · `household` |

#### Response — 200

```json
{ "tip": { "slug": "...", "title": "...", "summary": "...", "trigger": "...", "sourceUrl": "...", "sourceName": "...", "validUntil": "..." }, "degraded": false }
```

### POST /api/app/tips/:slug/dismiss

```json
{ "slug": "...", "dismissed": true }
```

#### Error

| 코드 | 경우 |
|---|---|
| 400 `INVALID_TIP_CONTEXT` | 모르는 `context` |
| 401 | 토큰이 없다 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다. `Cache-Control: no-store`. 조회는 1.5초까지 기다린다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 보여줄 팁 없음 | `tip: null` |
| 시간 초과, 서버 오류 | `tip: null`, `degraded: true` |
| 401 | 그대로 401 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · 2 · 5 BFF-REQ-049 · FR-3 · 4 BFF-REQ-138 · FR-6 BFF-REQ-139 · FR-7 BFF-REQ-140
- **2026-11-20**: 금융 팁 화면 옆 영역에서도 때맞춘 팁 사용. 계약 변경 없음
- **2026-11-05**: 목록과 글, 때맞춘 팁, 퀴즈, 내 숫자 API 구현
- 관련 문서: `SRV-REQ-047`, `FE-REQ-060`
