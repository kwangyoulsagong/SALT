---
id: BFF-REQ-140
split_from: BFF-REQ-049
feature: F014
area: bff
kind: API
title: "금융 팁 > 내 숫자로 읽기 API 정의 · 연동"
priority: medium
labels: [API 정의, API 연동, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-047-money-tips-query-api.md
---

## Summary

글을 내 숫자로 다시 읽는 API를 정의한다.

저축 목표와 급여 설정을 읽어 글 서비스에 넘기고 결과를 돌려준다. BFF는 금액을 계산하지 않는다.

---

## API Specs

### GET /api/app/tips/:slug/my-numbers

```json
{ "reading": { "kind": "...", "figures": [{ "key": "...", "label": "...", "amount": 100000, "ratio": null }], "checks": [{ "key": "...", "label": "...", "state": "met", "note": "..." }], "emptyReason": null, "estimated": false }, "degraded": false, "degradedSources": [] }
```

| 필드 | 설명 |
|---|---|
| `checks[].state` | `met` · `not_met` · `unknown` |
| `degradedSources` | `savings` · `household` · `content` |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 토큰이 거절됨 |
| 404 | 글이 없다 |

---

## API Integration

### 1. 요청 조건

- 저축 목표와 급여 설정을 동시에 읽는다. 호출마다 1.5초까지 기다린다.
- 급여 항목을 꺼 두었으면 쓰지 않는다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 원천 하나 실패 | 그 원천 없이 읽고 `degradedSources`에 이름 |
| 글 서비스 실패 | `reading: null`. 화면은 글의 예시를 보여준다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · 2 · 5 BFF-REQ-049 · FR-3 · 4 BFF-REQ-138 · FR-6 BFF-REQ-139 · FR-7 BFF-REQ-140
- **2026-11-20**: 금융 팁 화면 옆 영역에서도 때맞춘 팁 사용. 계약 변경 없음
- **2026-11-05**: 목록과 글, 때맞춘 팁, 퀴즈, 내 숫자 API 구현
- 관련 문서: `SRV-REQ-047`, `FE-REQ-060`
