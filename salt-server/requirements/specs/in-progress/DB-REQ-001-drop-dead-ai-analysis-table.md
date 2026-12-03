---
id: DB-REQ-001
feature: F000
area: db
kind: SCHEMA
title: "정리·편집 > 죽은 AI 분석 표 제거 스키마 정의"
priority: high
labels: [스키마 정의, 정리·편집]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (FR-1, FR-34, FR-41, FR-44), FEATURE-005 (InviteCode), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

코드에서 쓰지 않는 AI 분석 표와 enum 을 스키마에서 뺀 것을 정의한다.

모델 두 개와 enum 두 개를 지웠고, 거래 기록과 가격 이력은 그대로다.

---

## Data Definition

| 지운 것 | 종류 |
|---|---|
| `AIAnalysisSession` (`ai_analysis_sessions`) | 모델 |
| `AIAnalysis` (`ai_analyses`) | 모델 |
| `AnalysisStatus` | enum |
| `PredictionType` | enum |

| 항목 | 내용 |
|---|---|
| 마이그레이션 | `20261030160000_drop_legacy_ai_analysis` (DB-REQ-003) |
| 확인 | 지우기 전 행 0개, 의존 뷰 0개, 거래 원장 세 표의 행 수가 같다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3 이 파일 · FR-10~12 DB-REQ-083 · FR-20~23 DB-REQ-084 · FR-50~53 DB-REQ-085 · FR-30~36 DB-REQ-086 · FR-40~43(목표 수량)은 `Goal` 표를 지워 본문에서 뺌
- **2026-11-03**: `goals`, `saving_transactions` 삭제(`20261103120000_drop_legacy_goals`). 저축은 저축 서비스로
- **2026-10-30**: FR-1~3 완료
- **2026-09-21**: 스토리보드 갭 감사 반영, `ADR-002` 로 자산군 근거 변경
- **2026-09-09**: 신규
