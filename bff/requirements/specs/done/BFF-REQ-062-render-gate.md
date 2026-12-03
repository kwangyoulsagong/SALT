---
id: BFF-REQ-062
split_from: BFF-REQ-019
feature: F003
area: bff
kind: FUNC
title: "투자 > 밴드 적립 > 밴드 카드 표시 여부 전달 기능 정의"
priority: high
labels: [기능 정의, 투자, bff]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

밴드 카드를 보여줄 수 있는지(`renderable`)를 BFF가 전달하는 동작을 정의한다.

서버가 `true`라고 한 항목만 `true`이고, 값이 없으면 닫는다. 표시할 수 없어도 응답은 200이고 금액은 그대로 보낸다.

---

## Feature Description

### 표시 여부

| 서버 값 | 화면에 보내는 값 |
|---|---|
| `renderable: true` | `true` |
| `renderable: false` | `false`와 서버의 `blockedReason` |
| `renderable` 없음 | `false`, `blockedReason: "gate_missing"`, `degradedReasons`에 `gate_missing` |
| 모르는 자산, 배수 없음, 모르는 `reasonCode` | 그 항목을 빼고 `degradedReasons`에 `item_dropped` |

- BFF는 `false`를 `true`로 바꾸지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-10~14 이 파일
- **2026-11-19**: FR 대조 정리, to-do → done. plan 다섯 경로 `no-store`. FR-14는 `OPS-001` FR-9, 모바일 집계는 `RN-REQ-016`~`019`로 옮김
- **2026-11-19**: F003 v2 순서 3 구현
- **2026-09-21**: 수동 체크(B20 · `ADR-002`), 설정 저장(D9 · B12), 이번 달 합계 추가
