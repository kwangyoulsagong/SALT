---
id: FE-REQ-372
split_from: FE-REQ-055
feature: F015
area: frontend
kind: UI
title: 설정 > 계정 지우기 UI 정의
priority: high
labels: [UI 정의, 셸]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

`계정 지우기` 묶음의 UI를 정의한다.

설명, 지워지는 것 목록, 비밀번호 입력, 버튼을 놓는다.

---

## Layout Explanation

### 내용

| 항목 | 값 |
|---|---|
| 설명 | `계정과 모든 기록을 지워요. 되돌릴 수 없어요. 먼저 내려받아 두면 기록을 갖고 있을 수 있어요` |
| 목록 제목 | `지워지는 것` |
| 비밀번호 자리 표시 | `비밀번호를 다시 입력해 주세요` |
| 진행 중 | `지우는 중` |
| 성공 | `기록 {n}개와 계정을 지웠어요` + `처음 화면으로` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
