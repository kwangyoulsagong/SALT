---
id: FE-REQ-366
split_from: FE-REQ-055
feature: F015
area: frontend
kind: UI
title: 온보딩 > 단계 이동 기능 정의
priority: high
labels: [기능 정의, 셸]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

온보딩의 단계 이동 동작을 정의한다.

초대 코드, 쓸 것 고르기, 첫 기록, 끝 순서이고 서버가 알려 준 다음 단계를 보인다.

---

## Feature Description

### 이동

| 항목 | 동작 |
|---|---|
| 로그인 전, 로그인 만료 | 초대 코드 단계 |
| 로그인 뒤 | 서버의 다음 단계, 없으면 끝 |
| 첫 기록 | 고른 도메인의 첫 입력 하나. 온보딩을 마치고 그 화면으로 간다 |
| `나중에 할게요` | 온보딩을 마치고 홈 |
| 투자를 고르지 않음 | 투자 질문이 없다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
