---
id: FE-REQ-154
split_from: FE-REQ-037
feature: F006
area: fe
kind: UI
title: "투자 > 시장 요약 > 대표 종목 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

시장 요약의 대표 종목 UI를 정의한다.

서버가 정한 대표 종목의 이름, 가격, 등락, 흐름 차트, 고가와 저가, 거래대금을 보여 준다.

---

## Layout Explanation

### 링크 영역

| Property | Value |
|----------|-------|
| Width | 240 |
| Padding | 8px 12px |
| Border Radius | `radius.base` |
| hover | `neutral100` (링크일 때만) |
| focus | 2px 테두리 |

---

### 내용

| 요소 | Typography | 표시 |
|------|------------|------|
| 로고 | 18 | 종목 로고 |
| 이름 | 13/20 semibold | 종목 이름 |
| 가격 | base/20 semibold, 고정폭 숫자 | 현재가 |
| 등락 | 가격 줄 | `±금액(±비율%)`. 좁으면 금액이 말줄임되고 비율은 늘 보인다. 금액이 없으면 비율만 |
| 차트 | 높이 77, 위아래 4 | 흐름선, 면 채움, 구간 시작 값 점선 |
| 고가, 저가, 거래대금 | 라벨 12/16 `tertiary`, 값 12/16 semibold, 사이 10 | |

---

### 차트 색과 이름

| 항목 | 표시 |
|------|------|
| 오름 | `special.up` |
| 내림 | `special.down` |
| 변동 없음 | `tertiary` |
| 선 두께 | 1.6 |
| 이름 | `{name} {window} 흐름, {오름\|내림\|변동 없음}. 점선은 구간 시작 값` |
| 코인 window | `최근 2시간 30분` |
| 국내 window | `오늘 장중` 또는 `M/D 장중` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-037 에서 나눔
