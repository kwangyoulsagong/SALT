---
id: FE-REQ-359
split_from: FE-REQ-032
feature: F006
area: fe
kind: API
title: "투자 > 거래 기록 API 정의 · 연동"
priority: critical
labels: [API 정의, API 연동, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

거래 목록 · 미리보기 · 쓰기 API 와 연동 방식을 정의한다.

미리보기는 입력이 바뀔 때마다 취소 가능한 조회로 부르고, 저장 · 수정 · 삭제 뒤에는 관련 값을 다시 받는다.

---

## API Specs

### 거래 목록

`GET /api/app/portfolio/transactions?page={page}`

| Response `data` 필드 | 타입 | 설명 |
|---|---|---|
| `items` | array | 최신순. `id` · `symbol` · `assetType` · `name` · `logoUrl` · `side` · `quantity` · `price` · `totalAmount` · `fee` · `transactionDate` |
| `page` · `totalPages` · `total` | number | 페이지 정보 |
| `namesDegraded` | boolean | 이름 대신 코드 |

---

### 미리보기

- 쓰지 않고 저장 전후 값을 계산한다.

`POST /api/app/portfolio/transactions/preview`

| Request Body | 타입 | 필수 | 설명 |
|---|---|---|---|
| 새 거래 | 아래 추가 본문 | O | |
| 수정 | `transactionId` + 바뀐 `quantity` · `price` · `transactionDate` | O | |

Response `data`: `{ symbol, assetType, before, after }` — `before` · `after` 는 `{ quantity, averageBuyPrice, totalInvested }`

---

### 추가

`POST /api/app/portfolio/transactions` — 201

| Request Body | 타입 | 필수 | 설명 |
|---|---|---|---|
| `assetType` | `crypto` \| `kr_stock` | O | |
| `symbol` | string | O | |
| `side` | `buy` \| `sell` | O | |
| `quantity` · `price` | number | O | |
| `transactionDate` | ISO string | X | 없으면 지금 |

---

### 수정 · 삭제

`PATCH /api/app/portfolio/transactions/:id`

`DELETE /api/app/portfolio/transactions/:id`

| Request Body(수정) | 타입 | 필수 | 설명 |
|---|---|---|---|
| `quantity` · `price` · `transactionDate` | | X | 바뀐 값만 |

| 코드 | 경우 |
|---|---|
| `PORTFOLIO_INSUFFICIENT_QUANTITY` | 보유보다 많이 팖 |
| 404 | 없는 기록 |

---

## API Integration

### 1. 요청 조건

| 항목 | 규칙 |
|---|---|
| 미리보기 | 입력이 유효할 때만, 300ms 지연, 앞 요청 취소, 재시도 0 |
| 쓰기 | 재시도 0, 미리 반영 없음 |
| `transactionDate` | 오늘 새 거래, 날짜를 안 바꾼 수정은 보내지 않는다 |

### 2. 응답 → 화면 매핑

| 응답 | 화면 |
|---|---|
| `before` · `after` | `저장하면` 전후 표 |
| `PORTFOLIO_INSUFFICIENT_QUANTITY` | 저장을 막고 과매도 문구 |

### 3. 조회 동작

| 항목 | 동작 |
|---|---|
| 목록 | `더 보기` 로 쪽을 이어 붙인다 |
| 쓰기 성공 | 포지션 묶음 · 홈 보유 요약 · 코치 보유 관련 값을 무효화한다 |

### 4. Empty / Error

| 상태 | 처리 |
|---|---|
| 거래 없음 | `아직 적은 거래가 없어요.` |
| 목록 실패 | `거래 기록을 불러오지 못했어요.` |
| 쓰기 실패 | 정해 둔 문구. 서버 원문은 보이지 않는다 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| 거래 기록 시트 | 미리보기 · 쓰기 |
| 보유 기록 관리 화면 | 목록 |

### 6. 검증

| 항목 | 기준 |
|---|---|
| 계산 | 평단 · 총액을 프론트에서 계산하지 않는다 |
| 중복 | 쓰기 요청이 한 번만 나간다 |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-032 의 FR-61~63 이 파일
  - 지금과 다른 원안: 에러 코드 `INSUFFICIENT_QUANTITY` 는 `PORTFOLIO_INSUFFICIENT_QUANTITY` · `revalidateTag` 는 쓰지 않고 쿼리 무효화
- **2026-11-18**: 포지션 2단계
