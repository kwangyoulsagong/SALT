---
id: FE-REQ-045
feature: F009
area: fe
kind: UI
title: "코치 > 성적 기준 한 줄 UI 정의"
priority: high
labels: [UI 정의, 코치]
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md FR-33 · bff/requirements/specs/done/BFF-REQ-042-performance-claim-period-sample-api.md
---

## Summary

코치 화면의 성적 아래에 붙는 성적 기준 한 줄의 UI를 정의한다.

채점 기간, 표본, 비교 기준, 빗나간 수 네 항목을 `·`로 이어 보여 준다.

---

## Layout Explanation

### 성적 기준 한 줄

#### Layout

| Property | Value |
|---|---|
| Direction | Horizontal, 넘치면 줄바꿈 |
| Column Gap | 8px |
| Row Gap | 2px |
| Typography | 14px, 줄 높이 1.5 (휴대폰 13 / 20) |
| Color | `text.secondary` |
| 접근성 이름 | `성적 기준` |
| 구분 | 항목 뒤에 `·`. 줄이 바뀌어도 새 줄 앞에 점이 오지 않는다 |

#### 항목 (늘 네 개, 같은 순서)

| 순서 | 항목 | 문구 |
|---|---|---|
| 1 | 기간 | `{from} ~ {to} 채점` |
| 2 | 표본 | `표본 {n}회` 또는 `표본 {n}주` |
| 3 | 기준 | `기준: …` |
| 4 | 빗나간 수 | `빗나간 {n}회`. 판정 수가 표본보다 적으면 `판정 {m}회 중 빗나간 {n}회` |

| 기준 종류 | 문구 |
|---|---|
| 행동 | `기준: 늘 같은 행동` |
| 예측 범위 | `기준: 단순 예측 범위` |
| 평소 날 | `기준: 평소 날` |
| 구간 | `기준: 구간과 무관한 모든 날` |
| 보유 | `기준: BTC 그냥 보유` |

- 값이 없는 항목은 비우지 않고 없는 이유를 그 자리에 쓴다.
- 성적 정보 자체가 없으면 한 줄을 그리지 않는다.

### 붙는 자리

| 자리 |
|---|
| 판단 근거의 성적표 묶음 |
| 쏠림 반응 상세 |
| 추천 카드 |
| 성적표 목록 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3 이 파일 · FR-4~6 FE-REQ-361
- **2026-11-02**: 투자 화면 코드 위치 이동, 화면 변화 없음 (FE-REQ-053)
- **2026-10-07**: 처음 정의 (F009 FR-33, BFF-REQ-042)
