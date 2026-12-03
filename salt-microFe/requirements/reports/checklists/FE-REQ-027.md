# FE-REQ-027 (F004 FUNC) — 검증 체크리스트

- REQ: `salt-microFe/requirements/specs/in-progress/FE-REQ-027-coach-recommendation-display-rules.md`
- 브랜치: `feat/fe-f004-coach-report` (base `main` `dbce6cf`) · 검증일: 2026-09-23 — 코치 리포트(슬라이스 15)
- 상태: **부분** — 리포트에 걸린 FR 만. 패널 · 상세 분석 쪽 FR-80~95 는 슬라이스 4 · 6 에서 구현됐지만 이 체크리스트가 없었다(아래 §2 에 위치만 적는다)
- 루트: `requirements/reports/checklists/F004-fe-coach-report.md`

## 1. 리포트

| FR | 판정 | 위치 · 근거 |
|---|---|---|
| FR-1 · 2 | **pass** | `entities/coach/lib/renderGate.ts` `passesRecommendationGate` — 서버 `renderable` 그대로, `true` 인데 3종 · `scoreNote` 가 비면 그리지 않고 `console.warn`(개발) |
| FR-3 | **pass** | 위 파일 — 순수 함수. 종목 판단 게이트는 계속 `JudgmentSummary` 가 판별 union 으로 한다 |
| FR-4 | **pass** | 우회 prop · 플래그 · 환경변수 0 |
| FR-5 | **pass** | 막힘 사유 3종 → `COACH_MESSAGES.blocked`(`satisfies` 로 누락 컴파일 실패) |
| FR-6 | **pass** | 면책 없는 리포트는 BFF 가 `unavailable` → 한 줄 안내 |
| FR-7 | **pass** | `scoreNote` 없으면 게이트 실패 → 점수 없음 |
| FR-10~12 · 14 | **pass** | 점수 · 성적 · `priceGap` 표시만. 계산은 포맷(% · 부호 · 기간 `168h → 7일`)뿐 |
| FR-15 | **pass** | `staleHours` 서버 값 그대로 |
| FR-21 · 24 | **pass(grep)** | 추가 문구에 금지 표현 0 — "당신은" · "패닉셀러" · "실수" · "잘못" · "확실" · "보장" · "100%" · "목표주가" · "예상 수익률" |
| FR-22 · 23 | **pass** | `factCode` · `conditionCode` · `excluded.reasonCode` · `blockedReason` · `signalType` 매핑, 없으면 줄 없음 |
| FR-26 | **pass** | 익절 표 캡션 "내 보유 기록에 규칙을 적용한 가격 · 예측 아님" |
| FR-30~32 | **pass** | 주문 · 외부 링크 0 |
| FR-40 · 41 | **pass** | 쿨다운 길이 상수 없음 — `generation-status.retryAfterSeconds` 로 버튼 · 남은 시간 |
| FR-42 | **pass(코드)** | 1초 표시 타이머, 0 이면 `generation-status` 재조회 |
| FR-43 | **pass(코드)** | 429 본문 `retryAfterSeconds`(없으면 `Retry-After`) → 타이머. 토스트 0 |
| FR-44 | **pass** | mutation `retry: 0` · ref 연타 가드 |
| FR-45 · 46 | **pass(테스트 · 코드)** | `readGenerationOutcome`(`@repo/core`, 6 테스트) · 중단 조건 완료 · 실패 · 언마운트 · 15회 |
| FR-60 | **다르게** | 조회가 클라이언트 — 토큰이 `localStorage`(`FE-REQ-013` 전). 상세 분석과 같은 사정 |
| FR-70 | **pass(코드)** | `degradedFields` 의 블록만 "불러올 수 없음" |
| FR-71 | **부분** | "아직 추천이 없습니다" + [새로 생성]은 헤더에 늘 있다 |
| FR-72 · 94 | **pass(코드)** | 막힘 = 상단 안내 + 회색 상자. 오류 경계로 가지 않음 |
| FR-73 | **해당 없음** | 리포트의 `explanation` 은 `renderable:true` 에만 있고 늘 있다 |
| FR-50~54 · 61 · 62 | **미착수** | 피드백 · 주문 전 계산 · 성향 |

## 2. 패널 · 상세 분석 (슬라이스 4 · 6 — 위치만)

FR-80~93 · 95 는 `FE-REQ-026` 체크리스트 §2 · §5 가 근거다. FR-95(`TrackCaseList`)는 추천 근거 상세 전이라 미착수 → **2026-10-30 pass** (아래 슬라이스 17).

## F011 슬라이스 7d · 7e — 리포트에 국내 미러 섹션 (2026-10-26)

- `/coach/report` Playwright 1280(고정 응답): 국내 미러 섹션 정상 · 404 섹션 없음 · 빈 원장 한 줄 · 리스크 예산 다섯째 줄. 페이지 에러 0 · 가로 스크롤 없음. 번들 130 kB 그대로(패널 뺀 빌드와 같음). 세부 `FE-REQ-041` 체크리스트
- 미검증: 실데이터 화면(국내 거래 0건) — 국내 매도 기록 뒤 1회


- 2026-10-26 F011 7f: 리포트에 국내 복기 섹션 — Playwright 소유자 1 · 비소유자 0

## F009 슬라이스 9 (2026-10-29)

- F009 슬라이스 9 — FR-83(`formatRatio` 는 부호 없는 몫만) 준수: 흔들림 몫 · 비중에만 썼고 음수 몫은 부호 대신 "N% 줄임" 글자 + 절댓값. 같은 파일에 덮은 몫 전용 `formatCoveredRatio`(내림)를 따로 뒀다 — `formatRatio` 반올림은 적중률 · 비중에 맞아 고치지 않았다(주인 `FE-REQ-026`)

## 2026-10-29 REQ 전수 조사

- 머리 정정 블록: FR-60 "조회 · 카드 · 성적표는 서버 컴포넌트" → 클라이언트 React Query 로 다르게 구현(`CoachReport.tsx` `"use client

## F004 슬라이스 17 — 판정 근거 상세 (2026-10-30)

| FR | 결과 | 근거 |
|---|---|---|
| FR-95 | **pass** | `SignalCaseColumns` 가 `CaseColumn` 하나를 두 번 — 크기 · 위계 · 행 모양이 코드상 같다. 1440 같은 너비 · 390 위아래(실화면, 코인 · 국내 그룹). 이름은 `TrackCaseList` 아님 · `tone` 대신 머리 글 |
| FR-94 | 무변경 | 판정 근거 상세 실패는 "불러올 수 없어요" 한 줄(오류 경계 아님, route 500 확인) |

## 2026-10-30 — F004 슬라이스 18 설정 화면

| FR | 확인 |
|---|---|
| FR-62(다르게) | `useEditCoachProfile` 무효화 → 저장 뒤 `/investments/BTC` 첫 모드가 장기 |
| FR-82 | 모드 스위치 코드 무변경(`history.replaceState` 만) |

미검증 · 범위 밖: 없음

## 2026-11-02 — MONEY-F1(`FE-REQ-053`) 투자 zone 분리 · 홈 카드

- MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 2개(경로 이동 내용 무변경 1 · 수정 1 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행(바뀐 TS 전부) · 실화면 — `salt-microFe/requirements/reports/checklists/FE-REQ-053.md` §2

- 2026-11-02 MONEY-F1 후속 — `c5ec66ed` — 코치 리포트 맨 위 "내 보유" 패널(`HoldingsPanel` — 보유 요약 + 매입가 숨김, 사용자 결정). 리포트가 unavailable 이어도 보인다(카드 단위 격리 그대로). 실화면 숨김 끔 손익률 · 켬 숨김 + 물음 줄 · 넘침 0

## 2026-11-10 — 투자 머리 메뉴 · 레일 복원 · 포트폴리오(주인 `FE-REQ-069`)

- 확인은 `FE-REQ-069` 체크리스트(실화면 24칸 · 넘침 0 · axe 0 · 운영 빌드 · zone 전환 9/10)

## 2026-11-17 — F017 v4 순서 6 화면 정리(파일만 걸침)

- 코치 리포트 — 목표 비중 패널 삭제 · 매매 거울 코인 · 국내 한 패널(세그먼트) · 월간 돌아보기 펼침 하나 · 위험 예산 한 줄(넘을 때만 강조) · 추천 카드 점수 n/100 줄 삭제(F017 v4 순서 6 · `FE-REQ-064` FR-12)
- 확인: `pnpm check-types` · `lint` · `test` 통과 · 투자 zone 운영 빌드 · 실화면 1440 · 390 · 360(임시 사용자 실로그인) — 본문 `FE-REQ-064` 체크리스트 같은 날 절
- 미검증: 없음(이 REQ 몫)

## 2026-11-20 `FE-REQ-074` 걸침

- [x] 코치 리포트 위젯 "‹ 투자" 에 표지 클래스(`reportBack`)만 — 휴대폰 `/m` 에서 머리와 겹쳐 숨긴다. 데스크톱 변화 0 — 확인은 `checklists/FE-REQ-074.md`(390 · 360 측정 · 1280 데스크톱 대조)
