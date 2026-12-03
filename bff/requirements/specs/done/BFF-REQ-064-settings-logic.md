---
id: BFF-REQ-064
split_from: BFF-REQ-019
feature: F003
area: bff
kind: FUNC
title: "투자 > 밴드 적립 > 설정 저장 기능 정의"
priority: high
labels: [기능 정의, 투자, bff]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

밴드 적립 설정을 BFF가 전달하는 동작을 정의한다.

월 적립액 저장 본문을 거르지 않고 서버에 보내고, 서버의 거절 코드와 범위를 그대로 돌려준다.

---

## Feature Description

### 저장

| 항목 | 동작 |
|---|---|
| 본문 | 객체면 받은 그대로 보낸다. 객체가 아니면 400 `VALIDATION_ERROR` |
| 구간 기준(밴드) 키 | BFF가 걸러 내지 않는다. 서버가 `PLAN_BAND_READ_ONLY`로 거절한다 |
| 환산과 배분 | 서버 값 |
| 서버 거절 | 코드와 `field`, `min`, `max`, `unit`, `currentWeek`를 보존한다 |
| 다시 시도 | 하지 않는다 |

- 구간 기준의 `editable`은 서버 값과 상관없이 항상 `false`다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-60~64 이 파일
- **2026-11-19**: FR 대조 정리, to-do → done. plan 다섯 경로 `no-store`. FR-14는 `OPS-001` FR-9, 모바일 집계는 `RN-REQ-016`~`019`로 옮김
- **2026-11-19**: F003 v2 순서 3 구현
- **2026-09-21**: 수동 체크(B20 · `ADR-002`), 설정 저장(D9 · B12), 이번 달 합계 추가
