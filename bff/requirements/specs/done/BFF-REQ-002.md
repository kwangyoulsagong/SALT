---
id: BFF-REQ-002
title: Investment Coach BFF > 외부 주문 전 체크 API 정의 · 연동
priority: high
labels: [API 연동, API 정의, 계약 정의]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

외부 주문 전 확인 화면이 쓰는 checklist view model(`/api/app/trade-preflight`)을 정의한다.

SALT는 주문을 실행하지 않는다. 손절가 · 손익비 · 비중 · 데이터 최신성을 점검한다.

## API Specs

### 주문 전 체크

```
POST /api/app/trade-preflight
```

- body는 서버 `/trade-preflight`로 그대로 전달한다(`SRV-REQ-002`).

| 필드 | 설명 |
|---|---|
| `symbol` · `assetType` · `mode` | `assetType`은 `SRV-REQ-025` FR-66 · `BFF-REQ-024` |
| `orderExecution` | `false` |
| `calculation` · `portfolioImpact` · `warnings` · `dataFreshness` | 서버 값 |
| `checklist[]` | 서버 항목 + `severity`: `passed`면 `ok`, 아니면 `warning` |

## API Integration

### 1. 요청 조건

- 인증 토큰 전달.

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 서버 오류 | 공통 error middleware로 전달 |

### 3. 검증

- 주문 실행 성공 · 실패 상태가 없다.

## Changelog

- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 이전 구현 위치: `bff/src/rest/routes/trade-preflight.routes.ts`, `bff/src/rest/controllers/trade-preflight.controller.ts`, `bff/src/services/app-trade-preflight.service.ts`
- **2026-10-29**: 뷰모델에 `assetType` 추가. 웹 주문 전 체크 화면이 처음 소비(F004 슬라이스 16)
