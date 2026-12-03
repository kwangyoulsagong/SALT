---
id: FE-REQ-375
split_from: FE-REQ-055
feature: F015
area: frontend
kind: UI
title: 셸 > 사용 계측 기능 정의
priority: high
labels: [기능 정의, 셸]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

도메인 사용 기록 동작을 정의한다.

도메인 화면을 연 것과 홈 카드를 누른 것을 센다.

---

## Feature Description

### 기록

| 항목 | 동작 |
|---|---|
| `visit` | 도메인 zone 문서를 열 때. 셸과 공개 화면은 세지 않는다 |
| `card_click` | 홈 카드를 누를 때 |
| 조건 | 로그인일 때만 |
| 담는 것 | 도메인과 종류만. 금액과 화면 내용은 담지 않는다 |
| 실패 | 무시한다. 화면에 영향 없음 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
