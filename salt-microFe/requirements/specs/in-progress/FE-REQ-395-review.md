---
id: FE-REQ-395
split_from: FE-REQ-057
feature: F013
area: frontend
kind: UI
title: "가계부 > 월 마감 돌아보기 UI 정의"
priority: high
labels: [UI 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
---

## Summary

`이 달 더 보기`의 월 마감 돌아보기를 정의한다.

질문 3개에 답하고 그 달을 닫는다. 비워 둬도 닫힌다.

---

## Layout Explanation

### 영역

| 요소 | 표시 |
|---|---|
| 제목 | `이 달 돌아보기` |
| 보이는 때 | 서버가 닫을 수 있다고 하거나 이미 닫은 달 |
| 설명 | `세 가지를 적어 두면 다음 달에 다시 볼 수 있어요. 비워 둬도 닫혀요` |
| 질문 | `이 달 가장 만족한 지출은?` · `다음 달 다르게 해 볼 것은?` · `다음 달 미리 아는 지출은?` |
| 길이 | 300자 |
| 버튼 | `이 달 닫기` · 닫은 달은 `고친 답 저장` |
| 닫은 달 | `닫은 달이에요 · 예산은 닫을 때 값으로 봐요` |
| 실패 | `저장 못 했어요. 적은 답은 그대로 있어요` |


## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-057 의 FR-7(월 마감 리뷰)
- **2026-11-04**: F4b 구현(루트 `MONEY-S1b-household-month-slice.md`)
