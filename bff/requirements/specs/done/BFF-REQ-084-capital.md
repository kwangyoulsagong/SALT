---
id: BFF-REQ-084
split_from: BFF-REQ-041
feature: F010
area: bff
kind: API
title: "투자 > 판정 > 투자금 저장 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 투자]
created: 2026-09-29
revised: 2026-12-03
source: requirements/reports/research/2026-09-27-ai-judgment-upgrade.md §4-3 6 · §9-4 · §10 슬라이스 5
---

## Summary

목표 비중에 쓰는 투자금 저장 API를 정의한다.

리스크 예산 저장 요청에 투자금(`investableCapital`)을 함께 보낸다.

---

## API Specs

### PUT /api/app/coach/risk-budget

- 리스크 예산과 투자금을 저장한다. 빠진 항목은 그대로 두고 `null`은 지운다.

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `investableCapital` | number \| null | 아니오 | 현금을 포함한 투자금(원). 0 초과 1조 이하 |

#### Response — 200

| 필드 | 설명 |
|---|---|
| `settings.investableCapitalKrw` | 저장한 투자금. 0 이하거나 없으면 `null` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 범위를 벗어난 값 |

---

## API Integration

### 1. 요청 조건

- 정해진 항목(`monthlyLossBudget` · `perTradeMaxLoss` · `targetVolatility` · `maxSingleAssetWeight` · `investableCapital`)만 서버에 보낸다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3 이 파일
- **2026-09-29**: 신설
