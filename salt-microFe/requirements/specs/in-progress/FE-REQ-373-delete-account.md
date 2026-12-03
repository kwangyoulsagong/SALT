---
id: FE-REQ-373
split_from: FE-REQ-055
feature: F015
area: frontend
kind: UI
title: 설정 > 계정 지우기 > 실행 기능 정의
priority: high
labels: [기능 정의, 셸]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

계정 지우기의 동작을 정의한다.

지워지는 범위를 받은 뒤 비밀번호를 넣어야 지울 수 있다.

---

## Feature Description

### 실행

| 항목 | 동작 |
|---|---|
| 범위 | 서버가 주는 서비스 목록을 보인다 |
| 범위를 못 받음 | 버튼을 막고 `지워지는 범위를 불러오지 못해 지금은 지울 수 없어요. 잠시 뒤 다시 열어 주세요` |
| 성공 | 세션을 지우고 조회 기록을 비운다 |

---

### 오류

| 경우 | 문구 |
|---|---|
| 비밀번호 틀림 | `비밀번호가 맞지 않아요` |
| 비밀번호 없음 | `비밀번호를 입력해 주세요` |
| 일부만 지움 | `일부만 지워졌어요. 다시 누르면 남은 기록을 마저 지워요` |
| 여러 번 틀림 | `여러 번 틀렸어요. 10분 뒤 다시 해 주세요` |
| 그 밖 | `지우지 못했어요. 잠시 뒤 다시 해 주세요` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
