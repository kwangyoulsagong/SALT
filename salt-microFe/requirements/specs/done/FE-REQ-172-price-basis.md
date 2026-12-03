---
id: FE-REQ-172
split_from: FE-REQ-040
feature: F010
area: fe
kind: UI
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §9 · §10 슬라이스 3
title: "투자 > 가격선 근거 한 줄 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-29
revised: 2026-12-03
---

## Summary

수익 플랜과 익절 플랜의 가격선 근거 한 줄의 UI를 정의한다.

가격선 아래에 그 가격을 어떻게 정했는지 보조 글 한 줄을 보인다.

---

## Layout Explanation

### 위치

| 대상 | 위치 |
|---|---|
| 종목 상세 `내 거래` 의 익절 플랜 | 가격선 목록 아래 |
| 코치 리포트 익절 플랜 | 종목별 플랜 아래 |

### 문구

| 근거 | 표시 |
|---|---|
| 변동성 | `이 종목이 20일 동안 보통 움직이는 폭(σ)에 맞춘 가격이에요 · 손실 제한 −1σ · 1차 익절 +2σ · 추세 유지 +3σ` |
| 고정 비율 | `변동성 데이터가 없어 고정 비율로 정한 가격이에요` |
| 근거 없음 | 줄 없음 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-040 에서 나눔
