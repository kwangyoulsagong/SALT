---
id: SLICE-MONEY-S1d-HOUSEHOLD-CHALLENGE
title: 루트 > 가계부 > 챌린지 슬라이스
priority: high
labels: [슬라이스, 루트]
created: 2026-11-04
status: done
revised: 2026-12-03
---

## Summary

가계부의 내가 고르는 챌린지 슬라이스를 정의한다.

하고 싶은 것을 골라 한 날만 표시하고, 아낀 돈은 저축 목표에 보탠다. 언제든 그만둘 수 있고 실패 상태가 없다.

---

## 범위

### 영역

| 영역 | 내용 |
|---|---|
| DB | `challenge`, `challenge_saving`, `challenge_day`(challenge_id, marked_on) (DB-REQ-038) |
| 서버 | 챌린지, 챌린지 스티커 (SRV-REQ-046) |
| BFF | 달력의 한 날 칸, 챌린지 중계, 보태기 순서 (BFF-REQ-048) |
| 프론트 | 챌린지와 스티커 (FE-REQ-057), 목표 상세 적립 줄 `챌린지로 아낀 돈` (FE-REQ-056) |
| 저축 | `deposit.source_ref` 와 챌린지 적립 경로 (SRV-REQ-045, DB-REQ-037) |

### 챌린지

| 항목 | 값 |
|---|---|
| 저장 상태 | `active`, `ended` |
| 화면 단계 | `upcoming`, `running`, `ended`. 기간 종료와 그만두기는 같은 `ended` |
| 보이지 않는 것 | 성공률, 연속, 달성률 |
| 이름 | 1~40자 |
| 기간 | 1~92일 |
| 시작 | 오늘부터 30일 뒤까지 |
| 진행과 예정 상한 | 5개. 잠그지 않는다 |
| 표시할 수 있는 날 | 기간 안, 오늘까지, 그만둔 날까지. 끝난 뒤에도 지난 날을 적는다 |
| 날짜 계산 | 서버가 `today`, `startMax`, `todayMarkable` 을 준다 |

### 저축 목표에 보태기

| 순서 | 동작 |
|---|---|
| 1 | BFF 가 가계부에서 아낀 돈의 금액과 날짜를 읽는다. 화면이 보낸 금액은 쓰지 않는다 |
| 2 | 저축 `POST /goals/:id/challenge-deposits`. 출처 `saved_by_challenge`, `source_ref` 는 한 번만 |
| 3 | 가계부 `PUT /challenge-savings/:id/contribution` |

- 3이 실패하면 다시 `보태기` 가 보이고, 다시 눌러도 돈은 두 번 들어가지 않는다.
- 같은 출처를 다른 목표나 다른 사용자가 쓰면 409 `DEPOSIT_SOURCE_USED` 다.
- 보탠 아낀 돈은 지우지 못한다(409).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: DB-REQ-038 FR-10·11 · SRV-REQ-046 FR-16·19 · BFF-REQ-048 FR-3·4 · FE-REQ-057 FR-9 · SRV-REQ-045 FR-17(일부) · DB-REQ-037 FR-2 이 파일
- **2026-11-04**: done. `8d0e2723`, `22b71577`, `23d44bb6`, `7eb8004d`. 검증 `requirements/reports/checklists/MONEY-S1d-household-challenge.md`
