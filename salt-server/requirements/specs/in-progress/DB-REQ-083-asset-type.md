---
id: DB-REQ-083
split_from: DB-REQ-001
feature: F000
area: db
kind: SCHEMA
title: "정리·편집 > 자산군 enum 스키마 정의"
priority: high
labels: [스키마 정의, 정리·편집]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (FR-1, FR-34, FR-41, FR-44), FEATURE-005 (InviteCode), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

투자 표들이 쓰는 자산군 enum `AssetType` 을 정의한다.

값은 `crypto`, `stock`, `kr_stock` 세 개이고, `stock` 은 미국 주식을 뜻한다.

---

## Data Definition

| 값 | 뜻 |
|---|---|
| `crypto` | 코인 |
| `kr_stock` | 국내 주식 (DB-REQ-033) |
| `stock` | 미국 주식. 아직 열지 않았다 |

- `market_assets.asset_type` 의 기본값은 `crypto` 다. 업비트 동기화가 이 기본값에 기댄다.
- 값 추가는 하위호환이다. 값 제거는 따로 배포한다 (DB-REQ-003).
- `stock` 을 `us_stock` 으로 바꾸는 일은 미국 주식을 시작할 때 한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-10~12 (DB-REQ-001 에서 나눔)
- **2026-10-07**: `kr_stock` 추가(`DB-REQ-033`)
- **2026-09-21**: 스토리보드 갭 감사 반영, `ADR-002` 로 자산군 근거 변경
- **2026-09-09**: 신규
