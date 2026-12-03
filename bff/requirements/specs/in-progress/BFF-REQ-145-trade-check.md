---
id: BFF-REQ-145
split_from: BFF-REQ-052
feature: F017
area: bff
kind: API
title: "투자 > AI 코치 > 사기 전 · 팔기 전 점검 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, AI 코치]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

사기 전과 팔기 전 점검 API를 정의한다.

지금과 같은 조건이었던 과거의 결과를 서버 문장 그대로 보여준다.

---

## API Specs

### GET /api/app/ai-coach/check

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | 예 | 영문 대문자와 숫자 1~20자 |
| `side` | string | 아니오 | `buy` · `sell`. 기본 `buy` |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `data.status` | `ok` · `below_min` · `no_condition` |
| `data.summary` | 서버 문장 |
| `data.dots` | `upRate`를 100번 중 몇 번으로 바꾼 값 또는 `null` |
| `data.upRate`, `upRange`, `sample`, `sampleDays` | 비율, 범위, 표본 |
| `data.condition`, `conditionReason` | 조건과 없는 이유(`none_matched` · `stale_reference` · `not_covered`) |
| `data.horizons[]` | 기간별 분포와 보유를 이어 갈 때의 분포 |
| `data.holding`, `reference`, `disclaimer` | 보유 손익률, 기준 시각, 안내 |

#### Error

| 코드 | 경우 |
|---|---|
| 400 `INVALID_SYMBOL` | 형식이 틀림 |
| 401 | 토큰이 없다 |
| 502 `trade_check_unavailable` | 모양이 틀림, `below_min`인데 `upRate`가 있음(`message` 값) |

---

## API Integration

### 1. 요청 조건

- 서버 `GET /api/coach/check`를 200ms까지 기다리고 한 번 다시 시도한다.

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
