# FE-REQ-430 — 내 기준 폼 입력 항목 · 안내 문구 검증 체크리스트

- REQ: `salt-microFe/requirements/specs/done/FE-REQ-430-risk-budget-hint-copy.md`
- 브랜치: `fix/fe-430-risk-budget-hint-copy` · 검증일: 2026-12-04
- 상태: **완료**

## 0. 스펙과 다르게 한 것

스펙 초안은 투자금 아래 안내를 `투자금 · 목표 변동성은 게이지와 거래 크기 계산이 써요` 로 바꾸라고 했다. 서버를 대조하니 사실이 아니었다.

| 값 | 쓰는 곳(서버) |
|---|---|
| 투자금 `investableCapital` | `coach/domain/policy/targetWeight.ts` 하나 — 화면에서 빠진 목표 비중 계산 |
| 게이지 · 거래 크기 계산의 전체 | `snapshot.totalValue`(지금 평가금) — `ManageRiskBudget` · `CheckTradeSize` |
| 목표 변동성 | `CheckTradeSize` → `sizing.ts` 변동성 조정 |

적어도 아무 데도 반영되지 않는 칸을 두는 것보다 빼는 쪽을 택했다. 저장된 값은 보내지 않아 서버에 남는다. 스펙은 이 결정으로 다시 썼다.

## 1. 화면 — 실데이터 · 실화면(BFF 4001 · dev 웹 3100/3002/3006)

임시 계정(초대 코드로 만들고 끝나고 지움). 화면 밖에서 투자금 5,000,000원을 먼저 저장해 두고 폼으로 저장한 뒤 남는지 봤다.

| 상태 | 결과 | 근거 |
|---|---|---|
| 입력 칸 넷(투자금 없음) | 충족 | 라벨 `월 허용 손실 · 1회 최대 손실 · 한 종목 상한 · 목표 변동성(연)`, 폼 글자에 `투자금` · `목표 비중` 0 |
| 폼 머리(기준 없음) | 충족 | `기준을 정하면 게이지와 거래 크기 계산이 내 기준으로 보여요. 전부 선택이에요` |
| 두 번째 안내 | 충족 | `목표 변동성은 거래 크기 계산이 써요` |
| 기준 있음(다시 열기) | 충족 | 머리 문구 없음 · 안내 둘 그대로 |
| 목표 변동성 300 | 충족 | `0보다 크고 200 이하인 숫자로 적거나 비워 주세요` |
| 저장 실패(`route` abort) | 충족 | `지금은 저장하지 못했어요. 입력은 그대로 있어요` |
| 저장 성공 | 충족 | `기준을 저장했어요` · 보낸 본문 `{"monthlyLossBudget":…,"maxSingleAssetWeight":0.4}` — `investableCapital` 없음 |
| 저장된 투자금 유지 | 충족 | 저장 뒤 `investableCapitalKrw` 5000000 |
| 1440 · 1280 · 1024 · 900 · 768 | 충족 | 가로 넘침 0. 상한 → 목표 변동성 → 안내 1 → 안내 2 → 저장이 40 · 35 · 26 · 26px 간격으로 붙어 빈 자리 없음(1440: 901 · 941 · 976 · 1002 · 1028) |
| `/m/coach/report` 390(iPhone UA) · 360(Android UA) | 충족 | 칸 넷 · 안내 둘 · 가로 넘침 0 · `pageerror` 0(기준을 저장한 뒤라 머리 문구 상태는 데스크톱에서만 봤다 — 같은 컴포넌트) |
| 페이지 오류 | 충족 | 콘솔 오류는 일부러 끊은 저장 요청 두 줄뿐 |

## 2. 기계 검사

| 명령 | 결과 |
|---|---|
| `pnpm check-types` · `pnpm lint` · `pnpm test` | 통과 |
| Bash 로 고친 파일 넷 레이어 훅 사후 실행 | 통과 |
| `pnpm test:layer-check` | 통과(차단 22 · 통과 15) — 첫 회차에 빠뜨려 PR 뒤에 돌림 |
| `pnpm --filter web-investment build` · `web-mobile build` | 통과 — main 을 별도 worktree 로 같이 빌드: `/coach/report` 170 kB → 170 kB(페이지 조각 172 → 175 B), `/m/coach/report` 156 → 156 kB |
| `node scripts/check-done.mjs` | 통과 |

## 3. 버그 검증

| 묻는 것 | 결과 |
|---|---|
| 칸을 뺀 자리 | 폭 다섯에서 아래 형제가 빈틈 없이 올라옴(§1 위치) |
| 갈래 | 기준 없음 · 있음 / 정상 · 범위 밖 · 실패 · 성공 / 데스크톱 · 휴대폰 — 전부 화면 |
| 소비처 | `RiskBudgetForm` 은 `RiskBudgetPanel` 하나 → `CoachReport`(데스크톱) · `CoachReportMobile`(휴대폰) |
| 같은 원인 | 화면 문구에 `목표 비중` · `투자금` 남은 곳 0(`model/messages.ts` grep). 투자금 칸으로 가던 링크 스타일 `inlineLink` 가 쓰는 곳 없이 남아 같이 지움 |
| 결함 | 0 |

## 4. 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 없음 | — | — |

## 5. 정리

임시 계정 `DELETE /api/app/me` 200 · 초대 코드 지움 — `identity.users` 그 이메일 0 · `invite_codes` 0 · `user_id` 열이 있는 표 전부 그 사용자 행 0(2026-12-04). 웹은 시작 상태(web · web-investment · web-mobile 꺼짐)로 되돌림.
