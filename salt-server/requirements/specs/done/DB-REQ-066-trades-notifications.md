---
id: DB-REQ-066
split_from: DB-REQ-024
feature: F006
area: db
kind: PERF
title: 코치 > 거래 기록과 알림 > 쓰기와 읽음 성능 정의
priority: critical
labels: [성능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

거래 기록의 미리보기와 저장, 알림의 목록과 읽음 처리 DB 성능 기준을 정의한다.

거래를 쓰면 그 종목의 원장만 다시 읽고, 모두 읽음은 UPDATE 한 번이다.

---

## Requirements

### 예산

| 작업 | 예산 |
|---|---|
| 거래 미리보기 | 100ms |
| 거래 생성, 수정, 삭제(재계산 포함, 트랜잭션 1개) | 150ms |
| 거래 목록(30) | 100ms |
| 알림 목록, 안 읽은 수, 모두 읽음 | 100ms, 30ms, 50ms |

### 규칙

| 항목 | 요구 |
|---|---|
| 재계산 | 그 종목의 원장만 읽는다. 전 종목 재계산 없음 |
| 미리보기 | 트랜잭션을 열지 않고 한 번 읽어 메모리에서 계산한다 |
| 모두 읽음 | `UPDATE … WHERE userId=? AND type='signal_update' AND isRead=false` 한 번 |
| 안 읽은 수 | `COUNT(*)` 한 번 |

### 인덱스

| 쿼리 | 인덱스 |
|---|---|
| 거래 목록 | `PortfolioTransaction (userId, transactionDate)` |
| 안 읽은 수 | `InvestmentNotification (userId, isRead)`. `type` 포함 인덱스는 측정 뒤 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-20~24·30·32·53·61 이 파일 · FR-70~75 DB-REQ-065 · FR-80~83 DB-REQ-066. 선행 `DB-REQ-021`~`023`, 구현 `SRV-REQ-031`
- **2026-11-19**: 부분 저장(FR-1~6·40·41), 홈 3블록(FR-10~18·52), 카드와 본문 줄이기(FR-50·51), 일별 평가금 저장(FR-76) 대체. 아카이브(FR-31·60)는 `DB-REQ-021` FR-11, 행 수 추이(FR-62)는 `OPS-001`. 실측 후 완료(`WEB-perf-req-close-slice.md`)
- **2026-09-21**: 홈 3블록, 포지션과 알림 예산 추가(`ADR-002`)
- **2026-09-09**: 처음 작성
