---
id: SRV-REQ-049
area: server
kind: ARCH
title: "플랫폼 > S4~S7 투자 서비스 이전 구조 정의 — portfolio · market + 수집 워커 · coach 와 Express 종료(기능 추가 0)"
labels: [스키마 정의, 플랫폼]
priority: medium
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-006-server-msa-kotlin.md
---

## Summary

투자 서비스(portfolio · market + 수집 워커 · coach)를 Kotlin 으로 옮기고 Express 를 끝내는 단계 S4~S7 을 정의한다. 투자는 동결이라 동작을 바꾸지 않고 옮기기만 한다.

합격 기준은 골든 JSON · 그림자 실행 차이 0이다. 단계마다 옛 코드를 바로 지워 이중 언어 기간을 줄인다.

---

## Data Definition

### S4 portfolio (FR-1)

- 보유 재계산 · 평가 · 리스크 레이더.
- 그림자 비교에서 평가금 · 평단을 소수점까지 비교한다.
- `TransactionRecorded` 를 발행한다.

### S5 market (FR-2)

| 항목 | 내용 |
|---|---|
| 범위 | 시세 · 캔들 · 검색 · 관심 종목 · 종목 뉴스 · 휴장일 |
| 수집 | KIS · 업비트는 별도 프로세스 `market-ingest`. API 서버와 따로 죽고 산다(2026-10-09 · 10-20 국내 일봉 멈춤 의존을 끊는다) |
| 레이트 리미터 | KIS 초당 약 2건은 Resilience4j 레이트 리미터. S5 첫 외부 호출(KIS · 거래소)에 인스턴스를 건다. 재시도는 조회(GET)에만 |
| 주문 | 조회 TR 만. 주문 클라이언트 0 테스트 유지 |

### S5 이벤트 · 뷰 (FR-3)

- `DailyCandleClosed` 를 발행한다.
- export 뷰(`DB-REQ-036` FR-7).

### S6 coach (FR-4)

- 유스케이스 33개를 묶음별로 옮긴다.
- 판정 엔진은 백테스트 스크립트로 같은 입력 → 같은 출력 전수 비교.
- 그대로 두는 것: 근거 3종 렌더 게이트 · 판정 원장 불변 · 소유자 전용 전망 · 금지 표현 검증기 · LLM 비용 상한 · 신선도 게이트.
- `CoachExplainer` 포트 뒤 Spring AI. 금액 · 수량 프롬프트 0.
- content 법적 선 검사기(`LegalLine`, Kotlin)와 코치 말투 검증기(Express `languageGuard.ts`)를 이때 한 모듈로 묶는다.

### S6 해설 스트림 (FR-5)

- 해설 SSE 를 SseEmitter 로. BFF 중계는 무변경.

### S7 Express 종료 (FR-6)

- launchd `com.salt.server` 를 내리고 Compose 로.
- 동면 410 응답은 BFF 로 옮긴 뒤 옛 서버에서 삭제.
- `salt-server/src/**` 삭제는 마지막 스위치 1주 뒤.

### 옛 코드 삭제 (FR-7)

- 단계마다 옛 코드를 바로 삭제한다(이중 언어 기간 최소화).
- 단계별 체크리스트에 "삭제한 줄 수"를 기록한다.

### 계약 영향

- `BFF-REQ-045` · `DB-REQ-036` · `FC-REQ-025` · 투자 동결(FEATURE-015 배경)

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 남은 확인(수용 기준, 모두 미충족): 단계별 골든 JSON 차이 0 · 그림자 실행 1주 무차이. 수집 프로세스 강제 종료 시 API 서버 정상 응답(`degraded` 만). 판정 엔진 백테스트 전수 동일. 주문 경로 0 테스트 유지
  - 구현(S4a, 2026-11-26, 루트 `requirements/specs/in-progress/MONEY-S4a-portfolio-plan-slice.md`): FR-1 중 밴드 적립(plan) — Kotlin `services/portfolio` 네 층 · `/api/plan` 다섯 경로(응답 키 · 순서 · 오류 코드 · 상세 키 옛것과 같다) · Flyway `portfolio.V1__baseline`(plan 표 둘) · 내 데이터 `portfolio`. 보유 · 거래 · 평가는 S4b~
  - 구현(FR-7, S4a): 옛 Express `src/plan` 삭제(2,246줄) · Prisma 모델 둘. 그림자 0(읽기 경로가 빠진 주를 쓴다 — 은퇴 경로)
  - 구현(S2c 앞당김, 2026-11-06): S6 몫 하나 — `services/coach/infrastructure` 에 아웃박스 표만(Flyway coach V1). S6 는 이 모듈을 네 층으로 키우고 V2 부터 업무 표
  - 확인(S4a): 옛 표 drop 적용(사용자 "베스트케이스로 결정" — 덤프 `~/salt-backups/2026-11-26-public-plan-tables-before-drop.dump` · 복원 시험) · 지연 재측정 `/plan/weekly` p95 5ms · 설정 실화면
  - 배경(2026-11-03): `SRV-REQ-043`(S0, done)에서 넘겨받음 — S5 첫 외부 호출(KIS · 거래소)에 Resilience4j 인스턴스를 건다. 기본값은 이미 있다(`application.yml` 재시도 3 · 서킷 · `kis` 2건/초, 테스트 `외부 호출 기본값`)
  - 배경(2026-11-05): 금융 팁 S2a(`MONEY-S2a-tips-content`, 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md`)가 남긴 몫 — 지금은 꼴을 옮겨 적은 두 벌
- **2026-11-26**: S4a 옛 표 drop 적용(사용자 "베스트케이스로 결정" — 덤프 `~/salt-backups/2026-11-26-public-plan-tables-before-drop.dump` · 복원 시험) · 지연 재측정 `/plan/weekly` p95 5ms · 설정 실화면
- **2026-11-26**: **S4a 구현 2026-11-26** — to-do → in-progress. FR-1 중 밴드 적립(plan): Kotlin `services/portfolio` 네 층 · `/api/plan` 다섯 경로(응답 키 · 순서 · 오류 코드 · 상세 키 옛것과 같다) · Flyway `portfolio.V1__baseline`(plan 표 둘) · 내 데이터 `portfolio`. FR-7: 옛 Express `src/plan` 삭제(2,246줄) · Prisma 모델 둘. 그림자 0(읽기 경로가 빠진 주를 쓴다 — 은퇴 경로). 보유 · 거래 · 평가는 S4b~. 루트 `requirements/specs/in-progress/MONEY-S4a-portfolio-plan-slice.md`
- **2026-11-06**: 서버 S2c(notification, 루트 `requirements/specs/done/MONEY-S2c-notification-slice.md`): S6 몫 앞당김 하나 — `services/coach/infrastructure` 에 **아웃박스 표만**(Flyway coach V1). S6 는 이 모듈을 네 층으로 키우고 V2 부터 업무 표
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`, 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md`) — 이 REQ 에 걸린 몫: 금융 팁 S2a 가 남긴 몫: content 법적 선 검사기(`LegalLine`, Kotlin)와 코치 말투 검증기(Express `languageGuard.ts`)를 **S6 코치 이전 때 한 모듈로**(FR-4 와 같이). 지금은 꼴을 옮겨 적은 두 벌
- **2026-11-03**: `SRV-REQ-043`(S0, done)에서 넘겨받음 — **S5 첫 외부 호출(KIS · 거래소)에 Resilience4j 인스턴스를 건다.** 기본값은 이미 있다(`application.yml` 재시도 3 · 서킷 · `kis` 2건/초, 테스트 `외부 호출 기본값`). 재시도는 조회(GET)에만
- **2026-10-30**: 신규(to-do)
