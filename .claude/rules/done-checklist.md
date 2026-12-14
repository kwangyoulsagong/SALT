# 구현 · done 체크리스트 — 되풀이된 결함을 다시 내지 않는다

근거 `DEV-001`(2026-11-04). 아래 항목은 전부 **한 번 이상 실제로 터졌다.** 규칙 문서에 적기만 한 것은 다시 터졌고,
코드가 막는 것(레이어 훅 · `axios` · zone 을 넘는 `<Link>`)은 다시 터진 적이 없다. 그래서 **기계로 셀 수 있는 것은 기계가 센다.**

> 코드 리뷰 스킬은 쓰지 않는다(사용자 2026-11-04). 결함이 리뷰에서 나오면 구현이 이미 틀린 것이다 —
> 구현 전에 막고, done 전에 기계 검사와 실화면으로 닫는다.

## 1. 기계가 막는 것

| 되풀이된 것 | 막는 것 | 언제 |
|---|---|---|
| 주인 REQ 의 스펙 Changelog · 체크리스트 · 회고 누락(10번 지적) — 여러 REQ 파일을 기계적으로 고쳤으면 맡은 스펙 Changelog `구현:` 줄에 경로를 적는다 | `node scripts/check-done.mjs` 1번 | done 전 |
| done 으로 옮긴 REQ 의 체크리스트 · 회고 없음 | 같은 스크립트 2번 | done 전 |
| 루트 슬라이스 3종 · 마스터 인덱스 누락 | 같은 스크립트 3 · 4번 | done 전 |
| `.claude/rules/**` 200줄 초과 | 같은 스크립트 5번 | done 전 |
| 참고한 외부 서비스 이름이 문서 · 커밋에 | 같은 스크립트 6번(목록은 `.git/info/reference-brands`, 레포에 없다) | done 전 |
| DB 오류 코드(`P2002`)로 흐름 가르기 | `salt-server` lint `no-restricted-syntax` | 저장 · `pnpm lint` |
| 행마다 DB 쓰기를 `Promise.all` 로 흩어 연결 풀을 다 잡음(장중 504 — 11-02 · 11-10) | `salt-server` `noParallelRowWrites.test.ts` | `npm test` |
| 렌더 중 토큰 · 지금 시각 · 난수 · 브라우저 저장소 읽기(수화 갈림) | 웹 lint `@repo/fsd/no-render-read` — 브라우저에서만 그려지는 자리는 이유를 적은 예외 주석 | 저장 · `pnpm lint` |
| 원본(토큰)과 생성물(아이콘)이 갈라짐 | `@repo/ui` `brandIcons.test.ts` | `pnpm test` |
| `viewTransitionName` 쌓임 맥락에 떠 있는 메뉴가 갇힘(머리 메뉴가 본문에 깔림) | `@repo/ui` `viewTransitionStacking.test.ts` — 그 블록에 `zIndex` | `pnpm test` |
| `"use client"` 파일의 enum 을 서버 컴포넌트가 읽어 `undefined`(때맞춘 팁 400, 2026-11-05) | 웹 lint `@repo/fsd/no-client-enum-export` | 저장 · `pnpm lint` |
| 봉 upsert 가 바뀌지 않은 행까지 다시 써 장중 DB 를 잡음(504 5회차, 2026-11-10) | `salt-server` `noBlindCandleRewrite.test.ts` — `price_history` `DO UPDATE` 는 `WHERE` 필수 | `npm test` |
| upsert `create` 에 `where` 의 유니크 키가 빠져 열 기본값으로 충돌(기동마다 P2002, 2026-11-13) | `salt-server` `upsertCreateKeys.test.ts` | `npm test` |
| 소유자 판정이 전망 밖으로 번짐(국내 공개 뒤 남은 판정, 2026-11-10 `ADR-011`) | `salt-server` `ownerGateScope.test.ts` | `npm test` |
| 예측 작업 락이 트랜잭션을 열어 둔 채 DB 전체 VACUUM 을 막음(8시간, 2026-11-10) | `salt-forecast` `tests/store/test_advisory_lock.py` · `test_job_timeout.py` | `uv run pytest` |
| 인용이 가리키는 사실 id 에 회차 시각 — 장중 10분마다 ③ 이 사라짐(2026-11-12 F016 D) | `salt-server` `whyMoved.test.ts` 불변식(회차 · 값이 바뀌어도 같은 날 id 같음) | `npm test` |
| 같은 LLM 상한을 앞 배치가 다 써 뒤 배치 시도 0(2026-11-12) | `salt-server` `opsGuards.test.ts` 예약 경계 | `npm test` |
| 빨강(`danger`)이 되돌릴 수 있는 일에 붙음(로그아웃 빨간 메뉴, 2026-11-12) | 웹 lint `@repo/fsd/danger-only-irreversible` — 바로 위 주석에 되돌릴 수 없는 이유 | 저장 · `pnpm lint` |
| 서버 `catchUp` 이 재기동 뒤 첫 회차를 놓침(node-cron 은 첫 박동 전엔 missed 를 안 쏜다 — 11-17 08:40 원인 스냅샷 0) | `salt-server` `scheduler.test.ts` 깸 길 | `npm test` |
| 예측 배치가 개발 트리(브랜치 · 커밋 안 한 수정)에서 돌아 재생이 밤새 0 · 실시간 이름표가 다른 코드(2026-11-17) | 실행 트리 `~/.salt-run`(`OPS-005`) · `sync-run.test.sh` · `test_replay_code_guard.py` · `status` 실행 트리 줄 | 매시 · `status` |
| "한 번만 도는" 게이트가 다른 종류 행까지 세어 영영 닫힘 — 국내 단타 과거 검산 1,155행 때문에 백필이 다 찬 뒤에도 국내 장기 백테스트 0회(11-16 ~ 11-25) | `salt-forecast/ops/kr-backtest-done.test.sh`(실제 SQL · 임시 표 경계 9) | 게이트를 바꿀 때 |
| 실행이 늦을수록 표본이 느는 과거 검산을 손으로만 돌림 — "다시 돌린다"를 체크리스트에만 적어 열흘 묵고 코인 장기 3종 결함 10 → 16(2026-11-26) | `backfill.sh` 4번(7일마다) · `salt-forecast/ops/signal-skill-stale.test.sh`(경계 9) | 매시 · 게이트를 바꿀 때 |
| 외부 원문이 선언한 문자셋을 믿어 한글이 깨짐 — 숫자만 살아 원문 대조가 통과(DART 본문 634건, 2026-11-17) | `salt-server` `dartDecode.test.ts`(실제 원문 픽스처) | `npm test` |
| 종목별 목록 · 최초 · 최신을 `GROUP BY` · `DISTINCT` 로 물어 봉 표(10GB)를 통째로 훑음 — 6분마다 DB 전체가 느려져 장중 504(2026-11-17) | `salt-forecast` `tests/store/test_price_bar_skip_scan.py`(실제 보낸 SQL 계획에 전체 스캔 0) | `uv run pytest` |
| 워커 부팅 실행이 락 밖 · 한꺼번에 — cron 회차와 겹침 · 워커가 화면 요청과 연결 풀을 같이 씀(2026-11-17) | `salt-server` `scheduler.test.ts` `runAtBootInOrder` · `prismaRouting.test.ts`(진짜 node-cron) | `npm test` |
| 영구 실패(DART 013 · 014)를 프로세스 메모리로만 세어 재기동마다 다시 부름(2026-11-17) | `salt-server` `collectDartDisclosures.test.ts` 영구 · 지나가는 실패 경계 | `npm test` |
| 공유 한도 페이서가 순수 우선순위 — 몇 시간짜리 백필이 아래 줄(전 종목 일봉 · 시황 제목)을 굶김(2회차, 2026-11-16 · 11-17) | `salt-server` `pacer.test.ts` 굶는 요청 0(포화에서도 단계 × `agingMs` 안팎) | `npm test` |
| Swagger 주석 YAML 이 깨져(응답 키 중복) 경로 파일이 문서에서 조용히 빠짐 — 부팅 로그에만(국내 주식 경로 넷 열흘, 2026-11-19) | `salt-server` `swagger.test.ts`(`failOnErrors`) | `npm test` |
| 데스크톱 글자 크기 사이값(20 · 16 · 15 …)이 화면마다 늘어남 — 규칙 문서만으로 211곳(2026-11-19 `FE-REQ-047` FR-3) | `@repo/ui` `fontSizeBudget.test.ts` 영역별 래칫(늘면 실패 · 줄면 기준을 낮춤) | `pnpm test` |
| 속성 없는 전환(`vars.transitions` — 브라우저가 `all` 로 읽음, 180곳) · `width` · `height` 전환 · SVG 안 변형 드러남이 매 프레임 레이아웃(2026-11-26 `FE-REQ-062`) | `@repo/ui` `motionBudget.test.ts`(바뀌는 속성만 · 레이아웃 속성 0) · 움직임은 트레이스 레이아웃 횟수를 전환 끈 상태와 나란히 | `pnpm test` |
| 공용 크롬(머리 · 탭 · 벨)의 zone 을 넘는 링크가 일반 `ZoneLink` — 대기 문구가 벨 칸에 붙어 머리가 깨지고 미리 그리기 없이 새로 뜸(2026-11-26 투자 → 알림) | `@repo/web-shared` `chromeLink.test.ts` — 크롬은 `ChromeLink` 한 벌 | `pnpm test` |
| 같은 작업의 봉 길이 둘이 락 · `job_run` 이름을 같이 써 일봉이 매시 1시간봉에 "이미 실행 중"으로 건너뜀 — 그 성공이 운영 점검 · 신선도를 채워 나흘 가려짐(2026-12-07) | `salt-forecast` `tests/jobs/test_ingest_prices_names.py`(봉 길이마다 이름 · 상태 키 따로) | `uv run pytest` |
| 마감 있는 원장을 마감 창 밖 일정(매일 08:30)에만 둠 — 목표 비중이 월요일 봉 마감 전 · 화요일 마감 30분 앞만 돌아 3주 연속 `late`(2026-12-08) | `salt-forecast` `tests/domain/test_ops_health.py` `test_weekly_weights_due` · 매시 `live.sh` | `uv run pytest` |
| 매분 불리는 접속이 재시도 대기 중에 또 열려 KIS 앱 키 중복 · 감시 타이머 누수(12-08 부터, 2026-12-14) — 막을 상태를 나열하지 말고 쉬는 중에만 연다 | `salt-server` `kisRealtimeFailover.test.ts` 동시 접속 1 | `npm test` |
| BFF 컨트롤러 · 라우터가 서버를 직접 부름 · 금액 기본값 `?? 0`(규칙 문서에만 있다가 3파일 · 8곳, 2026-12-03 `BFF-REQ-150`) | `bff` `npm run lint` | `npm run lint` |
| 프론트 validate 스킬 행을 대조하지 않고 done — 로딩 · 실패 · 로그아웃 · 휴대폰 위치가 빠짐(스킬로 넣은 다음 REQ 에서 바로, 2026-12-04) · 서버 REQ 가 빌드만 돌고 받는 화면 · 휴대폰 · 버그 검증 없이 done(같은 날 `SRV-REQ-247`) | 전 영역 같은 절차 `.claude/rules/validate-procedure.md` · `check-done.mjs` 7번 — done 으로 옮긴 프론트 · BFF · 서버 · 예측 REQ 체크리스트에 그 문서 §4 행(`scripts/validate-rows.test.mjs`) | done 전 |
| FSD 레이어 · 도메인 경계 · zone 을 넘는 `<Link>` · `axios` · `motion` import | 레이어 훅 · lint(기존) | 쓰기 시점 |

CI 는 두지 않는다(사용자 2026-11-04) — 영역 deliver 단계가 이 명령들을 부른다.
**스크립트가 실패하면 고치고 다시 돌린다. 통과해도 아래 2 · 3절은 사람 몫이다.**

## 2. 구현 전 — 사람이 본다

1. **같은 일을 하는 코드가 이미 있나** — 같은 목적지 링크 · 같은 계산 · 같은 컴포넌트를 grep 하고 그것을 쓴다.
   새로 짜면 기존 것이 가진 처리(prerender · 계측 · 대기 문구 끔 …)가 빠진다(2026-11-04 머리 로고)
2. **보여 줄 대상 · 임계 · 금액을 프론트에 정하지 않는다** — 서버 설정 → BFF 뷰모델 → 화면. "프론트만으로 된다"여도(2026-09-22 요약 띠).
   lint 로 못 막는다 — 이름으로 찾은 상수 25개가 전부 입력 길이 · 목록 개수 · 칸 높이였다(2026-11-04 조사, 위반 0)
3. **기존 UI 결정을 바꾸기 전에 `git log --oneline -- <파일>`** — 표 선택 보라 · 차트 색 · 일부러 둔 커스텀 값은
   사용자와 정한 것이다. 대비 수정은 새 요소에만(2026-09-21 · 09-30). **규칙 문턱 · 가중도 같다** — `git log -p` 로 그 값을
   남긴 커밋 본문을 본다(후보 문턱 70 은 일부러 남긴 값이었다 — "결함"으로 단정하고 사전등록, 2026-11-12)
4. **결함은 사례가 아니라 규칙으로 고친다** — 불변식 한 줄 → 허용 · 거절 경계 표 테스트 → 같은 원인 호출처 전부 grep →
   상태는 값과 한 덩어리 → 구현. 같은 종류가 두 번 나오면 멈추고 설계를 의심한다(2026-11-03 S1b 11회)
5. **규칙을 적은 자리와 실제로 쓰이는 자리를 같이 본다** — "16px 은 단색"을 ICO 에만 넣었는데 브라우저는 SVG 를 골랐다(2026-11-04)
6. 종목이 나오는 자리엔 종목 아이콘 · 다른 페이지로 가는 패널엔 오른쪽 셰브론(링크 폭 100%)

## 3. done 전 — 사람이 본다

1. `node scripts/check-done.mjs` 통과
2. **실화면 · 실데이터로 닫는다** — "계정 · 데이터 없음"은 미검증 사유가 아니다. 임시 사용자로 만들고 지운다 ·
   390 은 앱 웹뷰 UA 로 · 로딩 · 실패는 Playwright `route` 로(4번 지적). 코드 분할을 바꾸면 그 청크 실패도
   (`_next/static/chunks` abort — 누를 때 받는 시트가 실패해 페이지가 통째로 오류였다, 2026-11-19 → `useLazyComponent`)
3. **공용 함수를 바꾸면 소비처를 전부** — `grep -rl <함수>` 로 찾아 main 과 나란히(별도 `git worktree`)
4. **변이로 테스트를 확인할 때 `git checkout -- <파일>` 로 되돌리지 않는다** — scratchpad 사본으로
5. **범위 안 후속은 묻지 않고 끝낸다** — "결정 대기"는 제품 방향 · 약관 · 비용처럼 정할 수 없는 것만
6. 영역 검증 전체(`pnpm check-types` · `lint` · `test` · 바뀐 zone 빌드 · `@repo/ui` 면 `build-storybook` · BFF `npm run build` · `lint` · `test`) ·
   Bash 로 쓴 파일은 레이어 훅 사후 실행

## 4. 항목을 더하는 법

새로 터진 결함은 먼저 **기계로 셀 수 있는지** 본다 — 셀 수 있으면 lint · 테스트 · `check-done.mjs` 에 넣고 1절 표에 행.
셀 수 없을 때만 2 · 3절에 한 줄(무엇이 · 언제 터졌나). 사례 설명을 길게 적지 않는다.
