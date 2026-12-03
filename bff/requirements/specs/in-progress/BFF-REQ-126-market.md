---
id: BFF-REQ-126
split_from: BFF-REQ-046
feature: F015
area: bff
kind: API
title: "공통 > 홈 > 시장 영역 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 공통]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

홈 시장 영역 API를 정의한다.

국내 지수 둘, 코인 둘, 국내 증시 일정 셋을 내려준다.

---

## API Specs

### GET /api/app/home/market

#### Response — 200

```json
{ "items": [{ "symbol": "BTC", "name": "비트코인", "kind": "coin", "logoUrl": null, "currentPrice": 95000000, "changeRate": 1.2, "sparkline": null, "href": "/investments/BTC" }], "events": [{ "kind": "kr_cpi", "eventAt": "...", "daysUntil": 3 }], "degraded": false }
```

| 필드 | 설명 |
|---|---|
| `items[].kind` | `index` · `coin`. 지수는 `logoUrl`, `href`가 `null` |
| `events[].kind` | `kr_bok_rate` · `kr_cpi` · `kr_trade` · `kr_quad_expiry` |
| `degraded` | 국내나 코인 중 못 받은 것이 있음 |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 토큰이 없거나 거절 |

---

## API Integration

### 1. 요청 조건

- 국내 시장 요약과 코인 시장 요약을 동시에 읽는다.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 한쪽 실패 | 받은 것만 담고 200, `degraded: true` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 · 9 · 12 · 13 BFF-REQ-046 · FR-5 BFF-REQ-125 · FR-14 BFF-REQ-126 · FR-6 BFF-REQ-127 · FR-8 BFF-REQ-128 · FR-7 BFF-REQ-129 · FR-10 · 11 BFF-REQ-130
- **2026-11-26**: 홈 시장 영역 추가, 내 데이터 서비스에 `portfolio` 추가
- **2026-11-20**: 카드 미리보기, 빈 카드 첫 행동, 최근 기록, 다가오는 일 추가
- **2026-11-13**: 개인정보 화면과 사용 기록 API 추가
- **2026-11-12**: 내보내기와 계정 삭제 구현, 지워지는 범위를 BFF가 줌
- **2026-11-06**: 알림 설정, 홈 배치, 처음 시작 설정 구현. 옛 3단계 온보딩 410
- **2026-11-04**: 가계부 카드 추가
- **2026-11-02**: 홈을 카드 배열로 바꾸고 옛 홈 블록 응답 삭제
- 관련 문서: `FEATURE-015`, `ADR-005`, `FE-REQ-055`, `FE-REQ-048`, `SRV-REQ-045`, `SRV-REQ-048`, `BFF-REQ-027`, `BFF-REQ-045`
