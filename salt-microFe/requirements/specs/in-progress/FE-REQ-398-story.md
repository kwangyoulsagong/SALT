---
id: FE-REQ-398
split_from: FE-REQ-057
feature: F013
area: frontend
kind: UI
title: "가계부 > 이야기 카드 UI 정의"
priority: high
labels: [UI 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-expense-input-feature.md
---

## Summary

이야기 카드 화면(`/household/story/[period]`)을 정의한다.

한 달이나 한 해의 기록을 카드 한 장으로 보여 주고 이미지로 공유한다. 금액은 가린 채 시작한다.

---

## Layout Explanation

### 화면

| 요소 | 표시 |
|---|---|
| 주소 | 달 또는 해. 형식이 틀리거나 미래면 404 |
| 카드 | 제목과 문장. 공유 이미지에도 같은 문장 |
| `금액 보이기` | 기본 꺼짐. 가린 금액은 `가린 금액` 으로 읽힌다 |
| `이미지로 공유` | 공유 시트, 안 되면 저장. 시트를 닫으면 문구 없음 |
| 아래 | `이 달 가계부` · `{n}년 이야기 보기` |

### 상태

| 상태 | 표시 |
|---|---|
| 공개 전 | 서버가 준 공개일 안내 + 회색 `예시` 카드 |
| 적은 것 없음 | 카드만 |
| 저장 · 공유 | `이미지를 저장했어요` · `공유했어요` |
| 실패 | `이미지를 만들지 못했어요. 다시 눌러 주세요` |


## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-057 의 FR-9(이야기 카드)
- **2026-11-20**: 공개 전 안내와 예시 카드
- **2026-11-05**: F4g 구현(루트 `MONEY-S1g-household-story-slice.md`) · 공유 거절이면 저장으로
