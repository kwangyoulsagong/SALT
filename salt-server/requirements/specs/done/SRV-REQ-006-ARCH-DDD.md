---
id: SRV-REQ-006
area: srv
kind: ARCH
title: "서버 > DDD 전환 구조 정의"
priority: critical
labels: [구조 정의, architecture, ddd, refactoring, layer-check, migration]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

서버 코드를 기술 종류별 묶음에서 업무 영역별 묶음으로 바꾸는 구조를 정의한다.

영역 이름은 프론트와 똑같이 맞추고, 정해 둔 의존 방향을 어기면 저장할 때 바로 막는다. 영역 목록은 `server-architecture.md`에 있다.

## Requirements

### 폴더 구조 (FR-1~5)

- 영역마다 `domain`, `application`, `infrastructure`, `presentation` 네 층을 둔다.
- 모든 영역이 같이 쓰는 것은 `shared`에 둔다.
- 여러 영역을 묶기만 하는 영역은 `application`과 `presentation`만 둔다. 홈 브리핑 영역은 `SRV-REQ-029`로 넘겼고 온보딩 영역은 없앴다.
- 다른 영역은 `application/api`에 공개한 것만 쓸 수 있다.
- 주기 작업은 실행 시점과 중복 방지만 맡고, 일은 `application`에 시킨다.

### 의존 규칙 (FR-10~13)

- `domain`은 다른 층, 다른 영역, DB·웹·검증 라이브러리를 몰라야 한다.
- `application`과 `presentation`은 `infrastructure`를 직접 쓰지 않는다.
- `shared`는 특정 영역을 몰라야 한다.
- 목록에 없는 영역 폴더는 만들 수 없다.
- 편집기 훅과 린트가 같은 규칙표 하나를 쓴다.

### 공통 타입 (FR-20~24)

- 금액은 `Money`로 다루고, 원 단위 반올림은 응답 직전에 한 번만 한다.
- 수량, 사용자, 종목, 자산 종류, 한국 날짜도 전용 타입을 쓴다.
- 업무 오류는 공통 오류 타입 하나로 만들고, HTTP 상태 변환은 한 곳에서 한다.
- DB 연결, 외부 호출, 내부 이벤트, 예약 실행은 `shared`에 둔다.

### 옮기는 순서 (FR-30~37)

- `shared`를 먼저 만든다. 새 영역은 각 기능 작업에서 만든다.
- 코치 영역은 보유, 시세, 뉴스의 공개 API와 계산 테스트를 먼저 만든 뒤 합친다.
- 남은 목표, 투자 인사이트, 사용자 코드는 `SRV-REQ-007` FR-15가 맡는다.
- 꺼 둔 기능은 옮기지 않고 연결만 끊는다.
- 옮기는 동안 기존 API 주소는 그대로 동작해야 한다. 바꿀 때는 프론트가 먼저다.
- 영역 하나씩 커밋하고, 임시로 둔 연결 파일은 끝나면 지운다.

### 유스케이스 (FR-40~44)

- 서비스 이름은 동사로 시작하고, 하나가 한 가지 일만 한다.
- 트랜잭션은 `application`에서만 열고, 그 안에서 외부를 호출하지 않는다.
- 목록과 합계는 조회 전용으로 읽는다.
- JSON 안의 값으로 검색하지 않는다.

### 옮기면서 지킬 것

- 계산 결과가 바뀌지 않는지 테스트로 확인한다. 데이터가 비어 있어서 응답을 비교하는 방식은 쓸 수 없었다.
- 성능이 나빠지지 않았는지 전후를 재고, 커밋마다 빌드가 통과해야 한다.
- DB 구조는 바꾸지 않는다.

### 이 구조를 고른 이유

- 새 계산 기능을 둘 자리가 영역으로 정해진다.
- 금액 규칙을 담을 곳이 생긴다.
- 프론트와 이름을 맞출 수 있다.
- 전체를 층으로만 나누는 방식은 업무가 흩어지고, 모듈 안에서만 층을 나누는 방식은 모듈끼리 뒤엉키는 것을 막지 못한다.

## Changelog

- 구현: `.claude/hooks/layer-check.mjs` · `layer-rules.cjs` · `eslint.config.mjs` · `application/api/index.ts` · 확인 grep(`@prisma/client` · `express|zod` · `application` → `infrastructure`) · `toKrwInteger()` 는 `presentation` 만
- **2026-12-03**: 새 스펙 형식으로 다시 씀
  - 전환 이유: `src/modules` 18개 도메인의 God 서비스(`investment-insight/` 12파일), `profit-plan.service.ts` 의 `Float` 산술(`currentPrice * 0.94`), `behavior-coach` 의 직접 import, 트랜잭션 경계 없음, `payload.kind` JSON 필터
  - 당시 열린 질문: `Float` 원장 승격 시점(`DB-REQ-007`), `investment-insight` 분배, DI 방식, 조합 엔드포인트
- **2026-12-02**: `pacer.ts` `slowDown(startedAt)` · 선택 `adaptive`(`SRV-REQ-071`). 파일만 걸침 `news.test.ts` `coinNames`(`SRV-REQ-072`)
- **2026-11-20**: 시세 등락 기준 정정(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`) — "24시간" → "전일 대비 · 당일". 계약 변화 0
- **2026-11-18**: `pacer.ts` 나이 들이기(`agingMs`, `SRV-REQ-057` FR-9)
- **2026-11-16**: `news.test.ts` 조립 `gap`(`SRV-REQ-057` FR-8)
- **2026-11-14**: `news.test.ts` 조립 `aiBody`(`SRV-REQ-058`)
- **2026-11-11**: `pacer.ts` `pauseUntil` · `maxInFlight`(`SRV-REQ-057` FR-3)
- **2026-11-10**: `upsertCandles` 를 한 문장 `INSERT … ON CONFLICT` 로(`DB-REQ-017` `c602e97c`)
- **2026-11-09**: 기사 본문(`SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068`) — `news` 테스트 `findHead` · `body`
- **2026-11-06**: 서버 S3a — 훅 레지스트리에서 `onboarding` · `notification` 은퇴(`81b418c4`, `MONEY-S3a-identity-shell`)
- **2026-11-04**: lint `no-restricted-syntax` 로 DB 오류 코드 분기 차단(`DEV-001` FR-3)
- **2026-11-02**: `shared/lib/josa.ts`(`es-hangul`) 추가. `F008-explain-citations-slice.md`
- **2026-10-30**: `DomainError` `details`(`36368363`, `F000-asset-search-slice.md`) · `ExchangeQuotePort.weeklyCandles`, 캔들 404 → `UnknownMarketSymbolError`(`F004-chart-week-tab-slice.md`)
- **2026-10-29**: 전수 조사 — FR-3 · FR-33 정정
- **2026-10-28**: 캔들 404 → `UnknownMarketSymbolError`(`f74c34f`)
- **2026-09-18**: FR-32(`coach` 통합) 닫힘. 회고 `requirements/reports/retrospects/SRV-REQ-006.md`
- **2026-09-11**: 구현 후 정정(`ledger` 는 `DB-REQ-005`~`008` · `SRV-REQ-012`~`015`, `tax` 는 `SRV-REQ-016`~`019` 몫) — FR-12(`no-restricted-imports` → 커스텀 규칙, 프론트 `FE-REQ-009` FR-21 과 같은 방식) · FR-22(`FORBIDDEN` 추가, 남의 거래 403) · FR-31(각 기능 REQ 로) · FR-32(선행 FR-32a · 32b) · 동작 동일성(특성화 테스트). 동시 진행 `FE-REQ-009`, 후속 `SRV-REQ-007`
