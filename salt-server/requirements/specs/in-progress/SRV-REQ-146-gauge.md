---
id: SRV-REQ-146
split_from: SRV-REQ-024
feature: F004
area: srv
kind: FUNC
title: "코치 > 종목 판단 > 게이지 적중률 한 줄 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

심리와 대량 체결 게이지 아래에 붙는 과거 분포를 정의한다.

지금 구간에 들어간 뒤 30일 수익률이 과거에 어떻게 퍼졌는지를 사전 집계에서 읽는다.

---

## Feature Description

### 응답

| 항목 | 내용 |
|---|---|
| `gaugeTrackRecords[]` | `gauge`, `bucketCode`, `currentValue`, `horizonDays: 30`, `sample`, `p25`, `median`, `p75`, `positiveRate`, `lowSample` |
| 게이지 | `sentiment`, `smart_money` |

### 상태

| 상태 | 동작 |
|---|---|
| 표본 20 미만 | `lowSample: true` |
| 표본 0 | 항목이 `null` |

- 미래 수익으로 읽히는 필드나 문구를 만들지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-024` 첫 파일의 대응 줄 참고
