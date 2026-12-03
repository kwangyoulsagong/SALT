---
id: BFF-REQ-051
feature: F016
area: bff
kind: API
title: "투자 > 왜 움직였나 > 카드 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

오늘 가격이 왜 움직였는지 보여주는 카드 API를 정의한다.

등락을 시장, 업종, 종목 몫으로 나눈 값과 확인된 사실, 원인, 요약 문장을 한 번에 내려준다. 숫자 계산과 문장 작성은 서버가 한다.

---

## API Specs

### GET /api/app/market/kr/:code/why-moved, GET /api/app/market/:symbol/why-moved

- 앞은 국내 주식, 뒤는 코인이다.

#### Response — 200

```json
{ "success": true, "data": { "status": "ok", "date": "2026-12-03", "show": true, "reasons": ["large_move"], "usualRate": null, "split": { "total": 4.1, "market": 0.5, "sector": null, "idio": 3.6, "method": "market_adjusted", "marketIndex": "KOSPI", "sectorIndex": null, "sectorName": null }, "facts": [], "unavailable": [], "cause": null, "summary": null, "gate": "quiet" } }
```

| 필드 | 설명 |
|---|---|
| `status` | `ok` · `unavailable`. 국내는 `disabled`도 있다 |
| `reasons` | `large_move` · `vi` · `market_action` · `halt` · `warning` |
| `split.method` | `regression` · `market_adjusted` · `benchmark` |
| `facts[]` | `id`, `kind`, `at`, `source`, `title`, `value`, `tag` |
| `facts[].kind` | `news` · `disclosure` · `vi` · `market_action` · `halt` · `warning` · `flow` · `crypto_news` · `crypto_warning` |
| `unavailable` | 못 읽은 사실 종류 |
| `cause` | `causes[]`(`kind`, `strength`, `headline`, `note`, `factId`, `at`, `evidence[]`)와 `result` 또는 `null` |
| `summary` | `text`, `citations[]`, `label`(`ai` · `server`), `generatedAt` 또는 `null` |
| `gate` | `ok` · `quiet` · `pending` · `no_citation` · `guard_blocked` · `no_split` · `no_card` · `disabled` · `unavailable` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 코드나 심볼 형식이 틀림 |
| 401 | 토큰이 없다 |
| 서버의 4xx | 그대로 전달 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다. 응답을 캐시하지 않는다.
- 카드와 요약 문장을 동시에 부른다. 각각 800ms까지 기다리고 한 번 다시 시도한다.

### 2. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| 모르는 사실 종류, 이유, 원인 종류 | 그 항목만 버린다 |
| 원인의 단계와 근거 수가 맞지 않음(`likely`는 근거 2개 이상, `possible`은 1개 이상) | 그 원인을 버린다 |
| 원인 값의 모양이 틀림 | `cause: null`. 다른 값은 그대로 |
| AI 요약이 인용이 없거나 이 응답에 없는 사실을 인용 | `summary: null`, `gate: "pending"` |
| 요약 호출 실패 | `gate: "unavailable"`. 카드는 보여준다 |

### 3. Empty / Error

| 상태 | 결과 |
|---|---|
| 서버 5xx, 시간 초과, 모양이 틀림 | 200 `status: "unavailable"` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · 6 · 7 BFF-REQ-051 · FR-3 BFF-REQ-141 · FR-4 BFF-REQ-142 · FR-2 · 5 BFF-REQ-143
- **2026-11-13**: 원인(`cause`) 추가
- **2026-11-12**: 요약 문장과 상태(`summary`, `gate`), 소식 태그 추가. 요약은 BFF가 서버 두 경로를 합침
- **2026-11-10**: 로그인 없는 시세 보기(`ADR-011`)로 국내 소유자 전용 문구 삭제
- **2026-11-09**: 왜 움직였나, 오늘 소식 `related`, 표의 `moveCard` 구현
- **2026-11-06**: 시장 조치, 오늘 소식, 장중 수급(프로그램만), 상태 표시 구현. 시장 조치는 별도 경로 없이 요약과 상세에 실음
- 관련 문서: `FEATURE-016`, `SRV-REQ-051`, `SRV-REQ-052`, `SRV-REQ-053`, `FE-REQ-063`, `FE-REQ-065`, `BFF-REQ-040`, `BFF-REQ-052`
