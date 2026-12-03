---
id: FE-REQ-194
split_from: FE-REQ-048
feature: F006
area: frontend
kind: UI
title: 홈 > 본문 격자 UI 정의
priority: high
labels: [UI 정의, 홈]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

홈 본문 격자의 UI를 정의한다.

숫자 띠 아래에 넓은 카드 하나와 좁은 카드 하나씩 세 줄을 놓는다.

---

## Layout Explanation

### 격자

| Property | Value |
|---|---|
| 줄 구성 | 지출 흐름 · 저축 목표 / 시장 · 코치 브리핑 / 최근 기록 · 다가오는 일 |
| 열 수 | 본문 폭 900px 이상 3 · 600px 이상 2 · 그 아래 1 |
| 넓은 카드 | 두 열 |
| Gap | 16px |
| 높이 | 같은 줄 카드는 아래 끝을 맞춘다 |

---

### 카드

| Property | Value |
|---|---|
| Padding | 20px 24px |
| Radius | 20px |
| Background | 흰색, 테두리 없음 |
| 머리 | 아이콘 판 32px + 제목 14 / 20 600 + `더 보기` 셰브론(12 / 16) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
