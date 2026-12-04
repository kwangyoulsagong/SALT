---
id: F010-rule-ic-live-ledger-slice
title: 루트 > 예측 > 규칙 IC 라이브 원장 슬라이스
labels: [슬라이스, 예측]
created: 2026-12-04
---

## Summary

서버 판단 원장을 표본으로 코치 규칙 항목의 IC 를 재는 슬라이스를 정의한다.

매주 도는 규칙 IC 작업이 첫 확인일 뒤부터 원장의 원재료(단타 1시간봉 RSI · 업비트 대형 체결 · 서버 심리 점수)에 과거 검산과 같은 규칙을 다시 적용해 재고, 리포트에 라이브 절을 따로 둔다. 판정 문턱이 과거 검산과 같아 지금은 모두 보류다.

---

## 범위

| 영역 | 내용 |
|---|---|
| 예측 | 규칙 IC 라이브 원장 측정 (FC-REQ-061) |
| 서버 | 바꾸지 않음 — 원장은 서버가 날마다 남기는 표 그대로 읽는다 |
| BFF · 프론트 | 바꾸지 않음 — 결과는 리포트와 `forecast.rule_ic` 에만 남고 화면으로 가지 않는다 |

---

## Changelog

- **2026-12-04**: 처음 작성 · done. 검증 `requirements/reports/checklists/F010-rule-ic-live-ledger.md`, 회고 `requirements/reports/retrospects/F010-rule-ic-live-ledger.md`
