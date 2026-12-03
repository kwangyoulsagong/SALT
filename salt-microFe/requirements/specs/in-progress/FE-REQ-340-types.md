---
id: FE-REQ-340
split_from: FE-REQ-028
feature: F004
area: fe
kind: API
title: "투자 > 코치 > 응답 타입 API 연동 정의"
priority: critical
labels: [API 연동, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 응답 타입의 API 연동을 정의한다.

추천은 보일 수 있는 경우와 없는 경우를 타입으로 나누고, 종목 판단은 늘 같은 모양이다.

---

## API Specs

### 추천 (`recommendation`)

| `renderable` | 있는 필드 |
|---|---|
| `true` | `action`, `symbol`, `assetType`, `score`, `scoreNote`, `reasons`, `topFactors`, `signalTrackRecord`, `failureCases`(1건 이상), `explanation` |
| `false` | `blockedReason`, `trackSample` |

| `blockedReason` | 뜻 |
|---|---|
| `reasons_missing` | 근거 없음 |
| `signal_track_record_missing` | 성적 없음 |
| `insufficient_sample` | 표본 20 미만 |
| `failure_cases_missing` | 실패 사례 없음 |

### 종목 판단

| 필드 | 설명 |
|---|---|
| `judgment`, `trackRecord`, `failureCases` | 늘 있다 |
| `caveats[]` | 주의 꼬리표 |
| `confidence` | 없다 |

---

## API Integration

### 1. 요청 조건

| 항목 | 값 |
|---|---|
| 타입 위치 | 앱이 같이 쓰는 공용 타입. 화면에서 다시 정의하지 않는다 |

### 2. 응답 → 화면 매핑

| 타입 규칙 | 결과 |
|---|---|
| `renderable: false`에서 `signalTrackRecord` 읽기 | 컴파일 실패 |
| `scoreNote`, `disclaimer` | 필수 필드 |
| 후보 목록 | 타입에 없다 |
| `any` | 쓰지 않는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-70~75 · FR-89
