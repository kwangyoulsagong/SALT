---
id: BFF-REQ-002
title: "Investment Coach BFF > 외부 주문 전 체크 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 계약 정의]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

외부 앱에서 주문하기 전에 확인하는 점검 목록의 API를 정의한다.

보내려는 종목과 가격, 손절가를 보내면 계산 결과, 비중 영향, 항목별 통과 여부(`ok` · `warning`)를 돌려준다. 주문은 실행하지 않는다.

---

## API Specs

### POST /api/app/trade-preflight

- 주문 전 계산 결과를 받는다. 로그인이 필요하다.

**Request Body**

받은 본문을 그대로 서버 `/trade-preflight`에 전달한다(`SRV-REQ-002`).

**Response — 200**

```json
{
  "success": true,
  "data": {
    "symbol": "BTC",
    "assetType": "crypto",
    "mode": "scalp",
    "orderExecution": false,
    "calculation": {},
    "portfolioImpact": {},
    "checklist": [{ "passed": false, "severity": "warning" }],
    "warnings": [],
    "dataFreshness": {}
  }
}
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `symbol` · `assetType` · `mode` | string | 서버 값 |
| `orderExecution` | boolean | 항상 `false` |
| `calculation` · `portfolioImpact` · `warnings` · `dataFreshness` | object · array | 서버 값 그대로 |
| `checklist[]` | array | 서버 항목에 `severity`를 더한다. `passed`가 참이면 `ok`, 아니면 `warning` |

**Error**

| 코드 | 경우 |
|---|---|
| 401 | 토큰 없음 |
| 4xx | 서버의 거절 그대로 |

---

## API Integration

### 1. 요청 조건

- 토큰을 서버에 그대로 전달한다.

### 2. 응답 → 화면 매핑

| 서버 | 화면 |
|---|---|
| `checklist[].passed` | `checklist[].severity` |
| `assetType` | 비중 분모 이름을 고른다(`보유 코인` · `보유 국내 주식`) |

### 3. 조회 동작

- 다시 시도하지 않는다.

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 서버 오류 | 공통 오류 처리로 넘긴다 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 주문 전 체크 화면 | 웹(F004)에서 읽는다 |

### 6. 검증

- 응답에 주문 성공이나 실패를 뜻하는 값이 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 원문에 FR 번호 없음. 이 파일
- **2026-10-29**: 응답에 `assetType` 추가. 웹 주문 전 체크 화면이 처음 소비(F004 슬라이스 16)
- **2026-05-25**: 초판
