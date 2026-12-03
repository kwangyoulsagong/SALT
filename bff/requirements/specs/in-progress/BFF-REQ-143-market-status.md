---
id: BFF-REQ-143
split_from: BFF-REQ-051
feature: F016
area: bff
kind: API
title: "투자 > 국내 > 시장 조치와 상태 표시 API 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

시장 조치와 종목 상태 표시를 기존 국내 응답에 담는 규칙을 정의한다.

별도 API는 없고 국내 시장 요약, 종목 상세, 시세 표 응답에 값을 더한다.

---

## API Specs

| 값 | 담기는 응답 | 설명 |
|---|---|---|
| `marketActions[]` | 요약, 상세 | `market`, `kind`, `stage`, `direction`, `startedAt`, `endedAt`, `resumesAt`, `source`, `active` |
| `quote.status[]` | 상세, 표 | `halted` · `paused` · `vi` · `administrative` · `caution` · `warning` · `danger` · `attention` · `liquidation` · `overheat` |
| `moveCard` | 표 | 왜 움직였나 카드가 있는 종목 |

---

## API Integration

### 1. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| `marketActions`가 없음 | `[]` |
| `moveCard`가 없음 | `false` |
| 모르는 조치 종류나 상태 | 버린다 |
| `source: "inferred"` | 화면이 `추정`을 붙인다 |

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
