# SALT BFF Claude 하네스

`bff/**` Backend For Frontend 작업에 적용한다. `salt-microFe/**`, `salt-server/**`는 사용자가 프론트 연동 또는 백엔드 API 계약 변경을 명시하지 않으면 수정하지 않는다.

## 프로젝트 개요

- 런타임: Node.js + TypeScript strict
- 프레임워크: Express 5
- REST API: `src/rest/**`, 기본 포트 4001
- WebSocket: `src/websocket/**`, 기본 포트 4002
- Worker: `src/workers/**`, 실시간 가격 구독/DB 업데이트
- 외부 연동: Upbit WebSocket, `BACKEND_API_URL`의 SALT backend
- 설정/로그: `src/config/env.ts`, `src/config/logger.ts`

## 명령어

```bash
npm run dev
npm run dev:rest
npm run dev:ws
npm run dev:worker
npm run build
npm run lint      # BFF-REQ-150 — 위반이 하나라도 있으면 실패
npm test
npm run start:rest
npm run start:ws
npm run start:worker
```

> **상시 프로세스는 launchd 다(2026-11-02, `OPS-002`).** REST 4001 · WS 4002 · 시세 워커는 `ops/salt.sh` 가 등록한
> `com.salt.bff-*` 로 떠 있다 — `npm run dev` 를 그대로 치면 포트가 겹친다. 코드를 바꾸면 `ops/salt.sh restart bff-rest`(ws · worker),
> 새 코드를 따로 보려면 `REST_PORT=4011 npx tsx src/rest/server.ts`. 상태는 `ops/salt.sh status`.

## 구조 원칙

- BFF 작업은 `bff/**` 범위에서 수행한다.
- BFF 요구사항과 API spec은 `bff/requirements/specs/{to-do,in-progress,done}/`에서 관리하고, 검증/회고/학습 리포트는 `bff/requirements/reports/`에 둔다.
- 검색은 `node_modules`, `dist`, `.git`을 제외하고 필요한 하위만 본다.
- REST는 `src/rest/routes`, `src/rest/controllers`, `src/services` 책임을 분리한다.
- 라우터는 path와 middleware 연결만 담당한다.
- 컨트롤러는 요청 파싱, 서비스 호출, 응답 변환만 담당한다.
- 서비스는 backend API aggregation, view model 구성, 외부 API 호출을 담당한다.
- WebSocket 연결/세션 관리는 `src/websocket/managers`, 메시지 처리는 `src/websocket/handlers`에 둔다.
- worker는 직접 실행될 때만 주기 작업을 시작한다. import side effect로 interval, socket, shutdown hook이 중복 생성되지 않게 한다.
- **BFF는 프록시가 아니라 화면 계약의 소유자다.** 응답 shape 변경 시 `salt-microFe/**` 영향 여부를 확인한다.
- **금액을 계산하지 않는다.** 계산은 서버가 한다. BFF에 금액을 바꾸는 `if`가 생기면 서버 계약이 부족하다는 신호다.
- 조합 응답은 **`Promise.allSettled`** 를 쓴다. 블록별 `status`와 `degradedBlocks[]`를 준다.
- 웹은 **블록별 엔드포인트**, 모바일은 **집계 1콜**. 두 형태를 같은 서비스 함수에서 만든다.
- Backend 호출 path/request/response 변경 시 `salt-server/**` 계약 영향 여부를 확인한다.

## 규칙 인덱스

### 아키텍처
- `.claude/rules/bff-architecture.md` — 레이어 경계 · **뷰모델 소유권** · 부분 실패 격리 · 웹(블록별)/모바일(1콜) 이원 계약
- `.claude/rules/streaming-sse.md` — 코치 대화 SSE 계약 · 취소 전파 · 재연결 멱등

### 성능
- `.claude/rules/performance-bff.md` — 예산 · 병렬화 · 타임아웃 · WS/SSE

### 관례
- `.claude/rules/rest-contract.md` — REST route/controller/service/응답 계약
- `.claude/rules/backend-integration.md` — backend API 프록시/aggregation 규칙
- `.claude/rules/websocket-worker.md` — WebSocket, Upbit, worker 실행 규칙
- `.claude/rules/config-security.md` — env, CORS, 로그, 비밀값 규칙
- `.claude/rules/validation.md` — 타입/빌드/런타임 검증

## 스킬

`.claude/skills/` 하위 6종을 사용한다.

- `plan` — 요구사항 분석 + BFF 구현 계획
- `orchestrate` — 계획 실행
- `validate` — 타입/빌드/REST/WS/worker 검증
- `deliver` — 변경 요약/문서/커밋 준비
- `retrospect` — 회고/기술부채 정리
- `pipeline` — 위 5단계 순차 실행

작업 전 관련 rule을 먼저 읽고, 변경 후 가능한 검증 명령을 실행한다.
