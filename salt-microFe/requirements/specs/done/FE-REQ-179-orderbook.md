---
id: FE-REQ-179
split_from: FE-REQ-041
feature: F011
area: fe
kind: UI
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md §화면/프론트엔드 영향 · §슬라이스 순서 3
title: "투자 > 국내 주식 상세 > 호가 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-10-08
revised: 2026-12-03
---

## Summary

국내 주식 호가 10단계의 UI를 정의한다.

매도 잔량, 호가, 매수 잔량 3열 사다리이고 위쪽이 매도 10단계에서 1단계, 아래쪽이 매수 1단계에서 10단계다.

---

## Layout Explanation

### 머리

| Property | Value |
|---|---|
| Height | 44px |
| 제목 | `호가` |
| 오른쪽 | `{시각} 기준`, 지연이면 `지연` |

### 표

| Property | Value |
|---|---|
| 열 | `매도 잔량` · `호가` · `매수 잔량` |
| 줄 높이 | 28px |
| 매도 잔량 | 오른쪽 정렬, 막대 `special.downLight` 가 오른쪽에서 자란다 |
| 매수 잔량 | 왼쪽 정렬, 막대 `special.upLight` 가 왼쪽에서 자란다 |
| 막대 길이 | 가장 큰 잔량 대비. 0 이 아니면 최소 1% |
| 가격 색 | 기준가보다 위 `special.upDark`, 아래 `special.downDark` |
| 현재가 줄 | 옅은 면 + 가격 굵게 |
| 바닥 줄 | 매도 총잔량 · `총잔량` · 매수 총잔량 |
| 줄 이름(스크린리더) | `매도 1호가 {가격}원, 잔량 {n}주` |

### 상태

| 상태 | 표시 |
|---|---|
| 로그인 안 함 · 불러오는 중 · 꺼짐 · 없는 종목 | 섹션 없음 |
| 받는 중 | `호가를 받고 있어요.` |
| 못 받음 | `호가를 잠시 볼 수 없습니다.` |
| 호가 없음 | `지금은 호가가 없습니다.` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-041 에서 나눔
