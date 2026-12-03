---
id: FE-REQ-371
split_from: FE-REQ-055
feature: F015
area: frontend
kind: UI
title: 설정 > 내 데이터 내려받기 UI 정의
priority: high
labels: [UI 정의, 셸]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

`내 데이터 내려받기` 묶음의 UI를 정의한다.

설명과 `내려받기` 버튼을 놓는다. 누르면 zip 파일을 받는다.

---

## Layout Explanation

### 내용

| 항목 | 값 |
|---|---|
| 설명 | `저축 · 가계부 · 투자 · 알림 · 계정 기록을 한 파일(zip)로 받아요. CSV 라 표 프로그램에서 열 수 있어요. 파일은 서버에 남기지 않아요` |
| 버튼 | `내려받기`, 진행 중 `모으는 중` |
| 성공 | `파일을 받았어요` |
| 실패 | `일부 기록을 읽지 못해 멈췄어요. 잠시 뒤 다시 받아 주세요` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
