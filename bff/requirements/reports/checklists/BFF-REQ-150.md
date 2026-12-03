# BFF-REQ-150 체크리스트 — BFF 린트

| 항목 | 결과 | 근거 |
|---|---|---|
| `npm run lint` 하나로 전체 검사 · 경고도 실패 | 충족 | `eslint . --max-warnings 0`, 정리 뒤 위반 0 |
| 서버와 같은 ESLint 9 평면 설정 | 충족 | `eslint` ^9.39.5 · `typescript-eslint` 파서(서버와 같은 판) |
| 기존 47건 정리 | 충족 | `tsc --noImplicitReturns --noUnusedLocals --noUnusedParameters` 47 → 0. 린트가 새로 찾은 분기 반환 17 · 테스트 2도 정리 |
| `return res.json(...)` · `res.json(...)` 한쪽으로 | 충족 | 값을 돌려주지 않는 쪽. TypeScript 컴파일러 API 로 문장 단위 변환(손으로 고치지 않음) |
| 동작 그대로 | 충족 | `npm test` 645 통과. 실데이터: main BFF(4001)와 이 브랜치(4011)에 같은 요청 — 게스트 12경로 · 임시 사용자 18경로의 상태 코드 · 본문 같음(시각 칸 제외, 코인 한 종목 화면은 시세가 바뀌어 다시 읽어 같음). 400 경로(잘못된 심볼 · limit · 기사 id · 기간)도 같은 문구. 임시 사용자 · 초대 코드는 지움(남은 행 0) |
| 반환을 바꾼 함수 전부(쓰기 · 400 포함) | 충족 | 반환값을 읽는 곳 0(라우터는 Express 에 넘기기만). 두 번째 임시 사용자로 바꾼 핸들러가 걸린 54경로를 main(4001)과 이 브랜치(4011)에 같이 보냄 — 같음 53, 다른 1은 `kr/session` 의 `now` 시각뿐. 쓰기(계획 · 거래 기록 201, 사이즈 계산 200, 400 거절 14)는 상태 코드와 필드 이름이 같다. 임시 사용자 행 8표 · 초대 코드 지움(남은 행 0) |
| SSE 두 핸들러의 바뀐 줄 | 충족 | 서비스만 가짜로 바꾼 일회용 스크립트(LLM · 서버 호출 0)를 main worktree 와 이 브랜치에서 같이 돌림: 해설 스트림이 열린 뒤 실패 → `sentence` 뒤 `error EXPLAIN_STREAM_FAILED` · 답 스트림이 열린 뒤 실패 → `message.error LLM_ERROR` · 동시 41번째 → 429 `COACH_STREAM_LIMIT` · 다 끊은 뒤 다시 열림. 네 응답이 글자까지 같다 |
| WebSocket 세 곳 | 충족 | 이 브랜치를 4012(박동 2초)에 띄워 main(4002)과 대조: 잘못된 구독 형식 · 봉 구독 필드 누락 오류 문구 같음, 정상 구독 뒤 `price_update` 옴. 퐁을 안 하는 연결은 3.2초 뒤 끊기고(로그 `Terminating inactive connection`) 정상 연결은 열려 있음 |
| 컨트롤러 · 라우터 서버 직접 호출 금지 | 충족 | 3파일을 서비스로 옮김. 규칙에 걸리는 import 0 |
| 금액 기본값 `0` 금지 | 충족(예외 8) | 새 위반은 막음. 기존 8곳은 화면 계약이 숫자라 그 줄만 끄고 `BFF-REQ-151` |
| 규칙이 실제로 잡는가(변이) | 5/5 | 일부러 어긴 임시 파일 하나: 서버 호출 모듈 · `axios` import · 안 쓰는 변수 · 섞인 반환 · `totalKrw: x ?? 0` 모두 걸림, `count: x ?? 0` 은 안 걸림. 파일은 지움 |
| 영역 검증 | 통과 | `npm run build` · `npm run lint` · `npm test` 645 |
| done-checklist 3절 6번 BFF 줄 | 충족 | `npm run build` · `lint` · `test` |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 금액 기본값 `0` 8곳 | 화면 계약(숫자 → 숫자 또는 `null`) 변경이 프론트까지 간다 | `BFF-REQ-151` |

## done 검사 주인 REQ

| 항목 | 결과 | 근거 |
|---|---|---|
| 반환만 맞춘 파일의 주인 | 이 REQ | 스펙 `구현:` 줄에 경로를 적고 done 검사가 그것을 센다(`requirements/reports/checklists/F000-done-guardrails.md` 변이 3 · 지난 커밋 5곳 대조). 다른 REQ 16개 문서는 main 그대로 |
