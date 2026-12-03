---
id: SRV-REQ-009
spec: ../../specs/in-progress/SRV-REQ-009-invite-signup-api.md
checklist: ../checklists/SRV-REQ-009.md
title: F000 API — 보유 요약 · period 계약 · 초대 경로 · 시세 개요 기간 회고
status: 부분 완료
written: 2026-09-22 (backfill)
---

루트 회고: `requirements/reports/retrospects/F000-watchlist-tab.md`(PR #41) · `F000-invite-onboarding.md`(PR #42) ·
`F000-market-table.md`(PR #44 · #47). 여기는 서버 계약 쪽 교훈만 둔다.

## 1. 무엇을 했나

| PR (merge) | 서버 커밋 | 계약 |
|---|---|---|
| #41 (`3987cb2`) | `545bda4` | 차트 `period` 유효값 `minute` · `day`, 모르는 값 **422**, 생략은 `day` |
| | `e43f619` | `GET /api/portfolio/summary` (`fxRateUsed` · `fxBasisCode` 는 언제나 `null`) |
| #42 (`658ed39`) | `be33196` (BREAKING) | `invite/accept` · `invite/check` 신설, `register` · `password` · `account` 404 |
| | `9de46f4` | `GET /api/onboarding/status` |
| #44 (`f85f982`) | `4b72c9e` | `market/overview` 가 `period` 7개 · 순서 2개를 실제로 반영, 항목에 `periodChange` 추가, 모르는 기간 422 |

PR #43 · #47 에는 이 REQ 몫의 변경이 없다.

## 2. 잘 된 것

- **모르는 값을 422 로 가른다.** `ErrorKind.Blocked` → 422 라 필수 필드 누락(400)과 구분된다. BFF 는 교정하지 않고
  같이 막는다 — 교정하면 오타가 영구화된다(`545bda4`).
- **배포 순서를 커밋에 적었다.** 프론트 먼저, 롤백은 서버부터(`545bda4`).
- **대체값으로 채우지 않는다.** 기준 시세가 없으면 `periodChange: null` 이고 24시간 값으로 채우지 않는다(`4b72c9e`).
  환율 필드도 `null` 로 자리만 뒀다 — 미국주식이 들어와도 응답 모양이 안 바뀐다.
- **`check` 가 정원 상태를 새지 않는다**(FR-4). 판정 순서와 `publicRejectionOf` 두 겹. 정원 3/3 에서 멀쩡한 코드가
  `valid: true`.
- `period` 를 `minute` · `day` 둘만 정의했다. FR-50 의 넷 중 거래소 호출도 소비 화면도 없는 둘을 목록에 넣으면
  200 을 기대하게 하고 빈 배열을 준다.

## 3. 틀렸던 것

둘 다 **서버가 모르는 입력을 조용히 삼켜서** 결함이 보이지 않았다.

| 결함 | 고친 커밋 |
|---|---|
| 서버가 `day` 가 아닌 값을 전부 분봉으로 받아 프론트의 `period=miniute` 오타가 동작하고 있었다 | `545bda4` |
| `market/overview` 가 `period` 를 읽지 않아 기간 버튼 7개가 같은 목록(응답 해시 7개 동일)을 돌려줬다 | `4b72c9e` |

> **Action:** `api-contract.md` "DTO와 검증"에 한 줄 — **열거형 query 의 모르는 값은 422(`ErrorKind.Blocked`),
> 생략만 기본값. 조용히 기본값으로 떨어뜨리지 않는다.** 지금 규칙에는 enum 입력의 모르는 값 처리가 없고,
> 같은 결함이 두 PR 에 걸쳐 두 번 나왔다.

## 4. 남은 기술부채

| 항목 | 근거 |
|---|---|
| ~~동면 5경로 410 Gone + 1회 로그(FR-7 · 8)~~ **닫힘 2026-10-27** · 로그 1주 수집 2026-11-03 | 체크리스트 §9 |
| 알림 `kind` 422 (FR-12 · 13) | `notification` 컨텍스트 |
| 유지 경로 응답 스냅샷(FR-23) | **부분** — overview 한 경로만 필드 계약 테스트(`F000-market-table` 체크리스트) |
| 2026-09-21 추가 FR-30~38 · `GET /api/investment/search` | REQ Changelog. 미착수 |

## 5. 다음에 보완할 규칙 · 문서

- `ddd-presentation.md` §5 는 동면 경로를 410 으로 1주 유지하라고 하지만 `be33196` 은 제거 3경로를 **404** 로 닫았다
  (체크리스트 §7 FR-5 · 6 이 404 를 요구). 두 문서가 말하는 "제거"와 "동면"의 경계를 규칙에 한 줄로 적는다.

## 6. 동면 410 (2026-10-27, 루트 `F000-dormant-410`)

- **한 달 "부분"이었던 이유는 BFF 짝이었다** — 서버만 410 으로 바꾸면 BFF `app-home.service` 의 `Promise.all` 이 깨진다.
  `BFF-REQ-007` B절과 한 PR 로 묶었다
- **살아 있는 라우터 안의 동면 경로는 라우트 줄을 지우지 않고 앞에서 가린다** — 되살리기가 목록 한 줄이 된다
- §5 의 "제거 vs 동면" 경계를 `ddd-presentation.md` §5 410 행에 적었다(제거 = 계약에서 뺀 것 404, 동면 = 되살릴 수 있는 것 410)

## 알림 경로 1종 (2026-10-28)

- 옛 라우터의 Swagger 경로가 `/investment-notifications` 로 `/api` 가 빠져 있었다 — 옮기면서 바로잡았다. 생성 경로를 HTTP 로 열지 않은 것은 만드는 쪽이 전부 서버 안이기 때문이다. Action 없음

## 모르는 종목 404 (2026-10-28)

- 사용자 입력이 틀린 것을 500 으로 내던 경로 — 4xx 로그 정리 중에 드러났다. Action 없음

## 2026-10-28 — F000 웹 API 에러 정규화 후속

- 어제 같은 원인(Upbit `404 Code not found` 를 500 으로 감쌈)을 현재가 경로에서만 고쳤다 — 같은 클라이언트의 다른 읽기 둘이 남았다. 웹 실측(모르는 심볼 상세 차트)에서 드러났다
- Action: 없음 — Upbit 단건 읽기는 이제 셋 다 404 를 옮긴다(여러 종목 조회는 그대로 실패)

## 2026-10-29 REQ 전수 조사

- 현재 상태를 말하는 문장이 뒤 슬라이스를 따라가지 못했다. Action: 슬라이스를 닫을 때 그 결과가 바꾸는 다른 REQ 의 본문 · 범위 밖 · 수용 기준을 grep 한다

## 2026-10-30 — F000 종목 검색 · 추적 자산 상한

- 계약 문서(422 · 50자 · `change24h`)가 서버 관례 · 국내 자료와 어긋나 있었다 — 관례를 따르고 FR 행에 근거를 남겼다. Action: 새 경로 계약을 적을 때 같은 컨텍스트의 기존 DTO(검증 status · 길이 상한)를 먼저 본다

## 2026-10-30 — F004 슬라이스 19 차트 1주 탭

- 계약 추가만 — 응답 모양을 일봉과 같게 둬서 BFF · 프론트 정규화(`date` → `timestamp`)가 한 줄도 안 바뀌었다. Action: 없음

## 2026-11-03 — 사용자 "그것도 다 니가해": launchd 상시 · 옛 Express goals 삭제

- launchd 아래 데스크탑 폴더 접근이 막히는 것은 새 실행 파일(java)마다 다시 생긴다 — 상시 프로세스가 읽는 산출물은 보호 폴더 밖에 둔다. Action 없음

## 2026-11-06 — 서버 S2c notification(`MONEY-S2c-notification`) · `9cee4715` · `33e949e8` · `2fa68f61` · `f1a3c64c`

- 파일만 걸침 — 이 REQ 를 머리 주석에 둔 파일을 S2c 가 고쳤다. 판단 · 실수는 루트 회고 `MONEY-S2c-notification`
- **Action**: 없음(이 몫 안)

## 2026-11-06 — 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`)

- 은퇴 경로는 BFF 410 한 곳에서 잔여 호출을 본다(서버는 404)

## 2026-11-09 — F016 단계 C

- 변경 칸 하나 — 소비처 테스트(계약 목록 · 뷰모델)가 같이 고쳐졌다
- 루트 회고 `requirements/reports/retrospects/F016-C-move-split-facts.md`

## 2026-11-10 — F018

- F018 이 이 REQ 의 파일을 걸쳤다(위 체크리스트 2026-11-10 절). 국내 소유자 전용(F011 §정책)을 전제로 쓴 주석 · 단언이 여러 곳에 흩어져 있었다 — 전제가 바뀌면 그 문장을 grep 으로 한 번에 찾는다

## 2026-11-12 — 서버 S3b(`MONEY-S3b-identity-accounts`)

- 짝 — 초대 규칙 Kotlin 이전. 회고 본문은 루트 `requirements/reports/retrospects/MONEY-S3b-identity-accounts.md` — 플랫폼 단독 종단이 BFF 의 `Bearer undefined` 를 몰랐다 · 반쯤 옮긴 상태의 FK 틈
- Action: 경로를 옮기면 BFF 를 거친 실스택을 첫 확인으로
