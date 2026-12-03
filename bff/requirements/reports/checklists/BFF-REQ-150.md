# BFF-REQ-150 체크리스트 — BFF 린트

| 항목 | 결과 | 근거 |
|---|---|---|
| `npm run lint` 하나로 전체 검사 · 경고도 실패 | 충족 | `eslint . --max-warnings 0`, 정리 뒤 위반 0 |
| 서버와 같은 ESLint 9 평면 설정 | 충족 | `eslint` ^9.39.5 · `typescript-eslint` 파서(서버와 같은 판) |
| 기존 47건 정리 | 충족 | `tsc --noImplicitReturns --noUnusedLocals --noUnusedParameters` 47 → 0. 린트가 새로 찾은 분기 반환 17 · 테스트 2도 정리 |
| `return res.json(...)` · `res.json(...)` 한쪽으로 | 충족 | 값을 돌려주지 않는 쪽. TypeScript 컴파일러 API 로 문장 단위 변환(손으로 고치지 않음) |
| 동작 그대로 | 충족 | `npm test` 645 통과. 실데이터: main BFF(4001)와 이 브랜치(4011)에 같은 요청 — 게스트 12경로 · 임시 사용자 18경로의 상태 코드 · 본문 같음(시각 칸 제외, 코인 한 종목 화면은 시세가 바뀌어 다시 읽어 같음). 400 경로(잘못된 심볼 · limit · 기사 id · 기간)도 같은 문구. 임시 사용자 · 초대 코드는 지움(남은 행 0) |
| 컨트롤러 · 라우터 서버 직접 호출 금지 | 충족 | 3파일을 서비스로 옮김. 규칙에 걸리는 import 0 |
| 금액 기본값 `0` 금지 | 충족(예외 8) | 새 위반은 막음. 기존 8곳은 화면 계약이 숫자라 그 줄만 끄고 `BFF-REQ-151` |
| 규칙이 실제로 잡는가(변이) | 5/5 | 일부러 어긴 임시 파일 하나: 서버 호출 모듈 · `axios` import · 안 쓰는 변수 · 섞인 반환 · `totalKrw: x ?? 0` 모두 걸림, `count: x ?? 0` 은 안 걸림. 파일은 지움 |
| 영역 검증 | 통과 | `npm run build` · `npm run lint` · `npm test` 645 |
| done-checklist 3절 6번 BFF 줄 | 충족 | `npm run build` · `lint` · `test` |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| WebSocket 에러 응답 두 곳(잘못된 구독 형식 · 봉 구독 필드 누락)과 비활성 연결 끊기 | `return ws.send(...)` → `ws.send(...); return;` 만 바뀌었고 소켓 프로세스는 다시 띄우지 않았다. 반환값을 읽는 곳이 없다(호출처 `websocket/server.ts` 두 줄이 값을 버림) | 다음 `ops/salt.sh restart bff-ws` 때 |
| 금액 기본값 `0` 8곳 | 화면 계약(숫자 → 숫자 또는 `null`) 변경이 프론트까지 간다 | `BFF-REQ-151` |
