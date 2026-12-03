---
id: BFF-REQ-144
split_from: BFF-REQ-052
feature: F017
area: bff
kind: API
title: "투자 > AI 코치 > 해설 스트림 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, AI 코치]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

해설을 문장 단위로 받는 스트림 API를 정의한다.

저장한 해설이 없을 때 패널이 연다.

---

## API Specs

### GET /api/app/ai-coach/explain/stream

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 예 | 영문 대문자와 숫자 1~20자 |
| `mode` | string | 예 | `scalp` · `long_term` |

- SSE 응답

| 이벤트 | 데이터 |
|---|---|
| `snapshot` · `done` · `fallback` | `symbol`, `mode`, `tier`(`latest` · `previous` · `template` · `none`), `aiGenerated`, `provider`, `generatedAt`, `sentences[]`, `disclaimer` |
| `sentence` | `section`, `text`, `citations[]`(`id`, `label`, `at`, `url`) |
| `error` | `{ "code": "EXPLAIN_STREAM_FAILED" }` 또는 `EXPLAIN_CONTRACT` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `INVALID_SYMBOL` · `INVALID_MODE` | 값이 틀림 |
| 401 | 토큰이 없다 |

---

## API Integration

### 1. 요청 조건

- 15초마다 `: ping`을 보낸다. 서버가 30초 동안 조용하면 끊는다.
- 압축과 버퍼링을 쓰지 않는다.
- 화면을 떠나면 서버 연결도 끊는다.

### 2. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| 빈 문장, 인용 없는 문장 | 그 문장을 버린다 |
| 해설 전체의 모양이 틀림 | `error` `EXPLAIN_CONTRACT` |
| 인용 주소가 http(s)가 아님 | `url: null` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6 · 8 · 4 BFF-REQ-052 · FR-2 · 7 BFF-REQ-144 · FR-3 BFF-REQ-145 · FR-0 · 1 BFF-REQ-146 · FR-5 BFF-REQ-147
- **2026-11-14**: 회사 사정을 사실 값(`brief`)으로 바꾸고 `recent` 추가
- **2026-11-13**: 한 장 패널, 해설 스트림, 내 기준 추가(평단 포함). 기간별로 따로 있던 `/scenario` · `/explanation`은 410
- **2026-11-12**: 소식 태그 추가, 코인 뉴스 서버 경로 변경, 주간 변동 범위(`/coach/forecast`) 삭제
- **2026-11-11**: 점검, 해설, 등급, 시나리오 추가. 즉석 해설 삭제
- **2026-11-10**: 판단을 막는 `renderable`을 없애고 꼬리표로 바꿈(`ADR-010`). 마지막 판단, 호가 `pending`, 소식 `scope` 추가
- 관련 문서: `FEATURE-017`, `SRV-REQ-053`, `FE-REQ-063`, `FE-REQ-064`, `BFF-REQ-023`, `BFF-REQ-039`, `BFF-REQ-040`, `BFF-REQ-051`, `BFF-REQ-057`
