---
id: BFF-REQ-036
feature: F000
area: bff
kind: CHORE
title: "공통 > BFF 정리 > 오류 · 동면 경로 기능 정의"
priority: medium
labels: [기능 정의, bff, error-handling, dormant]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

서버 오류를 화면에 옮기는 방식, 닫아 둔 API, 거래소 연결 시점을 정의한다.

새 API는 없고 성공 응답의 모양도 바뀌지 않는다.

## Feature Description

### 서버 오류 (FR-1 · FR-2 · FR-3)

| 상황 | 결과 |
|---|---|
| 서버가 4xx로 거절 | 상태, `code`, `message`, `errors`, `Retry-After`를 그대로 돌려준다 |
| 서버 5xx | 500 |
| 뉴스·초대 대신 부르기(proxy) | 기본 10초까지 기다린다 |

- 오류 변환은 공통 오류 처리 한 곳에서만 한다.

### 닫아 둔 API (FR-4)

| 경로 | 응답 |
|---|---|
| `/api/app/feed` · `/api/missions` · `/api/users/points` · `/api/users/achievements` · `/api/dashboard` · `/api/users/dashboard` | 410 `ENDPOINT_DORMANT`, `revivable: true` |

- 호출 기록은 경로마다 한 번만 남긴다.
- 다시 열 수 있게 코드는 남겨 둔다.
- 새 API로 바뀐 경로는 따로 410 `ENDPOINT_RETIRED`와 대체 경로(`replacement`)를 준다.

### 거래소 연결 (FR-6)

- 업비트 연결은 첫 구독 때 연다. 닫은 뒤에는 다시 붙지 않는다.

### 규칙 문서 (FR-5)

- 오류 보존 위치, 구독 방식, 동면 경로를 코드와 같게 적는다.

## Changelog

- 관련 문서: `BFF-REQ-007` A절 · `BFF-REQ-008` FR-11
- 구현: `rest/middleware/gone.middleware.ts`(`DORMANT_PATHS` · `RETIRED_PATHS`) · `utils/error.util.ts` · `services/upbit-ws.service.ts` · `backend-integration.md` · `websocket-worker.md` · `performance-bff.md` · `bff-architecture.md`
  - 이전: 컨트롤러 8곳이 `error.response` 를 각자 처리, 토큰 만료 401 이 500, proxy 타임아웃 30s, Upbit 소켓을 생성자에서 연결
  - 남긴 것: 5xx 의 502/504 구분, `app-home.service` 동면 소스(`BFF-REQ-007` B절), `getMarketSymbol` 직접 호출, WebSocket 가격 속도 제한
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-09-22**: 신설 · 구현. 같은 날 FR-6(Upbit 지연 연결) 추가 — 범위 밖으로 적었다가 REST 동작 변화 0 을 확인하고 들였다
