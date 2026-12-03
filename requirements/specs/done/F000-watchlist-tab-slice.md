---
id: SLICE-F000-WATCHLIST
title: 투자 > 관심 종목 탭 슬라이스
priority: high
labels: [슬라이스, 투자]
created: 2026-09-18
revised: 2026-12-03
---

## Summary

투자 화면 관심 종목 탭을 서버, BFF, 프론트로 잇는 슬라이스를 정의한다.

`/investments` 의 `관심 종목` 탭에 담아 둔 종목의 이름, 심볼, 현재가, 변동률, 자산군 배지, 별(제거)이 목록으로 보인다. 행을 고르면 오른쪽 미리보기가 그 종목으로 바뀐다.

---

## 범위

### 동작

| 항목 | 동작 |
|---|---|
| 행 선택 | 클릭과 Enter, Space. `role` 과 `tabIndex` 를 둔다 |
| 별 | 실시간 탭과 같은 상태를 본다. `aria-label` 이 있다 |
| 지연 | `priceStale: true` 면 `지연` 배지 |
| 색 | 상승 `#FF2E55`, 하락 `#1677EE` |
| 0건 | 빈 상태 문구. 더미 데이터는 없다 |
| 실시간 탭 | 5개 열, 필터 3묶음, 깜빡임 2초, `limit=100` 은 바뀌지 않는다 |

### 서버 `GET /api/investment/watchlist`

```jsonc
{ "success": true, "data": {
  "items": [{
    "id": "uuid", "assetType": "crypto", "symbol": "BTC", "name": "비트코인",
    "currentPrice": 158000000,      // number | null
    "priceChange24h": -1.23,        // number | null
    "priceUpdatedAt": "2026-09-18T02:00:00.000Z", // string | null
    "logoUrl": "https://…",         // string | null, 주식은 null
    "addedAt": "…"
  }],
  "pagination": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}}
```

- 값이 없거나 오래되면 저장된 시세로 채운다. 이 조회에서 거래소를 부르지 않는다.

### BFF `/api/app/watchlist`

```jsonc
{ "items": [{
  "id": "uuid", "assetType": "crypto", "symbol": "BTC", "name": "비트코인",
  "currentPrice": 158000000, "changeRate": -1.23,
  "priceStale": false,              // 실시간 캐시에 없으면 true, 값은 서버 것
  "logoUrl": "https://…",           // null 이면 이미지 영역을 그리지 않는다
  "priceUpdatedAt": "…"
}] }
```

| 요청 | 결과 |
|---|---|
| `GET /api/app/watchlist` | 목록. 0건이면 빈 배열 |
| `POST /api/app/watchlist` `{ assetType, symbol, name }` | 201 |
| `DELETE /api/app/watchlist/:id` | 204 |

### 제외

- 자산군 값 확장
- 뉴스 미리보기 실데이터
- 반응형과 화면 폭별 검수
- 실시간 표 행의 터치 선택

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: SRV-REQ-008 FR-30, 33, BFF-REQ-007 FR-40~43, BFF-REQ-008, FE-REQ-010 FR-1, 30~35, 60, 61, 65, FE-REQ-012 는 이 파일
- **2026-09-18**: 슬라이스 작성, 수용 기준 13건 로컬 전체 구동으로 통과
