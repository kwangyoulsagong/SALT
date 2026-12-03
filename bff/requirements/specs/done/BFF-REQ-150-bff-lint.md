---
id: BFF-REQ-150
feature: F000
area: bff
kind: NFR
title: "BFF > 공통 > 린트 구조 정의"
priority: medium
labels: [구조 정의, 공통]
created: 2026-12-03
revised: 2026-12-03
---

## Summary

BFF의 린트 구조를 정의한다.

`npm run lint` 한 번으로 BFF 소스 전체를 검사하고, 쓰지 않는 코드, 값을 돌려주는 분기와 돌려주지 않는 분기가 섞인 함수, 컨트롤러와 라우터의 서버 직접 호출, 금액 기본값 `0`을 막는다. 위반이 하나라도 있으면 실패한다.

---

## Requirements

### 명령

- `npm run lint`는 `src` 아래 모든 TypeScript 파일을 검사하고, 경고와 오류를 가리지 않고 하나라도 있으면 실패한다.
- 설정은 서버와 같은 ESLint 9 평면 설정이다. 스타일 규칙은 넣지 않는다.
- 쓰지 않는 예외 끄기 주석도 위반으로 센다. 고친 뒤 남은 주석이 쌓이지 않는다.
- 영역 검증의 BFF 줄은 `npm run build` · `npm run lint` · `npm test`다.

### 막는 것

| 규칙 | 막는 것 | 예외 |
|---|---|---|
| 쓰지 않는 코드 | 읽지 않는 변수, 뒤에 쓰는 인자가 없는 안 쓰는 인자 | 이름이 `_`로 시작하면 쓰지 않아도 된다 |
| 분기 반환 | 어떤 분기는 값을 돌려주고 어떤 분기는 돌려주지 않는 함수 | 없음 |
| 서버 직접 호출 | 컨트롤러와 라우터가 서버 호출 모듈이나 `axios`를 가져오는 것 | 테스트 파일 |
| 금액 기본값 | 이름이 `Krw` · `Amount` · `Pnl`로 끝나는 값을 `?? 0` · `\|\| 0`으로 채우는 것 | 개수 · 일수 · 주 수 같은 금액이 아닌 값 |

- 요청 처리 함수는 값을 돌려주지 않는다. 응답을 보낸 뒤 끝내야 하면 응답을 보내고 `return;`으로 끝낸다.
- 금액을 모르면 `null`을 준다(BFF-REQ-149). 지금 화면 계약이 숫자라 바로 못 바꾼 8곳은 이유와 함께 그 줄에서만 규칙을 끄고, 고치는 일은 BFF-REQ-151이 맡는다.

### 처음 켤 때 정리한 것

2026-12-03 기준 47건(17파일)과 린트가 새로 찾은 32건이다. 응답 모양과 상태 코드는 바뀌지 않는다.

| 종류 | 건수 | 정리 |
|---|---|---|
| 값을 돌려주는 분기와 아닌 분기가 섞인 요청 처리 함수 | 44 + 17 | 응답을 보내는 문장의 `return`을 빼고, 일찍 끝내는 자리는 응답 뒤 `return;` |
| 읽지 않는 인자 | 3 | 이름 앞에 `_` |
| 테스트의 `return assert.fail(...)` | 2 | `return` 뺌 |
| 컨트롤러 · 라우터의 서버 직접 호출 | 3파일 | 로그인 시장 개요 · 코인 한 종목 화면 · 수익 추이 · 그대로 넘기는 경로를 서비스로 옮김 |
| 금액 기본값 `0` | 8 | 그 줄만 규칙을 끄고 BFF-REQ-151 |

---

## Changelog

- **2026-12-03**: done 검사가 이 스펙 `구현:` 줄에 적은 파일을 이 REQ 로 센다(검사 `scripts/check-done.mjs`, F000-done-guardrails). 반환만 맞춘 파일의 주인 REQ 16개 문서는 고치지 않는다
- **2026-12-03**: 구현 · done. 정리 뒤 위반 0. 검증 `bff/requirements/reports/checklists/BFF-REQ-150.md`
- 구현: 린트 `bff/eslint.config.mjs` · `package.json` `lint`. 서버 호출을 옮김 `rest/controllers/market-screen.controller.ts` · `rest/controllers/portfolio.controller.ts` · `rest/routes/proxy.routes.ts` → `rest/controllers/proxy.controller.ts` · `services/proxy.service.ts` · `services/market-overview.service.ts` · `services/app-portfolio.service.ts`. 금액 예외 주석 `services/plan.viewmodel.ts` 7 · `services/behavior-mirror.viewmodel.ts` 1
- 구현: 반환 정리 `rest/controllers/ai-coach.controller.ts` · `rest/controllers/behavior-coach.controller.ts` · `rest/controllers/behavior-mirror.controller.ts` · `rest/controllers/coach-conversation.controller.ts` · `rest/controllers/coach.controller.ts` · `rest/controllers/judgment-scoreboard.controller.ts` · `rest/controllers/kr-stock.controller.ts` · `rest/controllers/news.controller.ts` · `rest/controllers/plan.controller.ts` · `rest/controllers/profit-plan.controller.ts` · `rest/controllers/search.controller.ts` · `rest/controllers/signal-performance.controller.ts` · `rest/controllers/target-weight.controller.ts` · `rest/controllers/trade-preflight.controller.ts` · `rest/controllers/trade-risk.controller.ts` · `websocket/handlers/crypto.handler.ts` · `websocket/server.ts` · `services/__tests__/coach-report.viewmodel.test.ts`. 안 쓰는 인자 `config/logger.ts` · `rest/middleware/auth.middleware.ts` · `rest/routes/health.routes.ts`
- **2026-12-03**: 새로 씀. BFF-REQ-149 검증 중 BFF에 린트 명령도 도구도 없는 것을 확인
