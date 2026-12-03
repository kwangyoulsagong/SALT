---
id: FE-REQ-404
split_from: FE-REQ-058
feature: F014
area: frontend
kind: UI
title: "금융 팁 > 목록 > 내게 맞춘 팁 UI 정의"
priority: medium
labels: [UI 정의, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
---

## Summary

목록 옆의 내게 맞춘 팁 영역 UI를 정의한다.

저축 목표나 가계부에 맞는 글을 골라 옆 영역에 보여 준다.

---

## Layout Explanation

### 영역

| Property | Value |
|---|---|
| 제목 | `내게 맞춘 팁` |
| 설명 | `내 저축 목표에 맞춰 골랐어요` 또는 `내 가계부에 맞춰 골랐어요` |

---

### 상태

| 상태 | 표시 |
|---|---|
| 불러오는 중 | 접근성 이름 `내게 맞춘 팁을 불러오는 중` |
| 맞는 글 없음 | `지금은 내 저축 목표 · 가계부에 맞춘 글이 없어요` |
| 로그아웃 | `로그인하면 내 저축 목표 · 가계부에 맞는 글을 골라 보여 드려요` |
| 실패 | `맞춘 글을 불러오지 못했어요`, `다시 불러오기` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 목록 옆 영역 (FR 번호 없음)
