---
id: BFF-REQ-046
feature: F015
area: bff
kind: API
title: "공통 > 홈 · 온보딩 · 내 정보 API 정의 · 연동"
priority: high
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-home-onboarding.md
---

## Summary

홈 화면, 처음 시작 설정, 알림 설정, 내 데이터와 개인정보 API를 정의한다.

홈은 도메인마다 카드 한 장으로 조립한다. 카드의 숫자는 서버 값을 보기 좋게 바꾼 것이고 BFF는 계산하지 않는다.

## API Specs

| API | 설명 | FR |
|---|---|---|
| `GET /api/app/home` | `{ cards: HomeSummaryCard[], order, hidden, recent, upcoming }` | FR-1 · FR-13 |
| `PUT /api/app/home/layout` | 카드 순서와 숨김 | FR-5 |
| `GET /api/app/home/market` | 국내 지수 둘, 코인 둘, 국내 일정 셋 | FR-14 |
| `GET /api/app/onboarding`, `PUT /domains`, `POST /finish` | 관심 도메인 고르기와 끝내기 | FR-6 |
| `GET` · `PUT /api/app/me/notifications[/:domain]` | 도메인별 알림 설정 | FR-8 |
| `GET /api/app/me/export` | 내 데이터를 zip 하나로 | FR-7 |
| `GET /api/app/me/data-scope` | 지워지는 범위 | FR-7 |
| `DELETE /api/app/me` | `{ password }`로 계정 삭제. `{ deleted, total }` | FR-7 |
| `GET /api/app/me/privacy` | 저장하는 것과 AI로 가는 것 | FR-10 |
| `POST /api/app/me/usage` | `{ domain, kind }` 사용 기록. 204 | FR-11 |

#### 홈 카드 (FR-2 · FR-12)

- 타입은 화면과 같은 정의를 쓰고 시험이 글자 단위로 비교한다.
- `primary.value`는 이미 보기 좋게 만든 문자열이다.
- `preview`는 추세, 막대, 진척 중 하나이고, 빈 카드에는 첫 행동 `action`이 있다.

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 인증 거절. 카드 하나라도 401이면 홈 전체가 401 |
| 502 `EXPORT_INCOMPLETE` | 서비스 하나라도 못 읽음. 일부만 담긴 파일을 주지 않는다 |
| 502 `ACCOUNT_DELETE_INCOMPLETE` | 삭제 중간 실패. 다시 누르면 남은 것만 지운다 |

## API Integration

### 1. 홈 카드 (FR-1 · FR-3 · FR-4 · FR-9)

| 카드 | 내용 |
|---|---|
| 저축 | 진행 중 목표 중 가장 앞선 것 |
| 가계부 | 이번 달 지출과 예산 남은 금액 또는 월말 예상 |
| 투자 | 보유 평가, 손익률. 매입가를 숨겼으면 종목 수. 이번 주 적립 한 줄 |

- 도메인을 동시에 읽고 카드마다 0.8초까지 기다린다. 넘거나 실패한 카드만 `degraded`다.
- 서비스가 없는 도메인(금융 팁)은 카드가 없다.
- 고르지 않은 도메인은 숨김이 기본이다.
- 코치 판단은 카드에 싣지 않는다. 근거 없는 판단을 보여주지 않기 위해서다.
- 옛 홈 블록 API는 지웠다.

### 2. 홈 아래 영역 (FR-12~14)

| 영역 | 대기 | 실패 |
|---|---|---|
| 카드 미리보기 | 0.6초 | 미리보기만 뺀다 |
| 최근 기록 6건, 다가오는 일 5건 | 0.7초 | `null` |
| 홈 시장 | - | 실패한 줄만 빼고 `degraded` |

- 숨긴 도메인은 최근 기록과 다가오는 일에서도 뺀다.

### 3. 순서 (FR-5 · FR-6)

- 화면이 모르는 카드는 BFF가 순서 뒤에 붙여 저장한다.
- 순서를 못 읽으면 기본 순서를 쓴다.

### 4. 내 데이터 (FR-7)

- 내보내기는 서비스들을 동시에 읽어 파일 하나로 만들고 서버에 저장하지 않는다.
- 삭제는 허가를 받고, 서비스를 차례로 지우고, 계정을 마지막에 지운다.

### 5. 개인정보 (FR-10 · FR-11)

| 상황 | 결과 |
|---|---|
| 서비스 하나 실패 | 그 영역만 `unavailable` |
| 등급이 없는 표 | 숨기지 않고 `unknown`에 이름을 보여준다 |
| 투자 서비스 실패 | `ai: null` |
| 401 | 전체 401 |

## Changelog

- 관련 문서: `FEATURE-015` · `ADR-005` · `FE-REQ-055` · `FE-REQ-048` · `SRV-REQ-045` · `SRV-REQ-048` · `BFF-REQ-027` · `BFF-REQ-045` · `BFF-REQ-056` · F009 FR-27(매입가 숨김)
- 구현: `services/app-home.service.ts` · `home-card.viewmodel.ts`(`@repo/core/home` 과 `CONTRACT` 글자 대조) · `home-feed.viewmodel.ts` · `app-my-data.service.ts` · `app-privacy.service.ts` · `MY_DATA_SCOPE` · 루트 `MONEY-F1` 외 슬라이스
  - 이전: 홈이 coach · portfolio 블록을 직접 조립, `/api/app/home/*` 블록 경로, FR-6 `POST /api/app/onboarding`, FR-7 `POST /export` + `GET /export/:id`, 3스텝 온보딩(`/status`, 410)
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-26**: S4a(2026-11-26) — 내 데이터 서비스 목록에 `portfolio`(`/portfolio/me/data` — investment 다음). 지워지는 범위 · 저장하는 것 · 내보내기가 같은 목록으로 돈다. 루트 `requirements/specs/in-progress/MONEY-S4a-portfolio-plan-slice.md`
- **2026-11-26**: FR-14 신설 · 구현 — 홈 시장 블록(새 경로 · 계약 블록 추가, 기존 응답 무변경). 루트 `requirements/specs/in-progress/F000-desktop-dashboard-slice.md`
- **2026-11-21**: 걸침 — 웹 푸시(`BFF-REQ-056`, `feat/f019-s4-web-push`): 이 REQ 머리의 알림 컨트롤러 · 경로 파일에 `/api/app/me/push` 셋. 알림 설정 계약(FR-8) 변화 0
- **2026-11-20**: FR-12 · 13 신설 · 충족(`feat/fe-req-048-home-card-preview`) — 카드 미리보기 · 빈 카드 `action` · 홈 `recent` · `upcoming`. 필드 더하기만(BREAKING 0) · 계약 블록 `@repo/core/home` 같이. 미리보기 600ms · 둘째 줄 700ms 따로 — 카드 값 800ms 는 그대로. 짝 `BFF-REQ-027` · `047` · `048`(선택 `timeout` 인자). 루트 `requirements/specs/in-progress/F000-home-dashboard-slice.md`
- **2026-11-19**: F003 v2 순서 3(`feat/f003-v2-s3-plan-screen`, 루트 `F003-v2-s3-plan-screen-slice.md`)이 이 REQ 의 파일을 걸침 — 홈 투자 카드 `note` 에 적립 한 줄(서버 `totalKrw`, 600ms · 매입가 숨김 질문 우선) — 카드 계약 모양 무변경. 이 REQ 의 FR 은 그대로
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — 파일만 걸침 — `alerts.controller.ts` 에 목록 · 안 읽은 수 · 읽음 셋을 더했다. 설정(`/api/app/me/notifications`) 경로 · 동작 무변경. 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-13**: 서버 S3d(루트 `requirements/specs/done/MONEY-S3d-identity-classify-usage-slice.md`): 새 FR-10 개인정보 뷰모델 · FR-11 계측 중계 done. 라우팅 표 `/notification/me/data-classification` → platform(`BFF-REQ-045`)
- **2026-11-12**: 서버 S3c(루트 `requirements/specs/done/MONEY-S3c-identity-my-data-slice.md`): FR-7 done — 내보내기 zip(Node zlib 직접, 라이브러리 0) · 계정 삭제 순서. 라우팅 표 platform 경로 셋(`BFF-REQ-045`)
- **2026-11-12**: S3c 확인 3회차 — 지워지는 범위를 BFF 가 준다(`GET /api/app/me/data-scope`), 화면은 키별 문구만 · 못 받으면 지우기 막음
- **2026-11-06**: 서버 S2c(notification, 루트 `requirements/specs/done/MONEY-S2c-notification-slice.md`): FR-8 done — `GET/PUT /api/app/me/notifications`(도메인 순서 · 목록은 서버 것) · `/api/app/alerts` 는 Kotlin `/notifications`(종류 셋)
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): FR-5 · FR-6 · FR-4 숨김 기본값 done — 서버 identity(라우팅 `/identity` → platform). 옛 `/api/app/onboarding/status` 410 은퇴. 커밋 `066ba971`
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): 파일만 걸침 — `apps/web/src/entities/home/api/homeApi.ts`(이 REQ 가 머리 주석 주인)에서 토큰 헤더(`authHeader()`)를 뺐다 · 로그인 여부 `useHasSession`. 토큰은 httpOnly 쿠키 · 같은 origin 이라 브라우저가 싣는다(`721063fc`). 화면 · 동작 무변경
- **2026-11-04**: 가계부 S1a(`MONEY-S1-household-entry`) — 가계부 카드가 `CARD_SOURCES` 에 붙었다 — 이번 달 지출 + (예산 남은 금액 | 월말 예상 구간 | 비움). 기본 순서 저축 → 가계부 → 투자(`b162ac6f`). "서비스 없는 도메인은 카드 없음" 주석을 팁만으로 정정
- **2026-11-03**: MONEY-S1a — 이 REQ 에 걸린 몫(`3e5e0d42` · `b1c8ad67`): 저축 카드 원천 `/goals/statistics` → `/savings/home-card` · `href` `/goals/addgoals` → `/goals` · `note` = 진척이 가장 큰 진행 중 목표 한 줄(서버 퍼센트 그대로). 테스트 1 추가
- **2026-11-02**: in-progress — FR-1~4 · 9 완료(위 표), FR-5~8 은 서버 identity(S3). 실서버(임시 사용자): 카드 2장 · 숨김 끔 +5.7% / 켬 종목 수 · 잘못된 토큰 401. 슬라이스 `requirements/specs/done/MONEY-F1-invest-zone-home-cards-slice.md`
- **2026-11-02**: 커밋: `62129b1d`(계약 · 조립) · `417076d8`(프론트 소비 — 계약 테스트가 읽는 `@repo/core/home`) · `d28f1c0a`(손익률 · 매입가 숨김) · `5b6d5320`(401) · `0f8683f8`(`note`)
- **2026-10-30**: 신규(to-do)
