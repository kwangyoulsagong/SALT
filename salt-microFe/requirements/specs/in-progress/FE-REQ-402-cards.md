---
id: FE-REQ-402
split_from: FE-REQ-058
feature: F014
area: frontend
kind: UI
title: "금융 팁 > 맞힌 카드 UI 정의"
priority: medium
labels: [UI 정의, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
---

## Summary

맞힌 카드 모음(`/tips/cards`)의 UI를 정의한다.

모은 수 아래에 맞힌 문제 카드를 나열한다.

---

## Layout Explanation

### 머리

| Property | Value |
|---|---|
| 제목 | `맞힌 카드` |
| 설명 | `글을 읽기 전에 맞힌 문제가 여기 모여요. 한 번 모은 카드는 다시 틀려도 남아요` |
| 수 | `{전체}문제 중 {모은}장` |

---

### 카드

| 순서 | 요소 |
|---|---|
| 1 | 글 제목 |
| 2 | 문제 |
| 3 | `정답`과 답 |
| 4 | 풀이 |
| 5 | `모은 날` (한국 날짜) |
| 6 | `글 보기`와 셰브론 |

---

### 상태

| 상태 | 표시 |
|---|---|
| 불러오는 중 | 높이 180px 뼈대 2개 |
| 모은 카드 없음 | `아직 모은 카드가 없어요 — 글 위의 '읽기 전에 맞혀 보기'를 맞히면 카드가 생겨요` |
| 로그아웃 · 만료된 로그인 | `로그인하면 맞힌 카드를 볼 수 있어요` |
| 실패 | `카드를 불러오지 못했어요`, `다시 불러오기` |
| 문제 0개 | `준비 중이에요` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5 의 카드 모음
