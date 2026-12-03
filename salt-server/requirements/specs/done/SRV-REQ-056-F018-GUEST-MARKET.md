---
id: SRV-REQ-056
feature: F018
area: backend
kind: API
title: "플랫폼 > 게스트 토큰 · 시장 경로 읽는 사람 판정 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 플랫폼]
created: 2026-11-10
revised: 2026-12-03
source: "`FEATURE-018` · `ADR-011`(사용자 결정 2026-11-10)"
---

## Summary

시장 데이터를 로그인 없이 여는 서버 계약을 정의한다. 서버가 게스트 토큰을 발급하고(`POST /api/auth/guest`), 시장 경로는 사람 토큰 또는 게스트 토큰("읽는 사람")으로 받는다.

국내 시세의 소유자 판정(`isKrStockViewer`)은 시장 읽기에서 걷고, 국내 코치 판단 · 미러 · 복기 · 거래 · 관심은 로그인 전체로 한다. 전망 · 주요 사건 · 포지셔닝은 소유자 그대로다(`ADR-003`).

## API Specs

### 게스트 토큰 발급

- 인증 없음. 게스트 토큰을 발급한다.

```
POST /api/auth/guest
```

#### Response — 200

```json
{ "guestToken": "…", "expiresIn": 1800 }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `guestToken` | string | 게스트 토큰. `aud: "guest"` · 사람 식별자 0 |
| `expiresIn` | number | 수명(초). `GUEST_TOKEN_TTL` 기본 30분 |

#### Error

| 코드 | 경우 |
|---|---|
| 403 `GUEST_DISABLED` | `PUBLIC_MARKET_GUEST`(기본 켬)가 꺼졌을 때 |
| 429 | 발급 상한(`GUEST_ISSUE_PER_WINDOW`)을 넘었을 때 |

### 읽는 사람으로 받는 시장 경로

| 경로 묶음 | 인증 |
|---|---|
| `krStock.routes.ts` 전체(일정 · 장 상태 · 목록 · 검색 · 지수 · 요약 · 상세 · 차트 · 투자자 · 호가 · 장중 수급 · 뉴스 · 본문 · 왜 움직였나 · SSE) | `marketReaderMiddleware` |
| `investment.routes.ts` 왜 움직였나 · 검색 넷 | `marketReaderMiddleware` |
| `news.routes.ts` 본문 | `marketReaderMiddleware` |
| ★ · 관심 · 포트폴리오 · 코치 · 북마크 | `authMiddleware` 그대로(게스트 401) |
| `POST /api/news/admin/crawl` | 소유자만 |

- Swagger 에 새 경로 · 시장 경로 인증 표기(`bearerAuth` 사람 또는 게스트)를 한다(FR-8).

## API Integration

### 1. 발급 (FR-1 · FR-2)

| 항목 | 내용 |
|---|---|
| 서명 비밀 | `HMAC(JWT_SECRET, "salt-guest")` — 새 필수 env 0 |
| 수명 | `GUEST_TOKEN_TTL`(기본 30분) |
| 설정 | `PUBLIC_MARKET_GUEST`(기본 켬). 꺼짐 → 403 `GUEST_DISABLED` |
| 발급 상한 | `GUEST_ISSUE_PER_WINDOW`(기본 300) / 10분, 서버 메모리 창(`rateLimit`). 넘으면 429 |
| 상한의 단위 | 요청이 전부 BFF 를 거쳐 와 키(`req.ip`)가 하나라 사실상 서버 전체 상한이다(초대 경로 상한과 같은 처지). 클라이언트 IP 상한은 `X-Forwarded-For` 사슬 + `trust proxy` 가 먼저라 배포(`OPS-001`) 때 |

### 2. 읽는 사람 판정 (FR-3)

`marketReaderMiddleware`:

| 순서 | 결과 |
|---|---|
| 사람 토큰 검증 성공 | `req.reader = { kind: "user", userId, email }` + `req.user`(기존 소비처) |
| 실패 시 게스트 비밀로 검증 | `{ kind: "guest" }` |
| 둘 다 실패 | 401 |

- 불변식: 게스트 토큰은 `authMiddleware` 를 통과하지 못한다(테스트로 고정).

### 3. 사람 칸 (FR-5)

- 검색 `isTracked` 는 게스트에게 `null`(계산 0, 관심 표 읽기 0). 다른 시장 응답엔 사람 칸이 없다(확인).

### 4. 국내 판정 (FR-6)

| 대상 | 판정 |
|---|---|
| 시장 읽기(`ReadKrStock` · `GetKrMarketSummary` · `SearchAssets` · `SearchExtras` · `assertViewer` · `krStockListing`) | 소유자 판정 제거 → 국내 키 꺼짐(503)만 남는다 |
| `ManageWatchlist` · 거래 기록 국내 · `GetSymbolCoach` 국내 · `GetKrBehaviorMirror` · `ManageMonthlyReview` 국내 · `GetJudgmentScoreboard` 국내 · `ExplainCoachDecision` 국내 | 로그인 전체 |
| `GetSymbolForecast` · `Events` · `Positioning` | `FORECAST_OWNER_EMAILS` 그대로 |

### 5. 관리 수집 경로 (FR-7)

- `POST /api/news/admin/crawl` 은 소유자만 실행한다(조사 2026-11-10 — 이전엔 로그인만 하면 누구나 수집 실행).

### 6. 서비스 위치

`msa-services.md` §1 착수 전 네 질문: ① `identity`(발급) · `market`(읽기 판정) · `coach`(국내 판정) ② S3b · S5 전 — Express ③ 표 쓰기 0 · DDL 0 ④ 새 경로 하나(`POST /api/auth/guest`) + 기존 경로 인증 완화(`BFF-REQ-055`).

### 7. 검증

| 항목 | 기준 |
|---|---|
| 경계 표 | {사람 · 게스트 · 만료 게스트 · 없음 · 엉뚱한 서명} × {시장 경로 · 사람 경로} — 게스트 × 사람 경로 = 401 전부 |
| 발급 | 상한 · 꺼짐 403 · 수명 테스트 |
| 국내 판정 | 비소유자 사람 = 국내 시세 · 판단 200, 전망 404 그대로 |
| 실호출 | 게스트 토큰으로 국내 상세 · 호가 · SSE 첫 이벤트 · 검색 국내 결과(`isTracked: null`) |
| 기계 검사 | `npm run lint` · `npm test` · `noParallelRowWrites` 그대로 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현: done 2026-11-10 — `3013b59f`. 검증 `reports/checklists/SRV-REQ-056.md`. FR-2 클라이언트 IP 상한만 배포(`OPS-001`) 때 — 지금은 서버 전체 상한. FR-1~8 모두 done
  - 이전 값: FR-2 는 IP 당 상한이었다 — 요청이 전부 BFF 를 거쳐 키 `req.ip` 가 하나라 사실상 서버 전체 상한으로 정정
- **2026-11-13**: F017 v4 순서 1a 짝(`feat/f017-v4-s1-scenario-always` — 이 REQ 가 머리 주인인 파일): `ownerGateScope.test.ts` 주석 — `GetSymbolScenario` 의 소유자 판정은 이제 접근이 아니라 **모델 확률 칸을 읽을지**만 가른다(허용표 셋 그대로 · 테스트 통과). 주인 REQ `SRV-REQ-053` FR-10 · `BFF-REQ-052` FR-4 · `FE-REQ-064` FR-8
- **2026-11-12**: 서버 S3b 짝(`MONEY-S3b-identity-accounts`): 게스트 토큰 발급이 identity(RS256 · `aud` salt-guest)로 — "사람 경로를 못 지난다" 불변식은 비밀이 아니라 `aud` 로(옛 HS 게스트는 이중 기간 동안 그대로). 미들웨어 경계 표 9행으로 다시 씀(갱신 토큰 · 옛 HS 둘 더함)
- **2026-11-12**: F016 단계 D(짝 — 이 REQ 가 머리 주인인 파일): `env.ts`(머리 주인)에 `MOVE_SUMMARY`(on/off) 하나. 한 줄 읽기 경로는 시장 경로와 같은 읽는 사람(`marketReaderMiddleware` — 게스트 포함)
- **2026-11-11**: (F017 v2 단계 5, `feat/f017-s5-short-direction`): F017 v2 단계 5 — `ownerGateScope` 허용표에 `GetSymbolScenario`(확률 = 전망과 같은 소유자 전용, `ADR-003`). 국내 판정 0 그대로
- **2026-11-11**: (F017 v2 단계 3, `feat/f017-s3-explain-always`): `env.ts` — `COACH_LLM_LOCAL_USERS` · `LLM_USER_DAILY_CALL_LIMIT` 삭제(해설이 배치 하나 — 사람마다 고르거나 세지 않는다, `.env` 에 남아도 스키마가 무시). 손님 시세 변경 0
- **2026-11-11**: (1c): `feat/f017-s1c-collection`: `env.ts` — `KIS_REQUESTS_PER_SECOND` 비우면 주소로(모의 1 · 실 3) · `KIS_MAX_IN_FLIGHT`(`SRV-REQ-057` FR-3). 손님 시세 변경 0
- **2026-11-10**: 초안 · 구현 · 실화면 확인 → **done**
