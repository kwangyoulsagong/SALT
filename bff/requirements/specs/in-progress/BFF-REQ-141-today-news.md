---
id: BFF-REQ-141
split_from: BFF-REQ-051
feature: F016
area: bff
kind: API
title: "투자 > 국내 > 오늘 소식 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

국내 종목의 오늘 소식 API를 정의한다.

시황과 공시 제목을 최신순으로 내려준다. 링크와 본문은 없다.

---

## API Specs

### GET /api/app/market/kr/:code/news

#### Response — 200

| 필드 | 설명 |
|---|---|
| `data.status` | `ok` · `disabled` · `unavailable` |
| `data.code`, `date`, `collectedAt` | 종목, 날짜, 마지막 수집 시각 |
| `data.scope` | `today` · `recent`(오늘 소식이 없어 최근 7일) |
| `data.items[]` | `id`, `kind`(`news` · `disclosure`), `provider`, `title`, `publishedAt`, `related[]`(`code`, `name`, `changeRate`), `tag` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 코드 형식이 틀림 |

---

## API Integration

### 1. 요청 조건

- 로그인이 필요하다. 800ms까지 기다린다.

### 2. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| 모르는 `kind` | 버린다 |
| `related` · `scope`가 없음 | `[]`, `today` |
| 태그는 BFF-REQ-147를 따른다 | |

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
