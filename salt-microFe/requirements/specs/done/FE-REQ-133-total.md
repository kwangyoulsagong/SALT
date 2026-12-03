---
id: FE-REQ-133
split_from: FE-REQ-022
feature: F003
area: fe
kind: UI
title: "투자 > 적립 > 이번 주 총액 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

적립 화면 맨 위 이번 주 총액의 UI를 정의한다.

작은 라벨과 주 날짜 아래에 총액 하나를 가장 크게 보여 주고, 그 아래에 연속 적립 줄을 둔다.

---

## Layout Explanation

### 총액

| Property | Value |
|---|---|
| Direction | Vertical |
| Gap | 8px |

| 요소 | 문구 | Typography | Color |
|---|---|---|---|
| 라벨 | `이번 주 적립 계획 · {날짜} 주` | `Text` 기본 | tertiary |
| 총액 | `{금액}원` | 28px bold, 고정폭 숫자 | `neutral[900]` |
| 잠정 줄 | `잠정 — 이번 주 예측이 나오면 바뀔 수 있어요` | caption | tertiary |

- 금액은 1,000원 단위다. 예: `475,000원`
- 총액의 화면 읽기 이름은 `이번 주 적립 계획 {금액}원`이다.
- 잠정 줄은 아직 확정되지 않은 자산이 있을 때만 보인다.
- 총액 값이 없으면 이 영역을 그리지 않는다.
- 자산별 금액은 여기에 다시 쓰지 않는다.

### 연속 적립 줄

| Property | Value |
|---|---|
| Text | `{n}주 연속 적립 · 누적 {금액}원` |
| 미실행이 셀 수 있을 때 | 뒤에 ` · 최근 {m}주 중 {k}주 미실행` |
| Typography | 13px |
| Color | `text.secondary` |

- 점수, 등급, 이모지 평가는 붙이지 않는다.

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4, 52~54, 70
