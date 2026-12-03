---
id: FE-REQ-370
split_from: FE-REQ-055
feature: F015
area: frontend
kind: UI
title: 설정 > 알림 UI 정의
priority: high
labels: [UI 정의, 셸]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

설정의 `알림` 묶음 UI를 정의한다.

도메인마다 설명과 스위치를 놓는다. 처음엔 모두 꺼져 있고 로그아웃이면 묶음이 없다.

---

## Layout Explanation

### 행

| 대상 | 설명 |
|---|---|
| 투자 | `코치 판단이 바뀌면 알려요` |
| 저축 | `저축 목표에 닿으면 알려요` |
| 가계부 | `고정비가 지난번보다 오르면 알려요` |

- 묶음 설명 `받고 싶은 알림만 켜요. 처음엔 모두 꺼져 있어요`
- 불러오기 실패 `알림 설정을 불러오지 못해 지금은 바꿀 수 없어요`

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
