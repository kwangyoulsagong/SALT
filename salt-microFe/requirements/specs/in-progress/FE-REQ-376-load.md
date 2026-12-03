---
id: FE-REQ-376
split_from: FE-REQ-056
feature: F012
area: frontend
kind: FUNC
source: pm/requirements/specs/in-progress/FEATURE-012-savings-goal-calculator.md
title: "저축 > 목표 화면 불러오기 기능 정의"
priority: high
labels: [기능 정의, 저축]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

저축 목록과 상세의 첫 조회 동작을 정의한다.

첫 숫자를 서버가 받아 HTML 에 넣는다.

---

## Feature Description

### 서버 조회

| 항목 | 동작 |
|---|---|
| 대상 | 목록, 요약, 상세 |
| 인증 | 쿠키로 BFF 를 부른다 |
| 상한 | 1.5초 |
| 실패 | 서버는 비워 두고 브라우저가 다시 조회한다 |

### 목록 선택

| 항목 | 동작 |
|---|---|
| 목표 클릭 | 주소의 `?goal=` 을 바꾼다. 기록을 쌓지 않는다 |
| 오른쪽 | 그 목표의 미리보기 |

### 주소

| 경로 | 화면 |
|---|---|
| `/goals` | 목록 |
| `/goals/{id}` | 상세 |
| `/goals/new` | 만들기 |
| `/goals/addgoals` | `/goals/new` 로 보낸다 |

### 계산

| 항목 | 동작 |
|---|---|
| 금액과 날짜 | 서버 값. 화면은 글자 모양만 바꾼다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · 13 (FE-REQ-056 에서 나눔)
