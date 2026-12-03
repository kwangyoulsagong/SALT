---
id: BFF-REQ-146
split_from: BFF-REQ-052
feature: F017
area: bff
kind: API
title: "투자 > AI 코치 > 판단 꼬리표 · 등급 · 마지막 판단 API 연동"
priority: high
labels: [API 정의, API 연동, AI 코치]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

종목 판단 응답에 담는 꼬리표와 등급, 서버가 늦을 때의 동작을 정의한다.

판단은 숨기지 않고 꼬리표를 붙여 보여준다.

---

## API Specs

| 필드(`GET /api/app/ai-coach/detail`, BFF-REQ-059) | 설명 |
|---|---|
| `modes.*.observations[]` | `item`(`change24h` · `sentiment` · `rsi`), `value`, `lower`, `upper`, `distance`, `points`, `missing` |
| `modes.*.caveats[]` | `insufficient_history` · `exchange_warning` · `stale_inputs` · `live_sample_short` · `inputs_missing` · `track_record_unavailable` · `backtest_missing` · `unknown` |
| `modes.*.tier` | `reference` · `verified` · `caution` |
| `modes.*.tierBasis` | `source`, `reason`, `liveEffectiveN`, `minEffectiveN`, `spreadCi` |
| `staleSince` | 마지막 판단을 보낼 때 그 시각 |

---

## API Integration

### 1. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| 근거, 성적, 실패 사례 중 결함 꼬리표가 있음 | 판단을 보여준다 |
| 판단, `scoreNote`, 성적, 꼬리표 목록이 없거나, 실패 사례가 비었는데 결함 꼬리표가 없음 | 그 방식만 `null` |
| 모르는 꼬리표 | `unknown` |
| 모르는 등급, 검증됨인데 실제 운영 출처가 아님, 주의인데 출처가 없음 | `reference` |
| 투자 유의 종목인데 꼬리표가 없음 | `exchange_warning`을 더한다 |

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 판단 호출 실패 | 같은 토큰, 종목, 방식의 10분 안 마지막 판단과 `staleSince` |
| 마지막 판단이 없음 | 실패 그대로 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6 · 8 · 4 BFF-REQ-052 · FR-2 · 7 BFF-REQ-144 · FR-3 BFF-REQ-145 · FR-0 · 1 BFF-REQ-146 · FR-5 BFF-REQ-147
- **2026-11-14**: 회사 사정을 사실 값(`brief`)으로 바꾸고 `recent` 추가
- **2026-11-13**: 한 장 패널, 해설 스트림, 내 기준 추가(평단 포함). 기간별로 따로 있던 `/scenario` · `/explanation`은 410
- **2026-11-12**: 소식 태그 추가, 코인 뉴스 서버 경로 변경, 주간 변동 범위(`/coach/forecast`) 삭제
- **2026-11-11**: 점검, 해설, 등급, 시나리오 추가. 즉석 해설 삭제
- **2026-11-10**: 판단을 막는 `renderable`을 없애고 꼬리표로 바꿈(`ADR-010`). 마지막 판단, 호가 `pending`, 소식 `scope` 추가
- 관련 문서: `FEATURE-017`, `SRV-REQ-053`, `FE-REQ-063`, `FE-REQ-064`, `BFF-REQ-023`, `BFF-REQ-039`, `BFF-REQ-040`, `BFF-REQ-051`, `BFF-REQ-057`
