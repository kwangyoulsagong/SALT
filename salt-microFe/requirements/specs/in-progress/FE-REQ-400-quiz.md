---
id: FE-REQ-400
split_from: FE-REQ-058
feature: F014
area: frontend
kind: UI
title: "금융 팁 > 글 > 읽기 전에 맞혀 보기 UI 정의"
priority: medium
labels: [UI 정의, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips-publish-expiry.md
---

## Summary

글 위의 문제 영역 UI를 정의한다.

출처 정보 아래, 본문 위에 문제와 보기 버튼이 있고 고르면 결과와 풀이가 보인다.

---

## Layout Explanation

### 문제

| Property | Value |
|---|---|
| 제목 | `읽기 전에 맞혀 보기` |
| 접근성 이름 | `보기` |
| 보기 버튼 Height | 44px |

---

### 결과

| 상태 | 표시 |
|---|---|
| 맞음 | `맞았어요` |
| 틀림 | `정답은 다른 보기예요`, `정답: {보기}` |
| 보기 표시 | `고른 보기`, `정답`을 글자로 붙인다 |
| 아래 | 풀이, `다시 풀기` |

| 상태 | 표시 |
|---|---|
| 처음 맞힘 (로그인) | `맞힌 카드에 담았어요`, `맞힌 카드 보기` |
| 이미 모음 | `이미 모은 카드예요` |
| 로그아웃 | `로그인하면 맞힌 문제를 카드로 모을 수 있어요` |
| 채점 실패 | `채점하지 못했어요. 보기를 다시 누를 수 있어요` |

- 시간 제한, 점수, 연속 기록이 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5 의 문제 화면
