---
id: BFF-REQ-091
split_from: BFF-REQ-007
feature: F000
area: bff
kind: FUNC
title: "알림 > 목록 기능 정의"
priority: high
labels: [기능 정의, 알림]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

알림 목록에서 무엇을 보여 주는지 정의한다.

켠 도메인의 알림을 최신순 20개씩 보여 주고, 안 읽은 수와 다음 쪽 번호를 함께 준다.

---

## Feature Description

### 종류

| 값 | 뜻 |
|---|---|
| `signal_update` | 신호 변화 |
| `goal_reached` | 목표 달성 |
| `fixed_cost_increased` | 고정비 인상 |

---

### 거르기

| 상황 | 결과 |
|---|---|
| 모르는 종류, 문구 코드가 없는 행 | 버린다 |
| 금액으로 보이는 항목과 숫자 인자 | 지운다 |
| 문구 | `messageCode`와 인자만 보낸다. 문장은 화면이 만든다 |
| `target` | `invest.symbol` · `invest.coach` · `savings.goals` · `household.board`. 화면 경로로 바꾸지 않는다 |

---

### 순서와 쪽

| 항목 | 동작 |
|---|---|
| 순서 | 최신순 |
| 한 쪽 | 20개 |
| `nextPage` | 서버 전체 수 기준. 없으면 `null` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-20~24 이 파일
- **2026-11-18**: `target`, `nextPage` 추가
- **2026-11-06**: 종류 셋으로(S2c)
- **2026-10-28**: 구현(`ed1615f`)
