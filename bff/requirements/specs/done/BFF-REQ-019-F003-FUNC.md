---
id: BFF-REQ-019
feature: F003
area: bff
kind: FUNC
title: "투자 > 밴드 적립 > BFF 조립 기능 정의"
priority: high
labels: [기능 정의, bff, plan]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

적립 계획 화면에 보낼 데이터를 BFF가 어떻게 만드는지 정의한다.

BFF는 서버가 계산한 값을 화면 모양으로 옮기기만 한다. 배수, 금액, 김치 프리미엄, 추천 표시 여부를 직접 계산하지 않는다.

## Feature Description

### 읽기 (FR-1 · FR-2 · FR-3 · FR-5)

| 상황 | 동작 |
|---|---|
| 이번 주 계획 | 서버를 한 번 부른다. 김치 프리미엄, 과거 성적, 실패 사례가 같은 응답에 들어 있다 |
| 비트코인 로고 | 계획과 동시에 시세 목록에서 찾는다. 0.4초 안에 못 받으면 글자 아이콘을 쓴다 |
| 김치 프리미엄이 없거나 오래됨 | 그 값만 비우고 금액은 그대로 보여준다 |
| 계획 읽기 실패 | 서버의 상태 코드를 그대로 돌려준다. 화면이 다시 시도한다 |

### 추천 표시 (FR-10~14)

| 서버 값 | 화면에 보내는 값 |
|---|---|
| `renderable`이 `true` | `true` |
| `renderable`이 `false` | `false`와 서버의 이유(`blockedReason`). 응답은 200이다 |
| `renderable`이 없음 | `false`, 이유 `gate_missing` |
| 모르는 자산이거나 배수가 없음 | 그 항목을 빼고 `item_dropped`를 남긴다 |

- BFF는 `false`를 `true`로 바꾸지 않는다.
- 표시하지 못한 횟수를 세는 일(FR-14)은 보낼 곳이 정해지면 만든다.

### 계산하지 않는 것 (FR-20~24)

- 배수, 금액, 김치 프리미엄 비용, 연속 주차, 누적 금액은 서버 값 그대로다.
- BFF에는 기준값이나 배수 상수가 없다.

### 문구 (FR-30~33)

- BFF는 문장을 만들지 않고 코드와 숫자만 보낸다. 문구는 화면이 고른다.

### 실행 기록 (FR-50~54)

- 적립 완료는 사용자가 직접 체크한 것만 기록한다. 거래 기록을 보고 추정하지 않는다.
- 저장 요청은 다시 시도하지 않는다.
- 저장에 성공하면 화면은 주간 계획과 이번 달 합계를 다시 읽는다. 체크 표시는 먼저 바꾸고, 연속 주차와 누적 금액은 서버 값으로 덮는다.

### 설정 (FR-60~64)

- 월 적립액 저장 요청은 받은 그대로 서버에 보낸다.
- 서버가 거절하면 오류 코드와 `field`, `min`, `max`, `unit`, `currentWeek`를 보존한다.
- 구간 기준(밴드)은 바꿀 수 없다.

### 이번 달 합계 (FR-70 · FR-71)

- 합계, 진행률, 남은 날짜는 서버 값 그대로다.
- 합계 읽기가 실패해도 화면의 다른 영역은 그대로 보인다.

### 홈 화면

- 홈의 투자 카드에 적립 안내 한 줄을 넣는다. 0.6초 안에 못 받으면 넣지 않는다.

## Changelog

- 관련 문서: `BFF-REQ-006` · `SRV-REQ-021` · `BFF-REQ-020`~`022`
- 구현: `services/app-plan.service.ts` · `services/plan.viewmodel.ts` · `app-home.service.ts`
  - 시험 `plan.viewmodel.test.ts` · `plan-contract.test.ts` · `plan.controller.test.ts`
  - 이전: 자산에 `us_stock` · `excluded[]`, 김프 병렬 호출, `trackRecordId`, `status: 'unavailable'` 응답, Puell 보조 지표, LLM 문장 `narrative`
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-19**: FR 대조 정리(`WEB-perf-req-close-slice.md`) — plan 다섯 경로 `no-store`(+시험) · FR-14 는 `OPS-001` FR-9, 모바일 집계는 `RN-REQ-016`~`019` 로 범위 이동. in-progress → done
- **2026-11-19**: F003 v2 순서 3 구현(`feat/f003-v2-s3-plan-screen`) — 머리 블록(v2 차이). to-do → in-progress. 루트 `F003-v2-s3-plan-screen-slice.md`
- **2026-09-21**: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` 반영. FR-53·54(수동 체크만 · 월 합계 무효화 — ADR-002 · B20), FR-60~64(설정 · 온보딩 저장 — D9 · B12), FR-70·71(이번 달 적립 합계 — B20) 추가
