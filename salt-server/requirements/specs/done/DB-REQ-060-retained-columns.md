---
id: DB-REQ-060
split_from: DB-REQ-019
feature: F004
area: db
kind: MIGRATION
title: 코치 > AI 추천 > 남기는 열과 원장 스키마 정의
priority: high
labels: [스키마 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

AI 추천 저장에서 지우지 않는 열과, 추천 값이 열로 남는 곳을 정의한다.

`investment_insights` 의 `payload`, `confidence` 와 `smart_buy_zone` 값은 그대로 두고, 행동, 점수, 신호 종류는 추천을 낼 때마다 원장 표에 열로 쓴다.

---

## Data Definition

### 지우지 않는 것

| 대상 | 규칙 |
|---|---|
| `investment_insights.payload` | 지우지 않는다. 화면 표시에 계속 쓴다 |
| `investment_insights.confidence` | drop 하지 않는다. 응답에는 내보내지 않는다. drop 은 읽는 곳이 0임을 확인한 뒤 따로 검토한다 |
| `InsightType` 의 `smart_buy_zone` | 값을 제거하지 않는다 |

---

### 추천 값이 있는 곳

| 대상 | 표 |
|---|---|
| 저장 추천의 `action`, `score`, 신호 종류 | `coach_recommendation_snapshots`(`20260928101000`) |
| 종목 판단 | `symbol_judgment_snapshots` |
| 사용자 피드백 | `investment_insights` 행. 키 접두사로 추천과 가른다(DB-REQ-020) |

- 신호 종류는 `coach.<action>` 또는 `<mode>.<action>` 으로 계산한다.
- `investment_insights` 에는 `kind`, `action`, `score`, `signalType` 열이 없다. `payload` 에서 값을 옮기는 백필은 하지 않는다.
- 실패 사례는 원장의 사후 결과에서 읽는다. 표본이 20 미만이면 `insufficient_sample` 이다(SRV-REQ-024).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-40·42 DB-REQ-059 · FR-30·31·43·44 DB-REQ-060. 스키마 `DB-REQ-017`, 구현 `SRV-REQ-026`
- **2026-11-19**: 컬럼 백필, 매핑 시드, `mode` 열(FR-1~5·10~17·20~24·41·45·46, M1~M5·M8)을 원장 표로 대체(`WEB-perf-req-close-slice.md`, `SRV-REQ-024`)
- **2026-09-21**: 게이지 적중률 표 추가, 종목 판단은 지표 적중 기록과 잇지 않기로 함
- **2026-09-09**: 처음 작성
