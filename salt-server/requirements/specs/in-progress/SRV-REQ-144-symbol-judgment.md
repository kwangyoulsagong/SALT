---
id: SRV-REQ-144
split_from: SRV-REQ-024
feature: F004
area: srv
kind: FUNC
title: "코치 > 종목 판단 > 두 모드 판단 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

종목 하나의 단타와 장기 판단을 만드는 동작을 정의한다.

두 모드를 한 번에 계산해 늘 보여 주고, 부족한 것은 꼬리표 `caveats[]`로 알린다.

---

## Feature Description

### 라벨

| 값 | 설명 |
|---|---|
| `review_short_opportunity` | 단타 기회 후보 |
| `review_accumulation` | 장기 모아가기 후보 |
| `wait` | 관망 |
| `avoid` | 지금은 피하기 |

### 응답

| 항목 | 동작 |
|---|---|
| 모드 | `modes.scalp`, `modes.longTerm`. 화면이 모드를 바꿔도 다시 부르지 않는다 |
| 신뢰도 | 없다 |
| 유효시간 | `validity.code`(`24h`, `30d`) |
| 성적 | 모드마다 `trackRecord`, `failureCases` |
| 근거 | `reasons[]`. 피하기는 `reasons`와 `risks`를 함께 근거로 센다 |
| 상태 코드 | 늘 200. 게이지, 뉴스, 가격 구간이 함께 온다 |
| 관심 종목 목록 | 판단 필드를 붙이지 않는다 |

### 꼬리표

| 사유 | 경우 |
|---|---|
| `insufficient_history` | 이력이 짧음 |
| `exchange_warning` | 거래소 투자유의 |
| `stale_inputs` | 재료가 오래됨 |
| `live_sample_short` | 라이브 표본 부족 |
| `inputs_missing` | 근거와 관측이 모두 없음 |
| `track_record_unavailable` | 성적을 못 읽음 |
| `backtest_missing` | 과거 검산이 없음 |

- 표본이 20 미만이거나 빗나간 사례가 0이면 과거 검산 성적과 사례를 `과거 시세로 검산` 표시와 함께 채우고 라이브 수와 섞지 않는다. 검산까지 비면 결함 꼬리표다.
- 헤드라인
  - 예: 단타 `손절 기준이 없는 진입은 손실 폭을 미리 정하지 못합니다.`
  - 예: 장기 `나눠 들어가면 한 번에 들어갈 때보다 가격 변동 위험이 작습니다.`

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-024` 첫 파일의 대응 줄 참고
