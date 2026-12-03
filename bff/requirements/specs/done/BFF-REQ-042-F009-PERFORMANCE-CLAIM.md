---
id: BFF-REQ-042
feature: F009
area: bff
kind: API
title: "투자 > 성적 표시 > 기간 · 표본 API 정의 · 연동"
priority: high
created: 2026-10-07
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-coach.md FR-33 · salt-server/requirements/specs/done/SRV-REQ-039-F009-PERFORMANCE-CLAIM.md
---

## Summary

성적 숫자 옆에 붙는 기간, 표본, 기준, 빗나간 수(`claim`)를 화면에 전달하는 방법을 정의한다.

BFF는 모양만 확인한다. 값을 지어내거나 계산하지 않는다.

## API Specs

### claim이 붙는 곳 (FR-2)

| 화면 | 위치 |
|---|---|
| 종목 코치 | 판단의 과거 성적, 게이지 줄(`baselinePositiveRate` 포함) |
| 코치 리포트 | 추천 |
| 판정 성적표 | 묶음 |
| 주요 사건, 쏠림 | 반응 기간 |
| 목표 비중 | 과거 성적 |

- 새 API는 없고 응답에 필드만 더해진다.

## API Integration

### 1. 응답 → 화면 매핑 (FR-1 · FR-3 · FR-4)

| 상황 | 결과 |
|---|---|
| 날짜 형식이 틀림, 모르는 기준이나 이유, `count > outOf`, 음수나 소수 표본 | 그 값을 `not_recorded` |
| `claim`이 없는 옛 서버 | `null` |
| 운영 기록을 BFF가 과거 검산으로 낮춤 | `claim: null`. 숫자와 다른 기록의 기간을 붙이지 않는다 |

- 서버 값을 그대로 넘기던 곳도 같은 확인을 거친다.
- 성적표 요약의 합계 `claim`은 서버가 주지 않아 만들지 않는다.

## Changelog

- 관련 문서: `SRV-REQ-039` · `FE-REQ-045` · `FEATURE-009` FR-33
- 구현: `services/performance-claim.viewmodel.ts` `toPerformanceClaim` · `@repo/core` `PerformanceClaim`
  - 구현 당시 7개 뷰모델에는 변동 범위(`/coach/forecast`)가 있었고 2026-11-12 삭제
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-10-07**: 초판 · FR-1~4 완료(`ef380b8`)
