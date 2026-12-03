---
id: FE-REQ-161
split_from: FE-REQ-039
feature: F009
area: fe
kind: UI
title: "투자 > 종목 상세 > 내 계획 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-budget-feature.md
---

## Summary

종목 상세의 `내 계획` UI를 정의한다.

`내 거래 · 내 선` 패널에서 거래 기록 위에, 가장 최근 계획의 방향, 경과일, 손절가, 현재가, 이유를 보여 준다.

---

## Layout Explanation

### 내 계획

#### 머리

| Property | Value |
|---|---|
| Text | `내 계획` |
| Typography | 18 / 24 Bold, `text.primary` |

#### 요약 줄

| 대상 | 표시 |
|---|---|
| 방향 | 태그 `매수` / `매도` |
| 경과일 | `D+{n}` |
| 작성일 | `{날짜} 작성` |
| 거래 연결 | `거래와 연결됨` |
| 지킴 판정 | 태그 `계획대로`, `손절가 아래에서 매도 기록 없음`, `손절가보다 낮게 매도`, `계획 수량 초과` |

| Property | Value |
|---|---|
| Typography | 12 / 18, `text.tertiary` |
| 태그 | 높이 22px, 좌우 8px, Radius 6px, 배경 `rgba(7, 25, 76, 0.04)`, 12 SemiBold |

- 판정은 색 없이 글자로만 보인다.

#### 값

| 라벨 | 값 |
|---|---|
| `손절가` | `{금액}원`. 없으면 `손절가 없음` |
| `현재가` | `{금액}원`. 시세가 없으면 줄이 없다 |
| `이유` | 적은 글. 없으면 줄이 없다 |

| Property | Value |
|---|---|
| 라벨 열 | 70px, 13 / 20 Medium, `text.tertiary` |
| 값 | 13 / 20 SemiBold, `text.primary` |
| 행 Gap | 8px |

- 이전 계획이 있으면 `이전 계획 {n}건`.
- 손절가까지의 거리와 도달 확률은 보이지 않는다.

#### 비어 있음, 실패

| 대상 | 표시 |
|---|---|
| 계획 없음 | `아직 적은 계획이 없어요. 거래를 기록할 때 손절가와 이유를 함께 적을 수 있어요` |
| 실패 | `지금은 계획을 불러올 수 없어요` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-039 에서 나눔. 대응은 그 파일의 Changelog
