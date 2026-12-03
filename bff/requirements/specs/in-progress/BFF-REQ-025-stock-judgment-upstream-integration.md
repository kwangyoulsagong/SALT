---
id: BFF-REQ-025
feature: F004
area: bff
kind: UPSTREAM
title: "투자 > 코치 > 종목 판단 서버 호출 API 연동"
priority: critical
labels: [API 연동, bff, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

종목 판단, 패널, 점검, 해설을 위해 BFF가 서버를 부르는 방법을 정의한다.

---

## API Specs

### 서버 호출

- BFF가 부르는 서버 경로다.

**Request Body**

| 서버 | 최대 대기 | 다시 시도 |
|---|---|---|
| `GET /ai-coach?symbol&mode` | 300ms | 한 번 |
| `GET /market-intelligence/:symbol/news?limit=3` | 300ms | 한 번 |
| `GET /coach/panel?symbol=` | 400ms | 한 번 |
| `GET /coach/check?symbol&side` | 200ms | 한 번 |
| `GET /ai-coach/explanation/history` | 400ms | 한 번 |
| `GET /coach/explain/stream` | 30초 무응답 | 안 함 |

**Response — 200**

서버 값을 확인해 옮긴다.

---

## API Integration

### 1. 요청 조건

- 토큰을 그대로 전달하고 해석하지 않는다.
- `mode`가 없으면 서버에 보내지 않는다. 판단과 뉴스는 병렬로 부른다.

### 2. 응답 → 화면 매핑

| 상황 | 결과 |
|---|---|
| 모드에 `caveats`가 없거나 배열이 아니거나 항목에 `reason`이 없음 | 그 모드는 `null` |
| 결함 꼬리표 없이 실패 사례가 빔 | 그 모드는 `null` |
| `confidence` | 읽지 않는다 |

### 3. 조회 동작

- 점수, 판정, 금액을 계산하지 않고 AI를 부르지 않으며 주문을 중계하지 않는다.

### 4. Empty / Error

| 상황 | 결과 |
|---|---|
| 서버 4xx(429 포함) | 코드와 `Retry-After` 그대로 |
| 패널 머리나 점검 모양이 깨짐 | 502 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| AI 코치 패널 | 판단, 점검, 해설 |

### 6. 검증

- 요청과 응답 본문은 로그에 남기지 않는다.

---

## Changelog

- **2026-12-03**: BFF 린트(BFF-REQ-150)로 그대로 넘기는 경로(처리 함수를 컨트롤러로, 서버 호출을 서비스로 옮김) 요청 처리 함수의 반환을 한쪽으로 맞춤. 응답 · 상태 코드는 그대로
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6 · FR-10~12 · FR-20~23 · FR-30~35 · FR-40~43 · FR-45 · FR-46 이 파일 · FR-3~5 BFF-REQ-111 · FR-1 · FR-2 · FR-7 · FR-44 는 없어진 즉석 해설 · FR-24 이 파일들
- **2026-11-13**: 종목 패널 `GET /coach/panel` 추가
- **2026-11-11**: 즉석 해설 은퇴, 점검 `GET /coach/check` 추가
- **2026-11-02**: 시간 초과를 504 `UPSTREAM_TIMEOUT`으로
- **2026-09-23**: 재생성 1초, 리포트 800ms
- **2026-09-09**: 초판. 관련: `SRV-REQ-025` · `BFF-REQ-023` · `052` · `057`
