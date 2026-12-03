---
id: DB-REQ-058
split_from: DB-REQ-019
feature: F004
area: db
kind: MIGRATION
title: 코치 > AI 추천 > 투자 프로필 열 스키마 정의
priority: high
labels: [스키마 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

투자 프로필에 코치 설정 두 열을 더하는 마이그레이션을 정의한다.

기본 모드와 알림 수준을 비워 둘 수 있는 열로 추가한다. 기존 데이터는 바뀌지 않는다.

---

## Data Definition

### 마이그레이션

| 이름 | 되돌리기 |
|---|---|
| `20260923041818_add_coach_profile_mode_level` | 열 drop. 데이터 손실 없음 |

### `user_investment_profiles`

| 추가 컬럼 | 타입 | 필수 |
|---|---|---|
| `default_mode` | text | 선택 |
| `notification_level` | text | 선택 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-40·42 DB-REQ-059 · FR-30·31·43·44 DB-REQ-060. 스키마 `DB-REQ-017`, 구현 `SRV-REQ-026`
- **2026-11-19**: 컬럼 백필, 매핑 시드, `mode` 열(FR-1~5·10~17·20~24·41·45·46, M1~M5·M8)을 원장 표로 대체(`WEB-perf-req-close-slice.md`, `SRV-REQ-024`)
- **2026-09-21**: 게이지 적중률 표 추가, 종목 판단은 지표 적중 기록과 잇지 않기로 함
- **2026-09-09**: 처음 작성
