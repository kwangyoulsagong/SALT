---
id: BFF-REQ-112
split_from: BFF-REQ-026
feature: F004
area: bff
kind: PERF
title: "투자 > 코치 > 재생성 · 해설 · 측정 성능 정의"
priority: critical
labels: [성능 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

오래 걸리는 코치 요청과 측정 항목을 정의한다.

---

## Requirements

### 오래 걸리는 요청

| 요청 | 기준 |
|---|---|
| 재생성 | 서버가 202를 바로 준다. 1초 대기 |
| 해설 스트림 | 30초 동안 조용하면 끊는다 |
| 해설 읽기 | 서버 저장값을 읽는다. 요청마다 AI를 부르지 않는다 |

---

### 측정

- 경로별 p95와 BFF가 더하는 시간
- 재생성 202 비율과 429 비율
- 종목 판단은 모드와 사유별 꼬리표(`caveats[].reason`) 비율. `track_record_unavailable`은 결함으로 센다
- `degradedFields: news` 비율
- 코치 리포트 `blockedReason`별 수
- 해설 요청과 응답 본문은 로그에 남기지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4 · FR-40~45 · FR-54 이 파일 · FR-1~3 · FR-5 · FR-6 은 없어진 즉석 해설
- **2026-11-11**: 즉석 해설(20초, 동시 2개)을 없앰
- **2026-11-10**: 종목 판단은 숨기지 않고 꼬리표 비율을 센다(`ADR-010` v2)
