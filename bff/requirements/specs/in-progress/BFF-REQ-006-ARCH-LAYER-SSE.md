---
id: BFF-REQ-006
area: bff
kind: ARCH
title: "공통 > BFF 계층 · 스트리밍 구조 정의"
priority: critical
labels: [구조 정의, architecture, sse, streaming, viewmodel]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

BFF를 단순 중계가 아니라 화면이 받는 데이터의 모양을 책임지는 곳으로 정의한다. 대화와 해설을 흘려보내는 스트리밍(SSE) 규칙도 여기서 정한다.

홈은 도메인별 요약 카드로 조립한다(`BFF-REQ-046`).

## Requirements

### 계층 (FR-1~5)

- 라우터는 경로와 미들웨어 연결만 한다.
- 컨트롤러는 요청을 읽고 서비스를 한 번 부르고 응답으로 바꾼다.
- 화면용 데이터는 서비스가 만든다. 타입은 화면과 같은 정의를 쓴다.
- 금액을 계산하지 않고 데이터베이스를 두지 않는다.

### 나눠서 실패하기 (FR-10~15)

- 여러 서버 값을 모을 때는 하나가 실패해도 나머지를 보여준다(`allSettled`).
- 실패한 영역은 상태로 알리고, 금액은 0이 아니라 `null`이다.
- 서버가 보낸 불완전 표시(`degraded`, `degradedReasons`, `reconciliation`)는 지우지 않는다.
- 서버 호출마다 최대 대기 시간을 둔다.
- 다시 시도는 조회만 한 번까지 한다.

### 스트리밍 (FR-30~38)

- 대화는 질문을 보낸 뒤 답변 스트림을 따로 연다.
- 추천 카드는 완성된 것을 한 번에 보낸다.
- 화면이 연결을 끊으면 서버 요청도 끊는다.
- 압축과 중간 버퍼링을 끄고 15초마다 `ping`을 보낸다.
- 다시 연결해도 같은 답을 새로 만들지 않는다.
- 동시 스트림 수에 상한을 둔다. 질문과 답변 원문은 로그에 남기지 않는다.

### 닫은 경로 (FR-40~44)

- 쓰지 않는 API는 410으로 답한다.
- 알림은 알림 서비스의 것을 옮긴다.
- 회원 가입 경로는 없다. 계정은 초대 코드로만 만든다.
- 차트 기간 값은 `minute` · `day` · `week`다.

### SSE를 고른 이유

- 서버에서 화면으로 한 방향이면 충분하고 HTTP 위에서 동작한다.
- 시세용 WebSocket에 대화를 섞지 않는다. 시세는 일부를 놓쳐도 되지만 대화는 순서대로 한 번만 만들어야 한다.
- 주기적 조회는 글자가 흘러나오는 화면을 만들 수 없다.

### 지키는 것

- BFF가 더하는 시간은 20ms 이하다.
- 기존 API에는 필드를 더하기만 한다. 빼거나 이름을 바꾸면 화면을 함께 바꾼다.
- 응답과 AI 입력에 토큰, 거래소 키, 계좌 식별 정보를 담지 않는다.

### 남은 것 (FR-10 · FR-12)

- 알림 목록은 아직 목록과 안 읽은 수 중 하나만 실패해도 전체가 실패한다.
- 조합 서비스에서 `Promise.all`을 막는 린트 규칙이 없다.

### 해당 없음 (FR-20~24)

- 홈 블록 5개와 앱 전용 모아 부르기, 세금과 청구서 화면은 만들지 않는다.

## Changelog

- 관련 문서: `SRV-REQ-007` · `FE-REQ-008` · `BFF-REQ-007` · `BFF-REQ-027` · `BFF-REQ-046` · `streaming-sse.md` · `performance-bff.md` · `bff-architecture.md` · `ADR-002` · `ADR-012`
- 구현: `app-home.service.ts` · `gone.middleware.ts` · `chartPeriod.middleware.ts` · `proxy.routes.ts` · `app-alerts.service.ts`
  - 이전: 홈이 `Promise.all` 로 서버 응답을 그대로 담아 줬고, 홈 블록 5개(`totalAsset` · `weeklyPlan` · `coach` · `taxDeadline` · `invoice`)와 웹 블록별 · 모바일 1콜 두 계약을 계획. 알림 2종. 프론트가 `miniute` 를 보냈다
  - 후보 비교: WebSocket 확장 · SSE · 폴링 · 스트리밍 SSR
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-10-29**: 전수 조사 — ADR-002 폐기 FR(세금 블록 · 세금 알림 · 세금 zone CORS) 표시 · 이미 구현된 FR(FR-34 · 35 · 40 · 41 · 43 · 44) 기록 · to-do → in-progress
