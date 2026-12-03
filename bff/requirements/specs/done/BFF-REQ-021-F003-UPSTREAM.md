---
id: BFF-REQ-021
feature: F003
area: bff
kind: UPSTREAM
title: "투자 > 밴드 적립 > 서버 호출 API 연동"
priority: high
labels: [API 연동, 투자, bff]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

밴드 적립 BFF가 서버를 부르는 동작을 정의한다.

서버 경로 다섯 개를 다시 시도 없이 부르고, 서버에 없는 값은 지어내지 않는다.

---

## API Specs

| 서버 | 최대 대기 | 다시 시도 |
|---|---|---|
| `GET /api/plan/weekly` | 1.5초 (홈 한 줄은 0.6초) | 안 함 |
| `GET /api/plan/settings` | 1.5초 | 안 함 |
| `GET /api/plan/monthly-summary?month=` | 1.5초 | 안 함 |
| `PATCH /api/plan/settings` | 3초 | 안 함 |
| `POST /api/plan/weekly/complete` | 3초 | 안 함 |

- 주간 계획 읽기는 서버가 빠진 지난 주를 채우는 경우가 있어 다른 조회보다 오래 기다린다.

---

## API Integration

### 1. 요청 조건

- 로그인 토큰을 서버에 그대로 전달한다.
- 지표 서비스와 거래소를 직접 부르지 않는다. 거래 기록 API도 부르지 않는다.

### 2. 응답 → 화면 매핑

| 서버 값이 없음 | 결과 |
|---|---|
| `renderable` | 밴드 카드를 보여주지 않는다(`gate_missing`) |
| `asset` · `multiplier` · `reasonCode` | 그 항목을 뺀다(`item_dropped`) |

### 3. Empty / Error

| 상태 | 결과 |
|---|---|
| 서버가 요청을 거절 | 상태, 코드, `field` · `min` · `max` · `unit` · `currentWeek` 그대로 |
| 설정 전(`configured: false`) | 200 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~8 · 10~13 · 20~23 이 파일
- **2026-11-26**: 홈이 주간 계획 경로를 같이 읽음(계약 변경 없음)
- **2026-11-19**: F003 v2 순서 3 구현과 FR 대조 정리. `/indicators` · `/kimchi-premium` · `track-record` 호출은 두지 않음
- **2026-09-21**: 월 합계 호출과 설정 오류 전달 추가(D9 · B20)
