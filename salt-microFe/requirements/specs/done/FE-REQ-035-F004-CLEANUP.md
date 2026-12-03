---
id: FE-REQ-035
feature: F004
area: fe
kind: CHORE
title: "프론트 > 부채 정리 구조 정의 — axios 제거 · lint 금지, 봉 병합을 @repo/core 로 · 단위 테스트 러너"
priority: medium
labels: [구조 정의, fe, bundle, lint, test, tech-debt]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

프론트 부채 둘의 정리 기준을 정의한다. (1) `axios` — 시세 조회(`marketApi`)와 관심 종목 토글(`toggleWatchlistApi`)을 `apiFetch` 로 옮기고 `axios` import 를 lint 로 막고 의존성을 지운다. (2) 봉 시각 · 실시간 병합 — `FE-REQ-034` 의 `candleTime`(KST 파싱 · 병합)을 `@repo/core/market` 으로 옮기고 vitest 를 붙인다. `FE-REQ-034` 회고 §5 의 규칙 후보 둘도 규칙에 반영한다.

화면 동작은 바뀌지 않는다. 회고가 여러 번 Action 으로 적고도 닫지 못한 부채를 닫는다.

---

## Requirements

### 시세 조회를 `apiFetch` 로 (FR-1)

- `marketApi` 조회 6개를 전부 `apiFetch` 로 옮긴다.
- 실패 계약을 유지한다 — 2xx 가 아니면 던진다. 에러는 `status` 를 든다(`MarketApiError`).

### 관심 종목 토글을 `apiFetch` 로 (FR-2)

- `toggleWatchlistApi` POST · DELETE 를 `apiFetch` 로 옮긴다.
- 토큰 · `Content-Type: application/json` 을 직접 붙인다.

### `axios` import 금지 (FR-3)

- `apps/web` 에서 `axios` import 를 `no-restricted-imports` 로 막는다.
- 메시지가 대안(`apiFetch`)과 근거를 말한다.

### 의존성 제거 (FR-4)

- `apps/web` 의존성에서 `axios` 를 지운다.

### 봉 병합을 `@repo/core/market` 으로 (FR-5)

- `candleTimeMs` · `toKstTimestamp` · `mergeRealtimeCandle` 을 `@repo/core/market` 으로 옮긴다.
- 앱 타입에 기대지 않는다(`KstCandle`).

### 테스트 러너 (FR-6)

- `@repo/core` 에 vitest · turbo `test` 태스크 · 루트 `pnpm test` 를 둔다.

### 병합 · 파싱 단위 테스트 (FR-7)

| 경계 | 기대 |
|---|---|
| KST 고정 | 다른 시간대에서도 같은 결과 |
| 같은 봉 갱신 | 시가 유지 · 거래량 max |
| 다음 봉 | 붙이기 · 창 고정 |
| 옛 봉 · NaN · 빈 배열 | 안전하게 처리 |
| 변화 없음 | 같은 배열 |

### 규칙 반영 (FR-8)

| 문서 | 반영 |
|---|---|
| `canvas.md` | 측정 도구가 요소 핸들을 쥐면 누수처럼 보인다 |
| `ssr.md` · `performance.md` | 데이터 뒤 `next/dynamic` 잎은 Suspense 300ms |
| `api-convention.md` · `streaming-ssr.md` · `performance-frontend.md` | 낡은 문구 정정 |

### 비기능

- 화면 동작 · 요청 모양 변화 0(메서드 · 경로 · 본문 · 상태 코드).
- First Load JS 악화 0. `axios` 가 든 청크가 클라이언트 산출물에서 사라진다.

### 하지 않는 것

| 항목 | 사유 |
|---|---|
| `apiFetch` 위 공통화(토큰 · 에러 정규화 · 타임아웃) | 호출 모양이 셋 이상 겹칠 때. 지금은 슬라이스마다 `*ApiError` 하나 |
| RN 이 `@repo/core/market` 을 쓰는 것 | RN 시세 화면에 실시간 봉이 아직 없다 |
| `apps/web` 자체 테스트 러너 | 옮길 순수 함수가 `@repo/core` 로 갔다. 앱 안 순수 함수 테스트가 필요해질 때 |
| BFF · 서버 규칙 문서 정리 | 영역이 다르다 — 별도 PR |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경(관찰된 문제): ① 새 호출에 `axios` 를 써서 번들 회귀를 세 번 냈다(`/investments` · `/home` · `/onboarding`) — `FE-REQ-010` · `FE-REQ-012` 회고, 루트 `F000-invite-onboarding` 회고가 모두 "lint 규칙으로 올린다"를 Action 으로 적었다 ② 한 화면에 HTTP 경로가 둘 — 코치 슬라이스는 `apiFetch`, 시세 슬라이스는 `axios`(`F004-fe-coach-panel` 회고) ③ 병합 · 파싱에 상시 테스트가 없다 — `apps/web` · `@repo/core` 에 러너가 없다. RN 도 같은 병합이 필요하다(`FE-REQ-034` 회고 §4) ④ 규칙 문서가 코드와 어긋났다 — `api-convention.md` 가 없는 `src/api` · `client.get` 을 예시로 들고, 트레이딩 차트를 `next/dynamic` 으로 적었다
- **2026-11-20**: `FE-REQ-071` 짝(휴대폰 PWA zone) — `@repo/web-shared/api` 에 로그인 계약 `signIn` 을 더함(셸 feature 에서 내림) — `apiFetch` 경유 그대로
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — 파일만 걸침 — `@repo/web-shared/api` 배럴에 안 읽은 수 조회(`apiFetch` 경유 — 직접 fetch 0). 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-13**: 서버 S3d 짝(루트 `requirements/specs/done/MONEY-S3d-identity-classify-usage-slice.md`) — `@repo/web-shared/api` 에 `countUsage` — `apiFetch` 를 지난다(축 하나 유지)
- **2026-11-12**: 서버 S3c 브랜치(짝 — 루트 `requirements/specs/done/MONEY-S3c-identity-my-data-slice.md`): lint 설정에 `@repo/fsd/danger-only-irreversible` 를 켰다(zone 다섯 · 패키지 다섯) — 빨강은 바로 위 주석에 되돌릴 수 없는 이유가 있을 때만
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`, 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md`) — 이 REQ 에 걸린 몫: zone · 도메인 `.eslintrc.json` 10곳(머리 주인 — `no-restricted-imports`)에 규칙 한 줄 `@repo/fsd/no-client-enum-export`. axios · motion 금지 무변경
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): 파일만 걸침 — `packages/web-shared/src/api/index.ts`(이 REQ 가 머리 주석 주인)에서 토큰 헤더(`authHeader()`)를 뺐다 · 로그인 여부 `useHasSession`. 토큰은 httpOnly 쿠키 · 같은 origin 이라 브라우저가 싣는다(`721063fc`). 화면 · 동작 무변경
- **2026-11-04**: 가계부 S1a(`MONEY-S1-household-entry`) — 변경 없음 기록 — `domain-household/.eslintrc.json` 이 axios · motion 금지 import 규칙을 저축에서 그대로 복사(`df45ae7d`)
- **2026-11-03**: MONEY-S1a — 이 REQ 에 걸린 몫(`c60f5bfb`): `domain-savings` lint 설정에도 `axios` · `motion/react` 금지 그대로(투자 패키지 설정 복사)
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 앱 프레임 · 프로바이더 · 프로필 메뉴를 zone 공용 레이아웃으로(설정 · 로그아웃 이동은 문서 이동)(`d8692621`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 3개(경로 이동 내용 무변경 0 · 수정 2 · 추가 1 · 삭제 0). 계약 · 동작 무변경
- **2026-11-02**: 파일만 걸침 — `apps/web/.eslintrc.json` 의 zone 규칙만 바뀜(`zonePaths` 복사 삭제, `FE-REQ-052` FR-5). 이 REQ 의 `axios` 금지 줄 무변경. 루트 `requirements/specs/done/MONEY-F0-domain-zones-slice.md`
- **2026-10-30**: 파일만 걸침 — `marketApi.search` 도 `apiFetch` · `readApiError`(axios 없음) — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-28**: `F000-api-error-normalize`(파일만 걸침) — `MarketApiError` → `ApiError` · `shared/api` 가 `apiError` 를 공개. 전부 `apiFetch` 경유 그대로. 동작 변화: 시세 쿼리(전역 기본값)가 4xx 를 더는 재시도하지 않는다
- **2026-09-22**: 신설 · 구현
