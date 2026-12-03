---
id: FE-REQ-286
split_from: FE-REQ-010
feature: F000
area: fe
kind: UI
title: "계정 > 초대 코드 화면 UI 정의"
priority: high
labels: [UI 정의, 계정]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (C절 FR-20~29, D-2절 FR-40~46), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

초대 코드로 가입하는 화면의 UI를 정의한다.

초대 코드, 이메일, 닉네임, 비밀번호를 입력하고 `시작하기`를 누른다.

---

## Layout Explanation

### 머리

| Property | Value |
|---|---|
| 제목 | `초대 코드` |
| 설명 | `받으신 초대 코드를 입력해 주세요.` |

---

### 입력

| 이름 | Placeholder |
|---|---|
| `초대 코드` | `예: ABCD2345` |
| `이메일` | `you@example.com` |
| `닉네임` | `2자 이상` |
| `비밀번호` | `8자 이상` |

| 버튼 | 처리 중 |
|---|---|
| `시작하기` | `확인 중…` |

---

### 코드 확인 상태

| 상태 | 문구 |
|---|---|
| 확인 중 | `코드를 확인하고 있어요…` |
| 사용 가능 | `사용할 수 있는 코드입니다.` |
| 없는 코드 | `코드를 찾을 수 없습니다.` |
| 사용됨 | `이미 사용된 코드입니다.` |
| 만료 | `만료된 코드입니다.` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-20 · FR-24
