---
id: FE-REQ-197
split_from: FE-REQ-048
feature: F006
area: frontend
kind: UI
title: 홈 > 오늘의 코치 브리핑 카드 UI 정의
priority: high
labels: [UI 정의, 홈]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

홈 코치 브리핑 카드의 UI를 정의한다.

번호가 붙은 문장 최대 3개와 `코치에게 묻기` 버튼을 보인다.

---

## Layout Explanation

### 문장

| Property | Value |
|---|---|
| 제목 | `오늘의 코치 브리핑` |
| 번호 | 원 20px, `brand.lighter` |
| 문장 | 13 / 20 600, 간격 8px |
| 버튼 | `코치에게 묻기` + 셰브론, 높이 32, `neutral.100`, 곡률 12, `/coach/chat` |

---

### 비어 있음

| 상태 | 표시 |
|---|---|
| 문장 없음 | 말풍선 그림 + `보유나 계획이 생기면 오늘 볼 것을 정리해 드려요` |
| 못 읽음 | 말풍선 그림 + `지금은 불러오지 못했어요` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
