---
id: SRV-REQ-053
feature: F017
area: server
kind: FUNC
title: "코치 > 판단 근거 · 꼬리표 · 등급 기능 정의"
priority: high
labels: [기능 정의, 코치]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-ai-coach-best-case.md
---

## Summary

모드 판단에 붙는 관측 근거, 3종 성적, 꼬리표, 등급을 정의한다.

판단은 숨기지 않는다. 판정, 관측, 성적, 빗나간 사례가 늘 나가고 부족한 점은 `caveats[]` 로 말한다.

---

## Feature Description

### 관측 근거

| 항목 | 동작 |
|---|---|
| `observations[]` | `{ item, value, lower, upper, distance, points, missing }` |
| 문턱 | 규칙 판의 상수 |
| 근거 | 문장 또는 결측이 아닌 관측. 관측이 하나 이상이면 근거다 |
| 대체 | 라이브 표본 20 미만이거나 빗나간 사례가 0이면 과거 검산으로 채운다 |
| 출처 표시 | `trackRecord.sampleOrigin` 과 `liveSample`. 두 출처 숫자는 합치지 않는다 |

### 꼬리표 `caveats[]`

| 꼬리표 | 값 |
|---|---|
| 재료 멈춤 | `stale_inputs`, `items[{ item, lastAt }]` |
| 이력 짧음 | `insufficient_history`, `have`, `need`, `dailyIndicator` |
| 라이브 적음 | `live_sample_short`, `live`, `min`, `backtest` |
| 거래소 투자유의 | `exchange_warning`, `cautions`, `checkedAt` |
| 결함: 재료 전부 결측 | `inputs_missing`, `items` |
| 결함: 성적 조회 실패 | `track_record_unavailable` |
| 결함: 과거 검산 없음 | `backtest_missing` |

- 순서는 대상, 재료, 성적이다.
- 지정 시각을 모르는 투자유의는 지어내지 않는다.

### 등급

| 항목 | 동작 |
|---|---|
| 값 | `reference`, `verified`, `caution` |
| 근거 | `tierBasis{ source, reason, liveEffectiveN, minEffectiveN, spreadCi, regimes, asOf }` |
| 원천 | `forecast.v_judgment_tier`. 서버는 다시 계산하지 않는다 |
| 참고로 내림 | 뷰 없음, 행 없음, 3일 넘음, 모르는 값, 출처가 어긋남(`not_computed`) |
| 표시 | 등급은 판단을 숨기지 않는다 |

### 3종 결함 세기

| 항목 | 동작 |
|---|---|
| 대상 | 결함 꼬리표가 붙은 종목 수. 시장과 모드별 |
| 같은 종목 | 한 번. 나중 응답에서 사라지면 뺀다 |
| 기록 | 10분마다 로그 `coach-triad-gaps` |
| 기준 | 0 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-0 SRV-REQ-053-02. FR-1, 2, 7, 8 이 파일. FR-3 SRV-REQ-053-03. FR-9 SRV-REQ-053-04. FR-16 SRV-REQ-053-05. FR-4 SRV-REQ-053-06. FR-5, 10 SRV-REQ-053-07. FR-6 SRV-REQ-053-08. FR-11, 17, 18 SRV-REQ-053-09. FR-12, 14 SRV-REQ-053-10. FR-13, 15 SRV-REQ-053-11
- **2026-11-26**: 해설 지문에 거래일, 지난 날 읽기(`SRV-REQ-063`)
- **2026-11-20**: 등락 이름표를 전일 대비로(`SRV-REQ-061`)
- **2026-11-18**: 입력 밖 `마감` 거르기와 원인 줄 서버 문장(`SRV-REQ-060`), 인용 순서 정정
- **2026-11-16**: FR-18 원인 스냅샷, FR-10 1시간과 4시간 기저율, FR-11 선반영 근거
- **2026-11-14**: FR-12 회사 사정, FR-14 사실 추출
- **2026-11-13**: FR-9~16 한 장 패널(`FEATURE-017` v4, `OPS-004`)
- **2026-11-12**: FR-6 측정 태그. 주간 변동 범위 경로 삭제
- **2026-11-11**: FR-3, 4, 5, 7, 8
- **2026-11-10**: FR-0~2. 판단을 막지 않고 꼬리표(`ADR-010` v2)
- **2026-11-09**: 신규(`ADR-010`)
