---
id: FE-REQ-384
split_from: FE-REQ-056
feature: F012
area: frontend
kind: UI
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goal-calculator.md
title: "저축 > 목표 > 모이는 장면 · 도장 · 엽서 UI 정의"
priority: high
labels: [UI 정의, 저축]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

모이는 장면, 도장판, 엽서 보관함의 UI를 정의한다.

진척을 그림과 글로 함께 보여 준다.

---

## Layout Explanation

### 모이는 장면

| Property | Value |
|---|---|
| 그림 | 템플릿에 따라 서버가 정한다 |
| 크기 | 미리보기 작게, 상세 보통 |
| 글 | `{전체}칸 중 {현재}칸` |
| 값 변경 | 서버 값만큼 한 단계 움직인다 |
| 움직임 줄임 | 중간 장면 없이 바뀐다 |

### 도장판

| Property | Value |
|---|---|
| 개수 | `도장 {n}개` |
| 그림 | 30개까지 |
| 안내 | `첫 도장 — 목표를 만든 날` |

### 엽서

| Property | Value |
|---|---|
| 내용 | 이름, 템플릿 이름, `{시작} → {도달}`, `{n}일 · 적립 {n}번` |
| 사진 | 없음 |
| 없음 | `목표 금액에 닿은 목표가 생기면 여기에 엽서가 남아요` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-8 · 10 (FE-REQ-056 에서 나눔)
