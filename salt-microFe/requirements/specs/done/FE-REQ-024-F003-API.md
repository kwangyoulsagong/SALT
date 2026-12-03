---
id: FE-REQ-024
feature: F003
area: fe
kind: API
title: "투자 > 적립 > 이번 주 계획 API 연동 정의"
priority: high
labels: [API 연동, 투자, fe, api, bff, plan]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

적립 화면의 이번 주 계획 조회 API 연동을 정의한다.

`/plan` 에 들어오면 이번 주 금액, 자산별 근거, 과거 성적, 빗나간 때, 김프, 연속 적립 수를 응답 하나로 받아 그린다.

---

## API Specs

### 이번 주 계획

- 이번 주 적립 계획을 한 번에 준다.

`GET /api/app/plan/weekly`

#### Response — 200

```json
{
  "success": true,
  "data": {
    "weekOf": "2026-11-30",
    "configured": true,
    "totalKrw": 250000,
    "items": [{ "asset": "btc", "weeklyBaseKrw": 125000, "multiplier": 1, "amountKrw": 125000, "status": "planned", "fixed": true, "reasonCode": "gate_not_passed", "renderable": true, "blockedReason": null }],
    "kimchiPremium": { "premiumPct": 1.2, "costKrwOnPlan": 1500, "level": "normal", "asOf": "2026-11-30T00:00:00Z" },
    "streak": { "weeks": 3, "cumulativeKrw": 750000, "skippedLast12": 1, "plannedLast12": 12 },
    "degraded": false,
    "degradedReasons": []
  }
}
```

| 필드 | 설명 |
|---|---|
| `weekOf` | 한국 시간 월요일 |
| `configured` | `false` 면 월 적립액을 정하기 전이다 |
| `totalKrw` | 이번 주 합. 설정 전이면 `null` |
| `items[].asset` | `btc`, `kospi` |
| `items[].logoUrl` | 자산 아이콘. 없으면 `null` |
| `items[].weeklyBaseKrw`, `amountKrw` | 1,000원 단위 서버 값. 설정 전이면 `null` |
| `items[].multiplier` | 적용한 배수. `0` 도 정상 값 |
| `items[].status` | `planned`, `executed`, `skipped`, `null` |
| `items[].executedKrw` | 실제로 적은 금액 |
| `items[].fixed` | `false` 면 예측이 나오면 바뀔 수 있다 |
| `items[].reasonCode` | `band_applied`, `gate_not_passed`, `band_pending`, `band_unavailable` |
| `items[].basis` | 지표 값, 백분위, 추정 여부, 밴드 표, 묵은 날 수 |
| `items[].trackRecord` | 정액 대비 초과, 90% 구간, 해마다 수, 검산 기간 |
| `items[].failureCases` | 전체 수와 큰 사례 목록 |
| `items[].renderable`, `blockedReason` | 근거, 성적, 빗나간 때가 모두 있을 때만 `true` |
| `kimchiPremium` | 없거나 오래되면 `null` |
| `streak` | 연속 주, 누적 금액, 최근 12주 미실행 수 |

#### Error

| 코드 | 경우 |
|---|---|
| `401` | 로그인 세션 없음 |

---

## API Integration

### 1. 요청 조건

| 위치 | 내용 |
|---|---|
| 호출 | 브라우저에서 부른다. 인증은 HttpOnly 쿠키이고 화면 코드는 토큰을 읽지 않는다 |
| 대상 | BFF 만 부른다 |
| 캐시 | BFF 응답은 `Cache-Control: no-store` |
| 시점 | 로그인했을 때만 |
| 신선 시간 | 60초 |
| 재시도 | 다시 시도할 수 있는 실패만 1번. 4xx 는 다시 부르지 않는다 |

### 2. 응답 → 화면 매핑

| 응답 | 화면 |
|---|---|
| `configured: false` | `월 적립액을 정하면 이번 주 금액이 나와요` 와 월 적립액 입력, 예시 모양 |
| `totalKrw` | `이번 주 적립` 큰 금액 |
| `fixed: false` | `잠정 — 이번 주 예측이 나오면 바뀔 수 있어요` |
| `multiplier: 0` | `이번 주 신규 적립 계획 없음` |
| `renderable: false` | `밴드 카드를 보이지 않아요` 안내. 금액은 그대로 그린다 |
| `kimchiPremium: null` | 정상. 김프 안내 없이 그린다 |

- 금액과 배수는 서버 값을 그대로 쓴다. 화면에서 더하거나 반올림하지 않는다.

### 3. Empty / Error

| 상태 | 화면 |
|---|---|
| 로그아웃 | 로그인 안내 덮개 |
| 로딩 | `이번 주 계획을 불러오는 중이에요` |
| 실패 | `이번 주 계획을 불러오지 못했어요` + `다시 불러오기` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~7, 9~11, 20~22, 24 이 파일. FR-8, 15, 23 FE-REQ-024-02. FR-12, 13 FE-REQ-024-03. FR-14 FE-REQ-024-04
- **2026-11-19**: v2 구현에 맞춰 계약 정리 (`BFF-REQ-019`~`022`, `FE-REQ-022`, `FE-REQ-023`, `FE-REQ-025`). zod 파싱은 `RN-REQ-018` 로 옮김
- **2026-10-29**: 전수 조사 정정 (뷰모델 타입 공유는 `FE-REQ-012` FR-50)
- **2026-10-28**: `ChartPeriod` enum 추가
- **2026-09-21**: 설정 저장을 PATCH 로, 월 합계 추가 (`BFF-REQ-020`, `BFF-REQ-021`, `ADR-002`)
