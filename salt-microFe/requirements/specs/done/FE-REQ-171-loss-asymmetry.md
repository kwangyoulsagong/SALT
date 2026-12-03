---
id: FE-REQ-171
split_from: FE-REQ-040
feature: F010
area: fe
kind: UI
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §9 · §10 슬라이스 3
title: "투자 > 코치 리포트 > 매매 거울 > 손실 비대칭 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-29
revised: 2026-12-03
---

## Summary

매매 거울의 `가장 큰 손실 ÷ 가장 큰 이익` 줄의 UI를 정의한다.

최근 청산 중 가장 큰 손실이 가장 큰 이익의 몇 배인지와 두 금액, 뜻풀이를 보인다.

---

## Layout Explanation

### 줄

| 요소 | 문구 |
|---|---|
| 이름 | `가장 큰 손실 ÷ 가장 큰 이익` |
| 값 | `{배수}배` |
| 금액 | `최근 청산 {n}건 중 가장 큰 손실 {금액}원 · 가장 큰 이익 {금액}원` |
| 뜻풀이 | `1 보다 크면 가장 큰 손실이 가장 큰 이익보다 컸다는 뜻이에요` |

| 상태 | 표시 |
|---|---|
| 이익이나 손실 한쪽만 있음 | `최근 청산 {n}건에 이익 · 손실이 둘 다 있어야 계산해요` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-040 에서 나눔
