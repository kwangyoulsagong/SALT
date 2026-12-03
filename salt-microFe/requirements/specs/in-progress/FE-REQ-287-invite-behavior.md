---
id: FE-REQ-287
split_from: FE-REQ-010
feature: F000
area: fe
kind: FUNC
title: "계정 > 초대 코드 화면 기능 정의"
priority: high
labels: [기능 정의, 계정]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (C절 FR-20~29, D-2절 FR-40~46), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

초대 코드를 확인하고 가입하는 동작을 정의한다.

코드를 6자 이상 입력하면 유효성을 확인하고, 실패 이유마다 다른 문구를 보인다.

---

## Feature Description

### 입력

| 항목 | 동작 |
|---|---|
| 붙여넣기 | 허용한다 |
| 정리 | 공백을 없애고 대문자로 바꾼다 |
| 유효성 확인 | 6자 이상일 때 |
| 가입 인원 한도 | 입력 중에는 알리지 않는다 |

---

### 가입 실패

| 이유 | 문구 |
|---|---|
| 없는 코드 | `코드를 찾을 수 없습니다. 다시 확인해 주세요.` |
| 사용됨 | `이미 사용된 코드입니다. 새 코드를 요청해 주세요.` |
| 만료 | `만료된 코드입니다. 새 코드를 요청해 주세요.` |
| 인원 가득 | `지금은 가입 인원이 가득 찼습니다.` |
| 가입된 이메일 | `이미 가입된 이메일입니다. 로그인해 주세요.` |
| 그 밖 | `잠시 후 다시 시도해 주세요.` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-23 · FR-24 · FR-26
