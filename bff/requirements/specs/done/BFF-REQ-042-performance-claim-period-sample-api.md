---
id: BFF-REQ-042
feature: F009
area: bff
kind: API
title: "투자 > 성적 표시 > 기간 · 표본 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md FR-33 · salt-server/requirements/specs/done/SRV-REQ-039-performance-claim-four-factors.md
---

## Summary

성적 숫자 옆에 붙는 `claim`(기간, 표본, 비교 기준, 빗나간 수)을 정의한다.

예: `표본 41건, 2026-01-02부터 2026-11-30까지, 빗나감 12/41`. 값이 깨졌거나 없으면 지어내지 않고 이유를 준다.

---

## API Specs

### GET /api/app/coach/scoreboard 등 기존 응답의 `claim`

- 새 API는 없다. 성적이 있는 응답에 `claim` 필드가 더해진다.

**붙는 곳**

| 화면 | 위치 |
|---|---|
| 종목 코치 | 판단의 과거 성적, 게이지 줄(`baselinePositiveRate` 포함) |
| 종목 패널 | 과거 성적 |
| 코치 리포트 | 추천 |
| 판정 성적표 | 묶음 |
| 주요 사건, 쏠림 | 반응 기간 |
| 목표 비중 | 과거 성적 |

**Response — 200**

```json
{
  "claim": {
    "period": { "present": true, "from": "2026-01-02", "to": "2026-11-30" },
    "sample": 41,
    "baseline": { "present": true, "code": "all_gauge_days" },
    "misses": { "present": false, "reason": "no_direction" }
  }
}
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `claim` | object \| null | 서버가 주지 않으면 `null` |
| `sample` | number | 0 이상 정수 |
| `period` | object | `present: true`면 `from` · `to`(`YYYY-MM-DD`) |
| `baseline.code` | string | `same_action_always` \| `naive_range` \| `ordinary_days` \| `all_gauge_days` \| `hold_btc` |
| `misses` | object | `count`는 `outOf` 이하 |
| `reason` | string | `present: false`일 때 `no_sample` \| `no_direction` \| `not_recorded` |

---

## API Integration

### 1. 요청 조건

- 별도 요청이 없다. 각 API의 응답을 옮길 때 함께 확인한다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 날짜 형식이 틀림, 모르는 기준이나 이유, `count > outOf`, 음수나 소수 | 그 항목을 `not_recorded` |
| `sample`이 음수나 소수 | `claim: null` |
| `claim`이 없는 옛 서버 | `claim: null` |
| 목표 비중에서 BFF가 운영 기록을 과거 검산으로 낮춤 | `claim: null` |

### 3. 조회 동작

- 값을 계산하거나 빈 값을 채우지 않는다.

### 4. Empty / Error

- 성적표 요약의 합계 `claim`은 서버가 주지 않아 만들지 않는다.

### 5. 배치

| 위치 | 내용 |
|---|---|
| 성적 숫자 옆 | 기간, 표본, 기준, 빗나간 수 |

### 6. 검증

- 서버 값을 통째로 넘기던 종목 코치도 같은 확인을 거친다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 이 파일
- **2026-11-12**: 변동 범위 API 삭제로 붙는 곳에서 빠짐
- **2026-10-07**: 초판, FR-1~4(`ef380b8`). 관련: `SRV-REQ-039` · `FE-REQ-045` · FEATURE-009 FR-33
