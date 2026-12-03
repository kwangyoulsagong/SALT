---
id: SRV-REQ-157
split_from: SRV-REQ-025
feature: F004
area: srv
kind: API
title: 코치 > 판단 성적표 API
priority: critical
labels: [API 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

판단 유형별 과거 성적을 주는 API 를 정의한다.

맞은 사례와 빗나간 사례를 같은 모양으로 준다. 분포는 과거 표본의 모양이며 앞날의 확률이 아니다.

---

## API Specs

모든 경로는 로그인이 필요하고 응답은 `{ success, message, data }` 형식이다.

### GET /api/coach/scoreboard

| 필드 | 설명 |
|---|---|
| `status` | `ok`, `insufficient_data`(표본 없음) |
| `groups[]` | `signalType`, `assetClass`, `sampleOrigin`(`live`, `backtest`), `sample`, `winRate`, `avgReturn`, `worstObservedReturn`, `lowSample`, `horizonHours`, `alwaysUpRate`, `excessWinRate`, `claim` |
| `groups[].returnDistribution` | `{ horizonDays, buckets: [{ code, count }], p25, median, p75 }` |
| `groups[].hits`, `misses` | 사례 각 3건. 이름과 로고 포함 |
| `disclaimer`, `generatedAt` | 면책 문구와 시각 |

### GET /api/signal-performance

| 파라미터 | 필수 | 설명 |
|---|---|---|
| `symbol`, `signalKey` | X | 대상. `signalKey` 에 `coach.` 접두가 없으면 붙인다 |
| `groupBy` | X | `signalType` 이면 성적표 그룹을 준다 |

파라미터 없는 호출은 추천 성적(`signalType`, `status`, `lowSample`, `horizonHours`, `alwaysUpRate`, `excessWinRate`, `samples`)을 준다.

---

## API Integration

### 1. 값 규칙

| 항목 | 동작 |
|---|---|
| 관찰 기간 | 단타 1일, 장기 30일. 그룹이 자기 기간을 알려 준다 |
| 분포 구간 | `lte_m20`, `m20_m10`, `m10_0`, `0_p10`, `p10_p20`, `gte_p20` |
| 상태 | 추천 성적은 표본 20 이상일 때만 `active` |
| 자산군 | 코인과 국내 주식을 합산하지 않는다 |
| 출처 | 국내 주식은 실시간 표본이 20 전이면 과거 검산을 쓴다 |
| 사례 순서 | 같은 시각이면 종목 코드 순 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-15, FR-53, FR-55, FR-59
- **2026-10-26**: 표본 출처와 사례 이름, 로고 추가
- **2026-09-28**: 추천 성적 응답 모양 변경
- **2026-09-23**: 성적표 구현. 분포 기간을 30일 고정에서 그룹 관찰 기간으로 바꿈
