---
id: BFF-REQ-099
split_from: BFF-REQ-008
feature: F000
area: bff
kind: API
title: "공통 > 보유 요약 > API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

보유 요약 API를 정의한다.

보유 종목의 평가금과 수익률, 합계, 환율 기준을 내려주고 종목 이름과 로고는 BFF가 붙인다.

---

## API Specs

### GET /api/app/portfolio/summary

#### Response — 200

```json
{ "items": [{ "symbol": "BTC", "name": "비트코인", "logoUrl": null, "assetType": "crypto", "currentValue": 1200000, "profitRate": 4.2 }], "totalKrw": 1200000, "fxRateUsed": null, "fxBasisCode": "current_rate", "namesDegraded": false }
```

| 필드 | 설명 |
|---|---|
| `items[].currentValue` · `profitRate` | 서버 값 |
| `totalKrw` | 서버 합계. 서버가 주지 않으면 `null`이고 화면은 `-`를 보여 준다 (BFF-REQ-149) |
| `fxRateUsed` · `fxBasisCode` | 서버 값. 없으면 `null` |
| `namesDegraded` | 이름 일부를 못 붙였다 |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 토큰이 없다 |

---

## API Integration

### 1. 요청 조건

| 서버 호출 | 용도 |
|---|---|
| `GET /portfolio/summary` | 금액 |
| 시세 목록 100건 | 코인 이름과 로고 |
| `GET /market/kr/assets?codes=` | 국내 주식 보유가 있을 때만. 800ms |

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 이름 조회 실패 | 종목 코드를 이름으로 쓰고 `namesDegraded: true`. 금액은 그대로 |
| 요약 조회 실패 | 응답 전체 실패 |

---

## Changelog

- **2026-12-03**: 서버가 합계를 주지 않을 때 `0` 대신 `null`을 내려줌 (BFF-REQ-149)
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-9 · 10 BFF-REQ-008 · FR-4 · 5 · 15~17 BFF-REQ-097 · FR-6 · 19 · 20 BFF-REQ-098 · FR-7 · 8 BFF-REQ-099 · FR-18 BFF-REQ-100 · FR-1~3 BFF-REQ-101 · FR-12 BFF-REQ-102. FR-11은 BFF-REQ-072, FR-21(목표 진행률)은 저축 API로 바뀜
- **2026-11-12**: 종목 뉴스의 서버 경로를 측정 태그가 붙는 경로로 바꿈
- **2026-11-06**: `GET /api/app/onboarding/status` 은퇴 (`BFF-REQ-046` FR-6)
- **2026-10-30**: 검색, 409 `TRACKED_ASSET_LIMIT`, 차트 `week` 추가
- **2026-10-28**: 알림 계약 구현
- **2026-09-22**: 닫은 경로 410
- **2026-09-21**: 검색, 북마크, 추적 상한 추가. 알림 1종 (`ADR-002`)
- **2026-09-18**: 관심 종목, 뉴스, 보유 요약, 초대 구현
