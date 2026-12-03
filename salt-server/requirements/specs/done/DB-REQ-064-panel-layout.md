---
id: DB-REQ-064
split_from: DB-REQ-023
feature: F006
area: db
kind: MIGRATION
title: "코치 > PC 패널 배치 > 마이그레이션 스키마 정의"
priority: high
labels: [스키마 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

PC 코치 화면에서 옮겨 둔 패널 배치를 저장하는 표의 마이그레이션을 정의한다.

사용자와 화면 종류마다 한 행이고, 배치 트리를 JSON 으로 담는다.

---

## Data Definition

### panel_layouts

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `id` | text, PK | |
| `user_id` | text | |
| `surface` | text | `pc` 만 허용 |
| `tree_json` | jsonb | 문자열로 32768바이트 이하. 앱 상한 16KB 의 두 배다 |
| `updated_at` | timestamp | |

| 항목 | 내용 |
|---|---|
| 유니크 | `(user_id, surface)` |
| 마이그레이션 | `20261119100000_panel_layout`. 표 추가만 |
| 되돌리기 | 표 삭제 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: M3 (DB-REQ-023 에서 나눔)
- **2026-11-19**: 적용 확인 후 완료
- **2026-09-09**: 신규
