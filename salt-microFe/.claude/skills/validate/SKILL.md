---
name: validate
description: "Phase 3: 기계 검사 → 실화면 검증 → 버그 검증을 결함 0 까지 돈다"
---

# Phase 3: Validate

구현이 끝나면 **묻지 않고** 아래 1 → 2 → 3 을 돈다. 하나라도 결함이 나오면 고치고 1부터 다시 돈다 — 결함 0 인 회차로 끝낸다.
코드 리뷰 스킬은 쓰지 않는다(루트 `done-checklist.md`) — 버그는 아래 절차로 직접 찾는다.
전 영역 공통 절차는 루트 `.claude/rules/validate-procedure.md` — 이 스킬은 그 프론트 몫(명령 · 실화면 · 행)이다.

## 1. 기계 검사

변경 범위에 따라 실행한다.

```bash
cd salt-microFe
pnpm lint
pnpm build
pnpm --filter web build
pnpm --filter "./apps/web-*" build   # 도메인 zone 4개 — 단독 빌드가 성공해야 한다(투자 zone 은 투자 화면 전부)
pnpm test:layer-check                 # 레이어 8 + 도메인 4 + 패키지 안 4 위반 케이스
pnpm check-types
pnpm --filter @repo/ui lint
pnpm --filter @repo/ui check-types
```

### 정적 규칙 점검

- zone(`apps/*/src`) 간 직접 import가 없는지 확인. 공유는 workspace 패키지로만 한다.
- `window/document/localStorage`가 render 또는 top-level에서 쓰이지 않는지 확인. 로그인 여부는 `useHasSession`(렌더 중 `hasSession()` 금지 — `ssr.md`).
- Bash · 스크립트로 쓴 파일은 쓰기 시점 훅을 거치지 않는다 — `layer-check.mjs` 를 사후 실행한다(`packages/web-shared` · `domain-*` 포함).
- `packages/ui`가 `apps/*`를 import하지 않는지 확인.
- API service가 store를 직접 import하지 않는지 확인.
- `next/dynamic` import에는 SSR 의도와 loading fallback이 있는지 확인.
- zone 간 경로가 유일한지, 다른 zone 경로에 `next/link`의 `<Link>`를 쓰지 않았는지 확인 (`@repo/zone/no-cross-zone-link`).
- `transpilePackages`에 존재하지 않는 workspace package가 없는지 확인.
- 도메인 축(`FE-REQ-052`): `domain-*` 끼리 · 셸 → `domain-*` · zone 앱 → 남의 `domain-*` import 가 없는지, zone 앱에 `src/{entities,features,widgets}` 가 없는지 확인.
- `packages/tokens`가 `@vanilla-extract/css`를 import하지 않는지 확인 (RN이 못 쓰게 된다).

## 2. 실화면 검증 — 실데이터 · 실화면

- **기동**: 시작 전에 `ops/salt.sh status` 로 웹 상태를 적어 둔다 → `ops/salt.sh web dev web <zone>` → 끝나면 처음 상태로 되돌린다(`down` 은 이름 하나씩)
- **계정**: "계정 · 데이터 없음"은 미검증 사유가 아니다. 임시 계정 — `identity.invite_codes` 에 코드를 넣고 platform `POST :4010/api/auth/invite/accept`.
  데이터는 DB 에 넣되 판정 · 문장은 서버가 만들게 한다(응답 가로채기는 실데이터로 못 만드는 상태만). 시각 열(`created_at` 등)도 실제처럼 넣는다
- **상태**: 스펙에 적힌 상태 · 문구 행을 **전부** 화면에서 본다. 못 만드는 것은 Playwright `route` · 그래도 안 되면 미검증 + 사유 + 닫는 때
- **폭**: 데스크톱 1440 · 1280 · 1024 · 900 · 768(1024 미만은 사이드가 아래 · 도구 줄이 본문 위로 — 배치가 바뀐다), `/m` 은 390 · 360 휴대폰 UA.
  폭마다 가로 넘침 0 · 콘솔 오류 · `pageerror` 0 · 바꾼 요소와 **앞뒤 형제의 위치**(px)를 잰다
- **로딩 · 실패**: `route` 로 막아 본다. 코드 분할을 바꿨으면 그 청크 실패도(`_next/static/chunks` abort)
- **지우기**: `user_id` 열이 있는 표를 전부 훑어 남은 행 0 (지우기를 막는 트리거는 그 표의 지우기 스위치로 — 예 `salt.erase`)

## 3. 버그 검증 — diff 를 한 줄씩 의심한다

| 묻는 것 | 하는 것 |
|---|---|
| 놓는 자리 · 순서를 바꿨나 | 폭마다 숨거나 나타나는 형제가 밀리지 않나 — 2의 위치 숫자로 판정 |
| 분기가 몇 갈래인가 | 이번 달 · 지난 달 / 로그인 · 게스트 / 빈 것 · 있는 것 / 이 상태 · 저 상태 — 갈래마다 한 번씩 화면 |
| 바꾼 컴포넌트 · 함수 · prop 을 누가 쓰나 | `grep -rl` 로 소비처 전부 — 휴대폰 진입점(`src/mobile`) 포함 |
| 번들이 늘었나 | main 을 별도 `git worktree` 로 같이 빌드해 바뀐 라우트 First Load 를 나란히. 짐작으로 "안 늘었다" 적지 않는다 |
| 내가 적은 보고가 맞나 | 체크리스트 · 회고 · 응답의 주장마다 그걸 보인 명령 · 숫자가 있나. 원인을 단정했으면 입력을 바꿔 다시 재 본다(데이터 탓인지 코드 탓인지) |
| 같은 원인이 다른 곳에도 있나 | 결함 하나를 찾으면 같은 모양을 grep 한다(`done-checklist.md` 2-4) |

- 범위 안 결함 → 고치고 1부터 다시. 범위 밖 결함 → 체크리스트 "찾은 것"에 적고 응답에서 사용자에게 알린다(고칠지는 사용자가)
- 회차마다 무엇을 찾았고 어떻게 닫았는지 체크리스트에 남긴다 — "결함 → 고침" 행

## 결과 보고

```text
## Validation Report

| Check | Status | Details |
|---|---|---|
| Lint | pass/fail/skipped | 내용 |
| Build | pass/fail/skipped | 내용 |
| MFE Boundary | pass/fail | 내용 |
| SSR Safety | pass/fail | 내용 |
| Zone Boundary | pass/fail | 경로 중복 · cross-zone `<Link>` · zone 간 직접 import 점검 |
| Shared Packages | pass/fail | `transpilePackages` · `@repo/tokens`의 CSS 의존 없음 점검 |
| 실화면 | pass/fail | 상태 n/n · 폭 · 오류 0 · 임시 데이터 남은 행 0 |
| 버그 검증 | n회차 | 찾은 결함 · 고친 것 · 범위 밖 |

## Errors
- 파일 — 에러 — 수정 제안
```

## 체크리스트

요구사항 파일이 있으면 `requirements/reports/checklists/REQ-{번호}.md`에 충족 여부를 저장한다.

- 2 · 3절 표를 **행마다** 체크리스트 표에 옮겨 결과나 사유를 적는다 — 로딩 · 실패 · 로그아웃 · 폭 1440 · 1280 · 1024 · 900 · 768 · 휴대폰 390 · 360 · main 대조 · 범위 밖. 해당이 없으면 그 행에 "해당 없음 — 사유"
- 빠지면 루트 `node scripts/check-done.mjs` 7번이 done 을 막는다(2026-12-04 — 스킬로 넣은 다음 REQ 에서 바로 행이 빠졌다)
