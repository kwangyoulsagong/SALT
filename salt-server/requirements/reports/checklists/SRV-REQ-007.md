# SRV-REQ-007 (서버 정리 — 삭제 · 동면) — 검증 체크리스트

- REQ: `requirements/specs/in-progress/SRV-REQ-007-server-cleanup-deletion-targets.md`
- 브랜치: `chore/adr-002-remnants` (`d344a50`) · 검증일: 2026-10-27
- 상태: **부분 완료** — 동면 FR-10 · 12 · 13 · 14 가 닫혔다. 삭제 FR-1 · 2 · 5 · 알림 FR-11 이 남았다
> **2026-10-29 전수 조사:** 위 상태 줄은 작성 당시 — 알림 FR-11 은 2026-10-28 닫힘(본문 표). 본문 표가 진실
- **전 영역 통합 기록**: 루트 `requirements/reports/checklists/F000-dormant-410.md`

## 1. 동면 (FR-10~14)

| FR | 내용 | 결과 | 근거 |
|---|---|---|---|
| FR-10 | 미션 · 포인트 · 업적 route 해제, 코드 · 모델 유지 | **pass** | `app.ts` 에서 `/api/missions` 등록 제거. `/api/users/points` · `/achievements` · `/dashboard` 는 `user.routes` 안이라 라우터 앞 410 으로 가림. `modules/mission/**` 4파일 · Prisma 4모델 그대로 |
| FR-11 | 알림 파이프라인 축소 | 미착수 | 범위 밖 — `notification` 컨텍스트 |
| FR-12 | 인사이트 랭킹 · 피드 해제 | **pass** | `/api/feed` 등록 제거 · `/api/investment-insight/top` 410. `/insights` 등 같은 라우터 경로 유지(401 실측) |
| FR-13 | 대시보드 해제 | **pass** | `/api/dashboard` 등록 제거. BFF 홈은 더 이상 부르지 않는다(`BFF-REQ-007` B절) |
| FR-14 | 410 + 1회 로그, 1주 유지 | **pass** · 1주 **대기** | 스크래치 서버 8경로 410 · 로그 7줄/7곳. 1주 잔여 0건은 2026-11-03 |

## 2. 되살리기 테스트 (수용 기준)

| 시도 | 결과 |
|---|---|
| `/api/missions` 를 목록에서 빼고 `mission.routes` 재등록 | **200** `{missions: [], pagination}` (소유자 토큰) · 다른 동면 경로는 410 그대로 · 되돌림(스크래치 사본이라 원본 무변경) |
| `/api/dashboard` 같은 방식 | **500** `DASHBOARD_FETCH_FAILED` — 라우터가 묶이지 않은 메서드를 넘겨 `this.service` 가 없다. **동면 전부터** 언제나 500(`feed` · `insight-ranking` 도 같은 모양). Open Questions 에 기록 |

## 3. 명령

`npm run build` · `npm run lint` · `npm test` 820 · `npm run test:layer-check` · 훅 사후 실행 4파일 exit 0. 원장 3종 · 스키마 무변경(마이그레이션 없음).

## 4. 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 1주 로그 잔여 0건 | 시간 게이트 | 2026-11-03 |
| 삭제 FR-1(레거시 모델) · FR-2(중복 워커) · FR-5(README) | 이번 범위 밖 — 마이그레이션 · BFF 워커 결정 필요 | 별도 슬라이스 |
| ~~FR-11 알림 축소~~ | **닫힘 2026-10-28** — 아래 | ~~F006 알림~~ |
| 동면 컨트롤러 `this` 결함 | 동면 코드 | 되살리는 PR |
| Prisma 모델 `\dt` 실측 | 스키마 무변경이라 `schema.prisma` 4모델 grep 으로만 | 삭제 FR-1 착수 시 |

## FR-11 알림 1종 (2026-10-28)

루트 `F000-notification-kind-gate` · `3320883`. 확인은 `SRV-REQ-008.md` 같은 날 절. 동면 `feed.service` 타입 수정은 410 뒤라 실행 경로 없음 — `build` 로만. 미검증: 없음

## 2026-10-29 REQ 전수 조사

- 머리 정정 블록: FR-2 대상 `src/workers/market-price-updater.worker.ts` 는 이미 없다 — 같은 일이 `workers/market.worke / FR-3 추적 빌드 산출물 24개 → **닫힘**: `git ls-files 'salt-server/src/**/*.js'` 0건 · `.gitignore` `d / 유지 목록의 `modules/market-intelligence` · `investment` · `news` · `portfolio` · `technical-in / 수용 기준 "`InvestmentNotification.type` 생성 값 2종" → **1종(`signal_update`)**, FR-11 2026-10-28  / **FR-15 추가(아래 표)** — `SRV-REQ-006` FR-33 이 넘긴 남은 이관(살아 있는 `modules/goals` · `investment-in

## 2026-10-30 — F000 레거시 모델 drop · 중복 워커 정정 (루트 `F000-legacy-cleanup`)

- **FR-1 닫힘** — 마이그레이션 `20261030160000_drop_legacy_ai_analysis`. 삭제 전 grep 0(스키마 · 첫 마이그레이션 제외) · 행 0 · 의존 뷰 0 · `pg_dump -Fc` + 복원 테스트 1회(139초 · 오류 0) · 원장 3종 전후 동일 · `User` 관계 필드 2 제거
- **FR-2 정정 → 닫힘** — 서버 `market-price-update` = `market_assets`, BFF 워커 = `investment_watchlist` · `portfolio_holdings`. 겹치는 쓰기 0. 실측 같은 시각 `market_assets` 29초 · 관심 목록 · 보유 5시간 20분(BFF 워커 미기동). 잡 유지 · `market.worker.ts` 주석 1줄
- 게이트: `prisma:generate` · `build` · `lint` · `test` fail 0 · `test:layer-check` · 상시 서버 재시작 `/health` 200 · 재시작 뒤 시세 잡 1초 안 갱신
- 미검증: BFF 워커 상시 실행(운영 구성 — `ADR-008`) · FR-5 README · FR-14 1주 로그(2026-11-03)

## 2026-11-10 — 장중 504(주인 `DB-REQ-017` 4회차)

- 쓰기 한 문장으로 — 검증 · 전후 수치는 `DB-REQ-017` 체크리스트(시세 300 · 캔들 실데이터 쓰기 확인)

## F017 단계 1c 수집 따라잡기 (2026-11-11, `feat/f017-s1c-collection`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 이 REQ 에 닿은 변경 | 충족 | `market.worker` 에 5분봉 따라잡기(`2-59/5`) · 추적 목록 스냅샷(00:10 · 부팅 · 놓친 회차) · 깸 구독 둘(`SRV-REQ-057` FR-2 · 6 · 7). 정기 5분봉 요청 288 → 200 · `npm test` 전체 · lint · build · 레이어 훅 사후(음성 대조 exit 2) |


## 2026-11-17 — F008 슬라이스 24 2단계 확인 3회차 — 기존 현상 둘 고침(장중 · 재기동 뒤 504, DART 014 재시도)(`feat/f008-slice24-s2-earnings-window`)

이 REQ 몫: 짝 — 시장 워커 부팅 실행이 cron 과 같은 락 · 하나씩(가격 먼저) · 가격 이력 보관 지우기 매시 :37(`DB-REQ-017` 같은 날)

| 항목 | 상태 | 근거 |
|---|---|---|
| 원인 좁히기 | 충족 | 운영 BFF 탐침(0.5초) × 재기동 6회 · 장중 회차 6분 · 워커 없는 새 서버 첫 요청 · 서버 CPU 프로파일 · `pg_stat_activity` 장기 쿼리 표본 · 쿼리 버퍼(`EXPLAIN ANALYZE BUFFERS`) |
| 예측 검증 | 충족 | `ruff` · `format` · `pyright` 0 · `lint-imports` 3 · `pytest` 전체 · 누수 · `tests/store` 실DB(새 가드 2) · 결과 같음 6조합 · 변이(옛 GROUP BY) 가드 깨짐 |
| 서버 검증 | 충족 | `build` 0 · `lint` 0 · `test` 1739/1739(새: 부팅 순서 · 락 2 · 풀 라우팅 5(진짜 node-cron) · 보관 지우기 · DART 영구 실패 경계) · `test:layer-check` · 변이 둘(락 · 라우팅) 깨짐 확인 |
| 실DB · 실회차 | 충족 | `markDisclosureMissing` 두 번 = 1행 · 뉴스 워커 실회차 014 두 건 `empty` · 다음 회차 다시 부름 0 |
| 정리 | 충족 | 확인용 임시 계정 앱 삭제 경로로(계정 1) · 초대 코드 0 · 프로파일 서버 끔 · 운영 서버 launchd 다시 등록(실험 중 약 2분 꺼짐) |

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 예측 수정의 운영 효과 실측(504 0) | 예측 배치는 머지된 main 실행 트리에서 돈다(`OPS-005`) — 지금 매시 · 장중 회차는 옛 쿼리. 효과는 쿼리 단위로 실측(읽기 4.5GB → 22MB) | 머지 · 매시 동기화 뒤 장중 패널 탐침(결함 줄 `패널 느림` · BFF 504 0) |
| 서버 쪽 수정 운영 실측 | 서버 · 뉴스 워커는 브랜치 코드로 재기동해 둠. 지우기 매시 :37 첫 회차 · 풀 나눔 효과는 예측 수정과 같이 봐야 갈린다 | 위와 같이 |

## 2026-11-19 — `WEB-perf-req-close-slice.md` 짝(파일만 걸침)

- `coach/infrastructure/PrismaCoachInsightStore.ts`(머리 주인) — 세 조회에 `EXCLUDE_FEEDBACK` · 접두사 없는 피드백 키 거절. 시험 `infrastructure/__tests__/feedbackRowsExcluded.test.ts` · 변이 · 실 DB(임시 사용자, 지움)
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: 루트 슬라이스 `requirements/specs/done/WEB-perf-req-close-slice.md` 검증 절

## 2026-12-02 코인 판단 입력 셋(`fix/srv-req-067-069-coin-judgment-inputs`)

- `salt-server/src/workers/market.worker.ts` — 작업 `crypto-sentiment-refresh` 등록(매시 :07 · 부팅 · 놓친 회차, `SRV-REQ-069`). 기존 시험 전부 통과(서버 `npm test` 2073 · `lint` · `build` · `test:layer-check`)
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: 주인 체크리스트 `salt-server/requirements/reports/checklists/SRV-REQ-067.md` · `068` · `069`
