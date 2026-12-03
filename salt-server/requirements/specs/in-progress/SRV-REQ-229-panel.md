---
id: SRV-REQ-229
split_from: SRV-REQ-053
feature: F017
area: server
kind: FUNC
title: "코치 > 한 장 패널 API 정의"
priority: high
labels: [API 정의, 코치]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

종목 상세의 한 장 패널을 한 번에 주는 API를 정의한다.

시나리오, 판단, 원인, 회사 사정, 성적, 해설 저장본을 한 응답에 담고, 한 항목이 실패해도 나머지는 보인다.

---

## API Specs

### GET /api/coach/panel

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 종목 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `status` | `ok`, `fallback`, `degraded` |
| `cells` | 항목 11개 |
| `tier` | `now`, `usual`, `longer`, `defect` |
| `asOf` | 값이 멈춘 시각 |
| 내 기준 | `myLine`, `gapToLine`, 평단, 평가 손익 |

---

## API Integration

### 1. 요청 조건

- 로그인하면 누구나. 저장값만 읽는다. p95 300ms.

### 2. 응답 → 화면 매핑

| 기간 탭 | 모드 |
|---|---|
| `1h`, `4h` | 단타 |
| `1d`, `5d` | 장기 |

### 3. 조회 동작

- 항목마다 따로 있는 API 와 같은 계산을 쓴다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 한 항목 실패 | 그 항목만 `defect`. 응답은 200 |
| 보유를 못 읽음 | `degraded`. 보유 없음으로 바꾸지 않는다 |
| 매입가 숨김 | 평단과 평가 손익은 null |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 내 선 | 최근 매수 계획의 손절가, 없으면 목표가 |
| 순서 | 내 선까지 거리, 평단 대비 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-13, FR-15 이 파일
