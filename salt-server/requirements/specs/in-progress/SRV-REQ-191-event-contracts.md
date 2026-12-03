---
id: SRV-REQ-191
split_from: SRV-REQ-044
area: server
kind: ARCH
title: "플랫폼 > 이벤트 계약 > 스키마 파일 · 이벤트 목록 구조 정의"
labels: [구조 정의, 플랫폼]
priority: high
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-006-server-msa-kotlin.md
---

## Summary

이벤트 본문의 모양을 어디에 두고 어떻게 확인하는지 정의한다.

루트 `contracts/events` 의 JSON Schema 가 계약이고, 모양이 다르면 발행이 거절된다.

---

## Requirements

### 스키마 파일

| 항목 | 내용 |
|---|---|
| 위치 | `contracts/events/<service>.<Event>.json` |
| Kotlin | 발행할 때 확인한다. 다르면 업무 트랜잭션까지 되돌린다 |
| Express | 발행 때 확인하지 않고 테스트가 계약 파일과 맞춘다 |
| BFF, Python | 처음 구독할 때 같은 파일로 확인한다 (FC-REQ-024, FC-REQ-025) |
| 형식 제한 | `format` 이 아니라 `pattern` 으로 쓴다 |

### 있는 이벤트

| 이벤트 |
|---|
| `ping.PingRecorded` |
| `identity.UserRegistered` |
| `household.ExpenseRecorded` |
| `household.FixedCostIncreased` |
| `household.LandingIssued` |
| `household.MonthClosed` |
| `savings.GoalCreated` |
| `savings.GoalReached` |
| `savings.ProjectionIssued` |
| `content.PolicyParamChanged` |
| `coach.DecisionChanged` |

- `identity.UserDeletionRequested`, `portfolio.TransactionRecorded`, `market.DailyCandleClosed`, `coach.JudgmentPublished` 는 발행하는 서비스가 생길 때 파일을 만든다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-3, FR-4 (SRV-REQ-044 에서 나눔)
- **2026-11-06**: `coach.DecisionChanged` 추가
- **2026-11-05**: `household.ExpenseRecorded` 의 분류에 사용자 분류 값 추가, `content.PolicyParamChanged` 추가
