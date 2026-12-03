---
id: FE-REQ-336
split_from: FE-REQ-028
feature: F004
area: fe
kind: API
title: "투자 > 종목 > 코치 패널 조회 API 연동 정의"
priority: critical
labels: [API 연동, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

종목 코치 패널의 API 연동을 정의한다.

고른 종목의 판단, 성적, 해설, 점검을 브라우저에서 받아 미리보기와 상세에 보여 준다.

---

## API Specs

### 종목 판단 조회

`GET /api/app/ai-coach/detail?symbol={symbol}`

### 한 장 패널 조회

- 시나리오, 점검, 원인, 회사 사정, 성적, 해설, 내 기준을 한 번에 준다.

`GET /api/app/ai-coach/panel?symbol={symbol}`

| Query Parameter | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | Y | 종목 |

Response — 200: 영역마다 `tier`(`now`\|`usual`\|`longer`\|`defect`)와 `status`(`ok`\|`fallback`\|`degraded`)가 있다.

Error

| 코드 | 경우 |
|---|---|
| 502 | 패널 머리를 만들 수 없음 |

### 사기 전 · 팔기 전 점검

`GET /api/app/ai-coach/check?symbol={symbol}&side={buy|sell}`

### 지난 날 해설

`GET /api/app/ai-coach/explanation/history?symbol={symbol}&mode={scalp|long_term}`

---

## API Integration

### 1. 요청 조건

| 항목 | 값 |
|---|---|
| 호출 위치 | 브라우저 |
| 패널 | 로그인한 사람만. 로그아웃은 로그인 안내 유리막 |
| `mode` | 판단 · 패널 조회에 싣지 않는다 |
| 미리보기 | 마우스를 80ms 올린 종목 |

### 2. 응답 → 화면 매핑

| 응답 | 화면 |
|---|---|
| 한 영역 `degraded` | 그 영역만 실패 표시, 200 유지 |
| 두 모드 판단 | 기간 탭에 맞는 모드를 보인다 |

### 3. 조회 동작

| 조회 | 조회 키 | 유지 | 다시 시도 |
|---|---|---|---|
| 판단 | `["coach","symbol",symbol]` | 30초 | 1회 |
| 패널 | `["coach","panel",symbol]` | 60초 | 1회 |
| 점검 | `["coach","trade-check",symbol,side]` | 60초 | - |
| 지난 날 해설 | 종목 · 모드별 | 5분 | - |

| 항목 | 동작 |
|---|---|
| 기간 탭 전환 | 주소 `?horizon=`만 바꾼다. 요청 0건 |
| 관심 추가 · 해제 | 관심 종목과 검색만 다시 불러온다. 코치 조회는 건드리지 않는다 |
| 종목이 바뀜 | 이전 요청을 취소한다 |

### 4. Empty / Error

| 상황 | 동작 |
|---|---|
| 조회 실패 | 그 영역만 오류 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 투자 화면 오른쪽 미리보기 | 패널 |
| 종목 상세 (코인 · 국내) | 패널, 시나리오 |

### 6. 검증

- 모드 전환에 네트워크 요청이 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 · FR-61~65 · FR-80~85 · FR-88
