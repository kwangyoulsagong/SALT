---
id: BFF-REQ-142
split_from: BFF-REQ-051
feature: F016
area: bff
kind: API
title: "투자 > 국내 > 장중 수급 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

국내 종목의 장중 프로그램 매매 API를 정의한다.

외국인, 기관, 개인의 장중 수급은 없다.

---

## API Specs

### GET /api/app/market/kr/:code/flows/intraday

#### Response — 200

```json
{ "success": true, "data": { "status": "ok", "code": "005930", "date": "2026-12-03", "program": { "at": "...", "netQuantity": "1000", "netValue": 100000000, "buyValue": 300000000, "sellValue": 200000000, "collectedAt": "..." } } }
```

| 필드 | 설명 |
|---|---|
| `program` | 값이 없으면 `null` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 코드 형식이 틀림 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다. 800ms까지 기다린다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 서버 5xx, 모양이 틀림 | `status: "unavailable"` |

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
