---
id: SRV-REQ-242
split_from: SRV-REQ-069
feature: F010
area: backend
kind: FIX
title: 시장 > 코인 심리 > 신선도와 읽기 기능 정의
priority: high
labels: [기능 정의, 시장]
created: 2026-12-02
revised: 2026-12-03
status: in-progress
source: "OPS-006 수집기 전수 조사(market_sentiments 11-16 뒤 멈춤)"
---

## Summary

심리 값을 읽을 때 오래된 값을 빼는 규칙을 정의한다.

기본 120분보다 오래된 값은 주지 않고, 코치는 그 종목에 심리 재료가 없는 것으로 판단한다.

---

## Feature Description

### 신선도

| 항목 | 값 |
|---|---|
| 설정 | `SENTIMENT_MAX_AGE_MINUTES` |
| 기본 / 범위 | 120 / 10~1440 |
| 경계 | 정확히 최대 나이면 허용, 1ms 넘으면 제외 |

| 읽는 곳 | 값이 없을 때 |
|---|---|
| 코치 단타 판단 | 코인이면 `missing: sentiment` |
| 판단 원장 재료, 비트코인 국면, 해설 사실 | 없는 재료로 본다 |

---

### 최신 값 읽기

| 항목 | 동작 |
|---|---|
| 방식 | 종목마다 최신 1행(`unnest … LATERAL … LIMIT 1`) |
| 인덱스 | `(symbol, calculated_at)` 역방향. 0.075ms |

---

### 시간대

- 계산 시각 열은 시간대 없는 UTC다. 날짜 값과 비교할 때 `::timestamptz AT TIME ZONE 'UTC'` 로 바꿔 비교한다. 그냥 비교하면 9시간 어긋난다.
- 심리 구간별 이후 수익률 조회도 같다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3 이 파일 · FR-4~6 SRV-REQ-242. 발견 `OPS-006`
- **2026-12-02**: 처음 작성, 구현, 실DB 읽기와 저장 없는 실행 확인(30종목 30행, 8.5초). 재기동 뒤 매시 실행 기록 확인은 남음
