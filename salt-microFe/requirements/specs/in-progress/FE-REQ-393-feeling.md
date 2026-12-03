---
id: FE-REQ-393
split_from: FE-REQ-057
feature: F013
area: frontend
kind: UI
title: "가계부 > 기분 · 만족 UI 정의"
priority: high
labels: [UI 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
---

## Summary

지출에 단 기분을 다음 날 되묻는 카드와 기분별 만족 영역을 정의한다.

만족은 1~5 숫자로만 보이고 평가하는 글은 없다.

---

## Layout Explanation

### 기분 칩

| 코드 | 글 |
|---|---|
| `stress` | `스트레스` |
| `reward` | `보상` |
| `boredom` | `지루함` |

### 되묻기 카드

| 요소 | 표시 |
|---|---|
| 제목 | `어제 단 기분, 지금은 어때요?` |
| 줄 | `{기분} · {쓴 곳} {금액} · 산 직후 {n}점` |
| 입력 | 1~5점, `넘기기` |
| 결과 | `적어 뒀어요` · `이미 답한 항목이에요` · `저장 못 했어요` |

### 기분별 만족

| 요소 | 표시 |
|---|---|
| 위치 | `이 달 더 보기` |
| 그림 | 산 직후와 다음 날의 점수별 건수 막대. 색 하나, 평균 없음 |
| 설명 | `기분을 단 지출의 산 직후 · 다음 날 만족을 점수별 건수로 보여 줘요. 평가하지 않아요` |


## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-057 의 FR-8(감정 · 만족도 거울)
  - 지난 지출에 기분을 붙이거나 바꾸는 화면은 `FE-REQ-060`(API 만 있다)
- **2026-11-04**: F4c 구현 · 화면 읽기에 안 읽히던 결함 수정
