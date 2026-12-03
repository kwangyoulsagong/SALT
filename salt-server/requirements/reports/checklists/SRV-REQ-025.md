# SRV-REQ-025 (F004 API) — 검증 체크리스트

- REQ: `salt-server/requirements/specs/in-progress/SRV-REQ-025-coach-detail-api.md`
- 브랜치: `feat/f004-symbol-judgment`(PR #48, `6f701b4`) → `feat/f004-zone-gauge`(PR #49, `ebadcf9`) · 검증일: 2026-09-21
- 작성: 2026-09-22 (backfill — 루트 체크리스트 두 개와 `src/coach` 코드에서 옮겼다. 새로 돌린 검증은 없다)
- 상태: **부분 완료** — 종목 경로 계약(FR-40~47) · **explain · preflight**(FR-11 · 12 · 14 · 20 · 50~52, 슬라이스 10) · **성적표 그룹**(FR-15 · 53, 2026-09-23 슬라이스 11) · **코치 상세**(FR-1~9 · 16~18, 2026-09-23 슬라이스 12) · **쿨다운 · 프로필**(FR-10 · 13 · 48, 슬라이스 13)이 닫혔다. 남은 것은 FR-19(부분) · 31 · 54
- **전 영역 통합 기록**: 루트 `requirements/reports/checklists/F004-symbol-judgment.md` · `F004-zone-gauge.md`

판정 정의는 `SRV-REQ-024.md` 체크리스트 머리와 같다.

## 1. 기존 경로 확장 · 신규 경로 (FR-1~20)

| FR | 내용 | 판정 | 비고 |
|---|---|---|---|
| FR-1~9 | 저장 추천 응답의 게이트 · `scoreNote` · `disclaimer` · `excluded[]` · `behaviorFacts` · `conditionCode` | **pass** (2026-09-23) | §8. `GET /api/coach/detail`. FR-3 의 `null` 경로는 생기지 않는다 — 매핑이 계산식(`coach.<action>`)이라 늘 객체이고, 표본 0 이 막힌다(FR-43 과 같은 사정) |
| FR-10 | generate 쿨다운 429 | **pass** (2026-09-23) | §9. 202 비동기 · 429 + `Retry-After` + `retryAfterSeconds` · `/api/coach/generation-status` |
| FR-11~12 | explain 인증 · rate limit | **pass** (2026-09-22) | §6. 인증은 라우트 순서를 바꿔 `authMiddleware` 뒤로, 분당 10회는 유지 |
| FR-13 | profile 영속화 | **pass** (2026-09-23) | §9. `unsupportedPersistedFields` 제거 — BFF 는 `?? []` 로 읽어 깨지지 않는다 |
| FR-14 | preflight 차단 필드 금지 | **pass** (2026-09-22) | 추가 필드는 `stopLossRate` · `maxLossOfTotalRate` 뿐 |
| FR-15 | `signal-performance?groupBy=signalType` · 무인자 하위 호환 | **pass** (2026-09-23) | §7. 응답 모양이 다른 두 계약이라 쿼리로 갈랐다. `/api/coach/scoreboard` 가 같은 표 |
| FR-16~18 | `gapFromCurrent` · `factCode` · `staleHours` | **pass** (2026-09-23) | §8. `profit-plan` `stages[].gapFromCurrent` · `behavior-coach` `warnings[].factCode`/`params` 는 **추가만**. `staleHours` 는 payload `generatedAt` 기준(행이 덮어쓰기라 `createdAt` 은 첫 생성 시각) |
| FR-19 | 금액 원 단위 정수 | **부분** | preflight `maxLossAmount` 만(2026-09-22). 상세의 `behaviorFacts[].amountKrw` 는 늘 `null`(세 판정이 금액을 세지 않는다). 가격선은 호가 통화 가격이라 이 FR 의 대상이 아니다 |
| FR-20 | Swagger explain public 표시 제거 | **pass** (2026-09-22) | `bearerAuth` · 401 · 429 · `renderable:false` 설명 |

## 2. 하위 호환 (FR-30~32)

| FR | 내용 | 판정 | 비고 |
|---|---|---|---|
| FR-30 | 필드 추가만 · 예외는 종목 경로 `confidence` | pass (종목 경로) | 종목 경로는 `modes` · `gaugeTrackRecords` · `disclaimer` 추가, `modeDecision` · `dualDecision` 유지. explain **요청** 스키마에서 필수 `confidence` 도 빠졌다 — `z.object` 가 모르는 키를 버려 보내던 쪽은 깨지지 않는다 |
| FR-31 | BFF 프록시 대상 계약 테스트 | 미착수 | 유닛 · 유스케이스 테스트만 있다 |
| FR-32 | explain 인증 시 BFF 토큰 전달 | **pass** | BFF 가 먼저 보내고 있었다(`app-ai-coach.service.explain`). 실측 BFF 경유 200 |

## 3. 종목 판단 계약 (FR-40~54)

| FR | 내용 | 판정 | 위치 |
|---|---|---|---|
| FR-40 | `modes.scalp` · `modes.longTerm` 항상 | pass | `GetSymbolCoach` |
| FR-41 | `confidence` 제거 (`modes` · `modeDecision` · `dualDecision`) | pass | `ModeDecision` 타입에서 제거(`policy/modeDecision.ts`). **BFF `mapDecision` 은 `undefined` 를 옮긴다** — `BFF-REQ-025` |
| FR-42 | 모드마다 `renderable` · `blockedReason` 항상 · 200 | pass | `lib/judgmentTrack.ts` `attachJudgmentTrack` |
| FR-43 | 표본 0 `{sample: 0, winRate: null}` ↔ 매핑 없음 `null` | pass | `summarizeJudgmentTrack`. 매핑이 계산식이라 `null` 경로는 생기지 않는다 |
| FR-44 | `zone` 판별 union · `stages` 3개 · `lower ≤ mid ≤ upper` · 예측 필드 0건 | pass | `policy/zone.ts` — 정렬로 못 박음 |
| FR-45 | `validity.code` 유일한 출처 | pass | `VALIDITY_CODE` |
| FR-46 | 게이지 표본 0 은 빠짐 · < 20 `lowSample` | pass | `toGaugeTrackRecord` |
| FR-47 | `disclaimer` 항상 | pass | `JUDGMENT_DISCLAIMER` |
| FR-48 | `mode` 없으면 `defaultMode` → `scalp` | **pass** (2026-09-23) | §9. `GetSymbolCoach` — 요청 → 프로필 → `scalp`. 실제 DB 로 `long_term` 저장 → `mode` 없는 요청이 `long_term` |
| FR-49 | `preview=true` 에서 `zone` · 게이지 생략 가능 | 범위 밖 | 슬라이스 2 가 뺐다. 지금은 `preview` 에서도 `zone` 을 싣는다(REQ Changelog — 생략은 허용일 뿐) |
| FR-50~52 | explain 미렌더 시 LLM 미호출 · `newsSummary` ≤ 5 · preflight `stopLossRate` / `maxLossOfTotalRate` | **pass** (2026-09-22) | §6 |
| FR-53 | 성적표 `returnDistribution` · `hits` · `misses` | **pass** (2026-09-23) | §7. 구간 6개 + 사분위수. **`horizonDays` 는 30 고정이 아니라 그룹의 관찰 기간**(단타 1 · 장기 30) — 아래 "다르게" |
| FR-54 | 관심 종목 응답에 판단 필드 없음 | 미착수 | 두 슬라이스가 watchlist 를 건드리지 않았다. 확인하지 않았다 |

## 4. 집계

| 판정 | FR 수 |
|---|---|
| pass | 34 (FR-30 종목 경로 · FR-40~47 · FR-11 · 12 · 14 · 15 · 20 · 32 · 50 · 51 · 52 · FR-1~9 · 16~18 · **FR-10 · 13 · 48**) |
| 다르게 | 1 (FR-53 — `returnDistribution.horizonDays` 를 그룹 기간으로) |
| 부분 | 1 (FR-19 — preflight 만) |
| 미충족 | 0 |
| 범위 밖 | 1 (FR-49) |
| 미착수 | 2 (FR-31 · FR-54) |

> 2026-09-23 정정: 슬라이스 11 시점 미착수는 15 가 아니라 **16** 이었다(FR-1~10 이 10개). 이번 12개가 빠져 4 다.

## 5. 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| BFF 가 새 필드(`modes` · `zone` · `gaugeTrackRecords`)를 전달하는지 | BFF 슬라이스 전이다 | `BFF-REQ-023~025` |
| `SymbolCoachResult.assetType` | 응답에 없다 | F004 후속 |

## 6. 슬라이스 10 — explain · preflight (2026-09-22, `feat/server-f004-followup`)

| 확인 | 결과 |
|---|---|
| explain 무토큰 | **401**(전: 200 공개) |
| explain 판단 미렌더 | BTC 두 모드 **LLM 호출 0 · 26ms / 6ms** 200 `{renderable:false, blockedReason:"insufficient_sample"}` — 로컬 판단 표본이 없다 |
| explain 렌더 경로 | 단위 테스트 3(막힘 2 · 렌더 1: 성적표 · 실패사례 · `validity` · 판단 경로 면책 · signal 전달 · `expectedReturn` 0) |
| preflight `stopLossRate` | BFF 경유 −3% → `stopPrice` 110,580,000 · `maxLossAmount` 15,000(정수) · `maxLossOfTotalRate` 0.00141. `stopPrice` 가 있으면 그것이 이긴다. 없으면 셋 다 `null`. 양수 400 |
| 게이트 | `npm run build` · `npm test` **262 pass** · eslint `src/coach` · `test:layer-check` |

### 판단

- **면책을 판단 경로 문장으로 바꿨다.** 모델이 쓴 면책은 확신 표현이 섞일 수 있고, 같은 카드의 두 면책이 다르면 안 된다
- `maxLossOfTotalRate` 는 기존 `maxLossRate` 와 **같은 값**이다(분모가 이미 진입 후 총 평가금액). 뜻이 드러나는 이름을
  더하고 옛 이름은 하위 호환으로 남겼다
- 스펙의 `source: 'llm' | 'rule'` 은 싣지 않았다 — 서버에 규칙 기반 해설이 없다(실패하면 프론트가 규칙 문장을 그린다)

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| ~~LLM 을 실제로 부르는 렌더 경로~~ | ~~로컬 판단 표본이 20 미만~~ | **2026-09-23 닫힘** — 표본 시드로 실측(§7) |
| explain abort 실측 | 끊김 후 Gemini 중단은 서버 로그로만 보인다 | 관측성 계측 |
| ~~`newsSummary` 뉴스 수 상한 실측~~ | — | **2026-09-23 닫힘** — 뉴스 1건 → 1줄(§7) |
| PM 프로토타입 | explain 인증으로 공개 데모가 깨진다(스펙 Open Questions) | PM 확인 |

## 7. 슬라이스 11 — 성적표 그룹 · 표본 시드 (2026-09-23, `feat/server-f004-coach-report`)

| 확인 | 결과 |
|---|---|
| `GET /api/coach/scoreboard` | 200 · 23ms · 그룹 8 · `status: ok` · 무토큰 **401** |
| `?groupBy=signalType` | 200 · 10ms · 같은 표. `groupBy=symbol` 은 **400** |
| 무인자 하위 호환(FR-15) | 옛 키 그대로 — `sampleCount` · `winRate` · `avgReturn` · `maxDrawdown` · `samples` |
| 분포 무손실 | 그룹 8개 전부 **구간 합 = 표본 수**. 경계 11개에서 SQL 과 `returnBucketCode` 전부 일치 |
| 적중/실패 동등(FR-161) | 키 집합 동일 · 상한 3 · `event` = 그룹 키 |
| 쿼리 · 계획 | 2회(그룹 집계 · `ROW_NUMBER()` 사례). 248행에서 Seq Scan · 1.45ms · 0.39ms |
| 표본 시드 | 240건 삽입 → 재실행 0건(자정 앵커 + `(symbol, mode, judgedAt)` 유니크). 8그룹 `gateOpen` |
| explain 렌더 경로 | `renderable: true` · **2.73s** · `trackRecord`(표본 32) · `failureCases` 3 · `newsSummary` 1줄 · `expected*` 0건 |
| 게이트 | `npm run build` · `npm test` **274 pass** · `eslint .` · `layer-check` 8파일 |

### 판단

- **`horizonDays` 를 30 고정으로 두지 않았다("다르게").** 계약 초안은 리터럴 30 이었으나 단타
  관찰 기간은 24시간이다. 30 이라고 쓰면 단타 그룹의 분포가 거짓이 된다 — 그룹 키가
  `<mode>.<action>` 이라 기간이 확정되므로 그룹이 자기 기간을 말한다. `trackRecord.horizonHours`
  와 같은 출처(`JUDGMENT_HORIZON_MS`)다
- **그룹은 판단 스냅샷에서 온다.** 무인자 경로(저장 추천 이력 + 현재가)와 소스가 다르다.
  무인자 응답을 바꾸지 않는 것이 FR-15 라서 한 경로에 두 계약이 남았다
- 승률 · `lowSample` 은 판단 블록과 **같은 함수**(`summarizeJudgmentTrack`)를 쓴다. 같은 숫자가
  두 화면에서 다르면 안 된다
- 구간 경계는 도메인 `RETURN_BUCKETS` 한 곳이고 SQL 이 그 배열을 펼친다

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 표본 수만 건일 때의 집계 계획 | 248행에서는 Seq Scan 이 맞다 | 표본 누적 후 재측정 |
| BFF `/api/app/coach/scoreboard` 전달 | BFF 슬라이스 전이다 | `BFF-REQ-023` FR-20~24 |
| explain abort | 서버 로그를 잡지 않았다 | 관측성 계측 |

## 8. 슬라이스 12 — 코치 상세 (2026-09-23, `feat/server-f004-coach-detail`)

| 확인 | 결과 |
|---|---|
| `GET /api/coach/detail` 유스케이스 · 실제 DB | 조립 **16ms**(로컬 사용자 1명 · 보유 2). 추천 `coach.sell` BTC · `renderable: false` · `blockedReason: failure_cases_missing` · 성적 표본 1(`lowSample: true`) · `explanation.source: rule` · 후보 3 · 익절 계획 2 · `excluded` 국내 주식 |
| HTTP 무토큰 | **401** — 라우터 전체에 `authMiddleware` 가 걸려 있어 이 값만으로 경로 등록을 증명하지는 않는다. 등록은 유스케이스 호출과 `tsc` 로 봤다 |
| 새 SQL | **없음** — 기존 Store · Probe 메서드만(`findLatestRecommendation` · `findRecommendationHistory` · `findActiveBehavior` · `listHoldings` · `quotes` · `latestCloses` · `closeAtOrAfter`). `EXPLAIN` 대상 없음 |
| 쿼리 수 | 고정 5 + 같은 행동의 저장 추천 수만큼 `closeAtOrAfter`(기존 `signal-performance` 와 같은 루프 · 상한 100). 저장 추천이 `main_coach` 한 행을 덮어써서 지금은 1 |
| 응답 금지 필드 | `targetPrice` · `expectedReturn` · `confidence` · `probability` 0건(유스케이스 테스트) |
| 게이트 | `npm run build` · `npm test` **299 pass** · `npm run lint` · `test:layer-check` · `layer-check` 사후 17파일 |

### 판단

- **저장 추천에 종목 판단 성적을 빌려 오지 않았다.** 슬라이스 11 이 미결로 남긴 질문이었는데 스펙이 이미 답하고 있었다 —
  `DB-REQ-019` FR-45 가 "저장 추천 4행은 `IndicatorTrackRecord` 와 연결되는지가 데이터이고 연결이 없는 행은 게이트가
  차단한다"고 쓴다. 스냅샷을 빌리면 `coach.sell` 카드에 `long_term.avoid` 의 실패사례가 붙는다(SRV-REQ-024 FR-134 와 같은 이유)
- 그래서 추천 블록은 **지금 전부 막힌다.** 에러가 아니고 200 이며 나머지 블록(익절 계획 · 행동 기록 · 후보)은 그대로 간다
- 저장 추천 게이트는 표본 **1건 이상이면 통과**(`SRV-REQ-024` FR-32 기본안)다. 종목 판단은 20 미만을 막는다(FR-137).
  두 경로가 다른 것은 스펙이 정한 것이고, 계약의 사유 enum 에도 `insufficient_sample` 이 없다
- 성적 표본은 `signal-performance` 와 **같은 함수**(`collectPerformanceSamples`)로 센다. 키는 폴백 체인이 아니라
  `coach.<action>`(FR-130)
- 상세 GET 은 **쓰기를 하지 않는다.** 행동 코치 화면은 열 때 분석을 돌리지만 상세는 있는 것만 모은다

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 추천 블록이 `renderable: true` 로 열리는 경로(실측) | 실패사례 출처 `IndicatorTrackRecord` 가 없다 — 단위 테스트(게이트 4종)만 | `DB-REQ-013` · `DB-REQ-019` 매핑 시드 (F003) |
| ~~인증된 HTTP 200 실측~~ | — | **2026-09-23 닫힘** — BFF 슬라이스 14 에서 실제 로그인 토큰으로 BFF 경유 실측(`/api/app/coach/report` 200 · 8ms) |
| `coach.sell` · `coach.hold` 의 적중 정의 | 기존 성적 정의가 행동과 무관하게 "지금 가격 > 진입가"다 — 매도 추천이 가격 상승으로 "적중"한다. 이번 슬라이스는 정의를 바꾸지 않고 옮겨 썼다 | PM 판단 — 저장 추천용 적중 규칙(FR-135 의 저장 추천판) |
| 후보 `reasons` | 저장 payload 에 없다(늘 `[]`). 생성 쪽 변경이 필요하다 | `generate` 슬라이스(쿨다운과 함께) |
| `recommendation.assetType` 의 `us_stock` | DB enum 이 `stock` 하나라 미국 주식으로 읽는다(`DB-REQ-003`). 로컬에 주식 추천이 없어 보지 못했다 | `DB-REQ-003` |
| ~~BFF 전달~~ | — | **2026-09-23 닫힘** — BFF 슬라이스 14(`/api/app/coach/report` · 카드 `factCode`/`params`) |

## 9. 슬라이스 13 — 쿨다운 · 프로필 (2026-09-23, `feat/server-f004-coach-cooldown`)

| 확인 | 결과 |
|---|---|
| 마이그레이션 2 | 프로필 열 2 · 생성 기록 테이블 1. `--create-only` 로 SQL 확인 → `migrate deploy`. `prisma validate` · `migrate status` 통과 |
| 프로필 실측 | `long_term` · `low` 저장 → DB 열 확인 → 다시 조회 그대로 · `unsupportedPersistedFields` 없음 → `mode` 없는 종목 판단 `long_term`. 원래 값(`null`)으로 되돌리니 `scalp` |
| 재생성 실측 | 1차 요청 **5ms** 에 받음(`running`) → 즉시 2차 요청 **거부 `retryAfterSeconds: 300`** → 생성 48ms 뒤 `succeeded` · `llmSource: rule`. 거부 행은 `lastRequest` 로 보이지 않았다. 실측 행 2개는 지웠다 |
| 쿼리 계획 | 새 쿼리 2개 모두 `coach_generation_logs_user_id_requested_at_idx` Bitmap Index Scan · **0.047ms · 0.045ms** (8행) |
| 워커 기록 | 떠 있는 로컬 서버가 새 코드로 워커 생성을 기록하는 것 확인(`source: worker` · 43~244ms) |
| HTTP 무토큰 | `generation-status` · `generate` 401 |
| 게이트 | `npm run build` · `npm test` **318 pass**(+19) · `npm run lint` · `test:layer-check` · `layer-check` 사후 전 파일 |

### 판단

- **202 로 바꿨다(BREAKING).** BFF 는 1s 타임아웃으로 202 를 기대하고(`BFF-REQ-025` FR-3), 소비처는 BFF 프록시뿐 —
  본문을 읽는 곳이 없다. 결과는 상세 · 상태 경로로 본다
- **기록을 받는 순간 만든다.** 생성이 끝날 때 쓰면 그 사이 두 번째 요청이 쿨다운을 통과한다. 그래서 스펙의 상태 셋에
  `running` 을 더했다(`DB-REQ-017` "다르게")
- **쿨다운 기준은 받아들인 수동 요청.** 거부를 기준으로 삼으면 연타가 쿨다운을 무한히 늘리고, 실패를 빼면 실패하는
  생성을 연타로 반복한다
- 쿨다운은 에러가 아니라 **결과 타입**이다. `ErrorKind` 에 값을 늘리지 않았다(`ddd-shared.md` §2 — 전 컨텍스트 합의 사항)
- 같은 순간의 두 요청은 둘 다 통과할 수 있다(확인 → 기록 사이). 사용자 ≤10명 · 버튼 하나라 잠금을 두지 않았다 —
  겹치면 생성이 두 번 돌 뿐 추천은 덮어쓰기다

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| ~~인증된 HTTP 202 · 429 실측~~ | — | **2026-09-23 닫힘** — BFF 슬라이스 14 에서 실제 로그인 토큰으로 BFF 경유 실측(202 · 8.5ms → 429 `Retry-After: 300`) |
| ~~BFF 가 `Retry-After` 를 옮기는지~~ | 헤더는 옮겼지만 **본문 `retryAfterSeconds` 는 떨구고 있었다** — BFF 슬라이스 14 가 고쳤다 | **2026-09-23 닫힘** |
| 생성 기록 보존 · 정리 | 워커가 사용자당 10분에 1행 | 관측성 계측 |
| **로컬 워커 중복 실행** | 로컬에 `src/server.ts` 가 두 벌 떠 있어 워커 생성이 매번 **두 번** 돈다 — 새 기록에서 처음 보였다. 코드가 아니라 로컬 프로세스 문제 | 사용자가 로컬 프로세스 정리 |

## 10. F009 슬라이스 0 — C04 `worstObservedReturn` (2026-09-24, `feat/f009-slice0-reliability`)

루트: `requirements/reports/checklists/F009-slice0-reliability.md`

| FR | 판정 | 근거 |
|---|---|---|
| FR-55 이름 정정 | **pass** | `signalPerformance` · `symbolJudgment` · `coachDetail` 세 정책과 Swagger 두 곳. 코드 · 스펙에 `maxDrawdown` 0건 |
| FR-30 예외 2건째 | **pass** | 소비처 grep: BFF 3파일 · `@repo/core` 2 · 웹 3 — 전부 같은 커밋에서 바꿨다. 모바일 0건 |
| 계산식 불변 | **pass** | `MIN(return_rate)` · `Math.min(...)` 그대로. 기존 테스트 기대값 그대로 통과 |
| 게이트 | **pass** | `npm run build` · `npm test` **349 pass / 0 fail** · `eslint .` |

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 인증된 HTTP 응답 실측(서버 · BFF 경유) | 로컬 서버 · BFF 는 떠 있지만 이번 세션에서 로그인 토큰을 만들 수 없었다. 도메인 · 뷰모델 단위 테스트로만 확인 | 사용자가 로그인한 화면에서 코치 카드 확인 시 |
| 실제 MDD(시간순 자산 곡선) | 이번엔 이름만 바로잡았다. 판단 표본은 서로 겹치는 기간이라 한 곡선으로 이을 수 없다 | F009 슬라이스 1 `DecisionOutcome` — 사용자 거래로 곡선이 생길 때 |

## 11. F009 슬라이스 0 — C05 기간 통일 (2026-09-24, `feat/f009-slice0-reliability`)

| FR | 판정 | 근거 |
|---|---|---|
| FR-56 한 표 | **pass** | `domain/policy/horizon.ts` `COACH_HORIZON` — `JUDGMENT_HORIZON_MS` · `modeDecision.timeframe` · `validity.code` · 템플릿 · Gemini 프롬프트가 전부 읽는다. `src` 에 "25분" · `5m-24h` · `1w-1y` 0건 |
| `SRV-REQ-024` FR-103 주입 | **pass** | LLM `timeframe` 을 버리고 표 값을 넣는다 — 테스트 "LLM 이 다른 기간을 써도 채점 기간으로 덮는다" |
| 채점 불변 | **pass** | 24시간 · 30일 그대로 — 기존 표본이 그대로 유효하다 |
| 게이트 | **pass** | `npm run build` · `npm test` **353 / 0**(+4 `horizon.test.ts`) · `eslint .` · `layer-check` 6파일 |

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 인증된 HTTP 응답 · 화면 문구 실측 | 이번 세션에서 로그인 토큰을 만들 수 없었다 — 단위 · 뷰모델 테스트로만 확인 | 사용자 로그인 화면 QA |
| 25분 단타 전략 | 사용자 결정으로 만들지 않는다. 필요해지면 분봉 채점이 따로 있어야 한다 | 범위 밖(결정) |

## 12. F009 슬라이스 0 — C02 해설 캐시 키 (2026-09-24, `feat/f009-slice0-reliability`)

| FR | 판정 | 근거 |
|---|---|---|
| FR-57 키 | **pass** | `explanationCacheKey(model, prompt)` — 테스트: 가격 200 · 1,000 · 1억 · 2억 → **키 4개**(옛 식은 넷 다 `200`), 근거 · 뉴스 요약 · 뉴스 출처 · 모드 · 모델이 바뀌면 다른 키, 같은 입력은 같은 키 |
| 캐시 상한 | **pass** | 만료 정리 + 500건 상한(옛 캐시는 지우지 않고 계속 커졌다) |
| 다른 캐시 | 없음 | `coach` 안 해설 캐시는 이 하나 |
| 게이트 | **pass** | `npm run build` · `npm test` **356 / 0**(+3) · `eslint .` · `layer-check` 3파일 |

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| LLM 호출 수 변화 실측 | 키가 정확해져 가격이 움직이면 새로 부른다. 해설은 사용자가 눌러야 부르고 사용자 ≤10명이라 예산 안으로 본다 — 실제 호출 수는 안 셌다 | 관측성 계측 |
| 서버 사실 스냅샷 기준 키 | 진단이 말한 `snapshotId + evidenceHash` 의 앞 절반은 스냅샷이 있어야 한다 | C01 |

## 13. F009 슬라이스 0 — C01 해설 사실을 서버가 조립 (FR-58, 2026-09-24, `feat/f009-slice0-reliability`)

| 확인 | 결과 |
|---|---|
| 요청 | `explainCoachSchema` = `{ symbol, mode }` — 옛 본문(`currentPrice` · `evidence` · `news` …)은 **버린다**(테스트) |
| 사실 = 게이트 재료 | 해설기가 받은 입력: 현재가 · 변동률 · 거래대금 · 이름이 시세 Port 값, 근거에 판단 문장 · RSI `30` · 심리 `30 (fear)`, 뉴스는 뉴스 Port 값(테스트) |
| 위조 | 요청에 `currentPrice: 1` · 지어낸 근거를 실어도 해설 입력에 없다(테스트) |
| 지문 | 응답 `facts.hash` = `explanationFactsHash(해설 입력)` · `asOf` ISO |
| 가격 없음 | 게이트는 열리지만(심리 · RSI · 대량 체결) 해설은 `facts_unavailable`, LLM 호출 0(테스트) |
| 뉴스 실패 | 뉴스 없이 렌더(테스트) |
| 스트림 | `message.card` 에 `facts` · 인용은 서버 뉴스에서 |
| 게이트 | `npm run build` · `npm test` **367 / 0**(+6) · `eslint .` · `layer-check` 10파일 |

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 인증된 HTTP · 화면에서 해설 실측 | 로그인 토큰을 만들 수 없었다(자동 모드 권한). 유스케이스 · DTO 단위 테스트로만 확인 | 사용자 로그인 화면 QA |
| 사실 스냅샷 ID(화면 상태와 해설 사실을 묶기) | 화면이 보내는 사실이 0 이라 위조 경로는 닫혔다. 남는 것은 "화면의 가격과 해설 시점 가격이 몇 초 다를 수 있음"뿐 — `facts.asOf` 로 드러난다 | 화면에 해설 기준 시각 표시가 필요해지면 |
| 사실의 `metricId` 구조 | 근거가 아직 라벨 + 문자열이다(C03 의 남은 절반) | 도구 호출 에이전트(`FEATURE-008` FR-41 · 44) |

## F010 슬라이스 0 — FR-59 (2026-09-28)

| 확인 | 결과 |
|---|---|
| 계약 | `trackRecord` · `signalTrackRecord` 에 `alwaysUpRate` · `excessWinRate`(추천은 `horizonHours` 720) · `blockedReason` `insufficient_sample` · `failureCases[].symbol/returnRate` · `signal-performance` 새 모양 — 유스케이스 테스트로 고정(`recommendationLedger.test.ts` · `getCoachDetail.test.ts`) |
| 소비처 | BFF `coach-report.viewmodel` · `symbol-coach.viewmodel` · `app-signal-performance.service` 동시 변경(`BFF-REQ-024` FR-40) · `@repo/core` 타입(`FE-REQ-026` FR-165) |
| 미검증 | 인증 HTTP 본문 실측(로컬 토큰 불가 — 기존 제약) → `QA-001` 로그인 QA · **2026-11-17 `QA-001` →** Q-1 닫힘 — 실토큰 22경로 200 · 서버와 BFF 값 같음(위험 예산 · 목표 비중 · 미러) · 실로그인 7화면 `/api/app` 호출 실패 0 · 오류 문구 0 |

## F010 슬라이스 2 — FR-60 익절 가격선 근거 (2026-09-29)

| 확인 | 결과 |
|---|---|
| 모양 | 세 응답에 `basis` 추가만 — 제거 · 이름 변경 0. `toExitPlan` · `heldRuleZone` · 목록 계획 |
| 값 | 변동성이 있는 종목은 가격 · 상태가 바뀐다(`SRV-REQ-024` FR-180) — 계약 모양은 무변화 |
| BFF | `app-profit-plan.service` · `coach-report.viewmodel` · `symbol-coach.viewmodel` 이 스키마 검증 없이 매핑 — 추가 필드로 깨지지 않는다(코드 확인). BFF · 프론트 무변경 |
| 전체 | `npm test` 528 / 0 · `npm run build` |

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| BFF 가 `basis` 를 화면으로 넘기기 · 문구 | 화면 재배치 슬라이스 몫 | F010 슬라이스 3 |

## F010 슬라이스 6 (3차) — FR-61 LLM 가드 · 인젝션 방어 (2026-10-06)

| 확인 | 결과 |
|---|---|
| 뉴스 숫자 칸 분리 | `allowedFacts(input, { news })` — 판단 · 근거 · 주의는 기사 숫자 불허, 뉴스 요약만 허용. 테스트 "근거 · 판단 칸에 기사 숫자가 오면 지어낸 숫자다" |
| 영어 패턴 | 확신(guaranteed · risk-free …) · 명령형(buy now · you should sell · strong buy) · 목표가(price target). 부정형 면책 통과 |
| 판단 극성 | `stance` = `stanceOf(action)`. 판단 · 근거 칸에만, 주의 칸 제외. 방향이 없으면 건너뜀 |
| 인젝션 | 표식 블록 · 한 기사 한 줄 · 닫는 표식 위조 불가 · 지시형 구절 `[지시문 삭제]` · 시스템 지시 7 · 8 |
| 응답 스키마 | `responseSchema` + Zod. 문자열 목록 · 빈 설명 · 펜스 → `null` → 템플릿. 면책 미수신 |
| 실호출 | `gemini-2.5-flash-lite` 1회(인젝션 기사 포함): 스키마 응답 2.2초 · 모델이 "STRONG BUY" 를 자기 말로 쓰지 않음 · 인용 줄은 `certainty` 로 떨어짐. **첫 판 극성 패턴이 관망 판단의 "향후 반등 가능성을 시사합니다"를 통과시켜** 가능성 자체를 잡도록 넓히고 회귀 테스트 추가 |
| 추가 실호출(사용자 "다 확인") | 실뉴스 제목 × 판단 3종 × 6종목 = 18회 → 정상 14 · Gemini 호출 오류 4(템플릿 폴백 경로). 판단 · 근거 50문장: **극성 오탐 0** · 놓침 1("장기적인 가치 상승 잠재력", 관망) → 잠재력 추가 · 회귀 테스트(통과해야 할 실문장 4). 기사 숫자 규칙이 "이더리움 2700달러 지지 여부"(기사 제목 숫자)를 근거 칸에서 막음 — 의도대로 |
| 전체 | `npm test` 575 / 0 · `npm run lint` · `npm run build` |

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 극성 패턴 오탐률(라이브) | 실호출 16회 · 50문장에서 오탐 0. 실사용 말투 분포는 다를 수 있다 | 라이브 해설 `droppedSentences` 2주 관찰(2026-10-20) |
| Gemini 호출 오류 4/18 | 연속 호출에서 fetch 오류 — 무료 한도(분당) 추정, 원인 미확인. 해설은 템플릿으로 나간다 | 라이브 로그에서 상태 코드 확인 시 |
| 캐시 · 분당 호출 · 일 비용 상한 공유 | 인스턴스 하나라 아직 문제 아님(리서치 §2-3 ⑦) | 다중 인스턴스 배포 시 |

## F010 슬라이스 7 — FR-62~64 LLM 비용 상한 · 시도 원장 (2026-10-07)

| 확인 | 결과 |
|---|---|
| 상한 판정 | `domain/policy/llmBudget.ts` — `opsGuards.test.ts`: 상한에 닿으면(같으면) 막고 어느 상한인지 말한다 · env 덮어쓰기는 준 칸만 바꾼다 |
| 템플릿 폴백 | `explainCoachDecision.test.ts`: 상한(사용자 · 전체 시도 · 토큰)에 닿으면 LLM 없이 템플릿 — 에러 아님 · 상한 아래면 부르고 요청 사용자를 넘긴다 · 스트림도 다듬기 · 검사를 건너뛰고 템플릿이 최종 |
| fail-closed | 같은 테스트: 사용량 조회가 던지면 LLM 호출 0 · 템플릿 |
| 시도 기록 | `GeminiCoachExplainer` — 재시도마다 한 행 · 원문 없음. `geminiRetry.test.ts` "errorCodeOf — 분류만 남긴다". 기록 실패가 해설을 막지 않는 것은 코드 확인만 |
| 재시도 버그 | `infrastructure/__tests__/geminiRetry.test.ts`: SDK 모양 4xx 재시도 안 함 · 429 · 5xx · 응답 없음만 재시도 · 스키마 불일치 재시도 안 함 |
| 저장소 | `PrismaLlmUsageStore` `record` · `usageSince` 실 DB 확인(스크래치, 행 지움) |
| 전체 | `npm test` 594 / 0 · `npm run build` · `npm run lint` · `test:layer-check` · `prisma generate` · `migrate deploy`(로컬) |

### 미검증

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 실제 Gemini 호출의 `llm_call_logs` 행 · `usageMetadata` 토큰 | 키 호출을 하지 않았다 — 토큰 열은 가짜 응답으로만 | 다음 해설 실호출 때 표 확인 |
| 상한 도달 실측(300 시도) | 단위 테스트만 | 운영 첫 주 로그 |
| 동시 요청 경합 | 확인과 호출 사이 한두 건 넘을 수 있다 — 락 없음(초대제 10명 판단) | 사용자 수가 늘 때 |
| `usageSince` 집계 `EXPLAIN (ANALYZE, BUFFERS)` | 표가 작다 | 행이 수백을 넘으면 |
| 캐시 · 상한의 다중 인스턴스 공유 | 상한은 DB 라 공유된다. 해설 캐시는 인스턴스 메모리 그대로 | 다중 인스턴스 배포 시 |

## F011 슬라이스 7d · 7e — 코치 경로 (2026-10-26)

- 상시 서버 4000: `/api/coach/mirror/kr-stock` 소유자 200 · 비소유자 404 / `/api/coach/outcomes?assetType=kr_stock` 200 · `assetType=stock` 400 / `/api/coach/risk-budget` 200 · `portfolioVolatility` 실림(5ms). Swagger `failOnErrors` 생성 97경로 · 새 경로 200 · 401 · 404

- 2026-10-26 실데이터 수정: 국내 청산 목록 `name` · `logoUrl` — 단위 테스트(국내만 · 코인은 묻지 않음 · 라벨 실패해도 목록) · 상시 서버 → BFF → 화면에서 SK하이닉스 · 삼성전자 로고 확인 · Swagger 97경로

- 2026-10-26 F011 7f: `/api/coach/review/monthly/kr-stock` — 상시 서버 4000 소유자 200(`no_ledger`) · 비소유자 404 · Swagger `failOnErrors` 로 새 경로 · `month` 패턴 확인 · 코인 경로 기존 행 그대로

## F009 FR-26 Swagger (2026-10-29)

- `coachReport.routes.ts` 설명만 바뀜 — `swagger-jsdoc failOnErrors` 생성 통과 · 경로 17개 그대로
- 2026-10-29 후속: summary 낡은 개수 정정 · build 에러 0 · `failOnErrors` 생성 통과

## 2026-10-29 REQ 전수 조사

- 머리 정정 블록: `explain` 은 "현재 public · TODO"가 아니다 — `aiCoach.routes.ts` 에 `authMiddleware` + `rateLimit` / 수용 기준은 Changelog 상 FR-1~18 · 20 · 32 · 40~64 가 닫혔다. 남은 것: FR-31(계약 테스트) · 54 · 19 부분 → 그래서

## 2026-10-29 FR-65 목표 도달 시 손익 (F004 슬라이스 16 후속)

| 확인 | 결과 |
|---|---|
| 정책 | `calculatePreflight` — `targetGainRate = (목표가 − 진입가) / 진입가` · `targetGainAmount = round(amount × rate)` · 목표가 없으면 `null` · 음수 그대로 |
| 테스트 | `policy.test.ts` 특성화 3개 추가(36 통과) · `npm test` 841 통과 · lint · `test:layer-check`(차단 10 · 통과 6) · `npm run build` · 훅 사후 실행 0 |
| Swagger | `failOnErrors` 생성 통과 — `/api/trade-preflight` 200 설명에 두 필드 |
| 실서버(launchd 4000 재시작) → BFF | 임시 사용자 BTC: 30만 · 목표 1.2억 · 진입 1.07억 → 36,449 · 0.1215(손 계산 300,000 × 13/107 = 36,448.6) / 목표 1억 → −19,626 · −0.0654 / 목표 없음 → null. 확인 뒤 삭제(users 5 → 5 · 남은 행 0) |

미검증: 없음

## 2026-10-29 FR-66 주문 전 계산 자산군

| 확인 | 결과 |
|---|---|
| 테스트 | `checkTradePreflight.test.ts` 3(국내 주식 분모 = 국내 주식 보유 · 코인 분모 = 코인 보유 · 시세 모르면 코인) · `npm test` 844 · lint · build · `test:layer-check` · 훅 사후 실행 0 |
| 실서버 → BFF | 임시 사용자(토큰 이메일만 소유자 — 국내 주식 소유자 전용) 005930 10주 · BTC 없음 · ETH · XRP 보유: 005930 100만 · −5% · 목표 66,000 → `kr_stock` · 분모 2,320,000(국내 주식만) · 최대 손실 50,000 · 1.506% · 목표 도달 시 100,000 / BTC → `crypto` · 분모 3,118,743(코인만). 확인 뒤 삭제(users 5 → 5 · 남은 행 0) |

미검증: 없음


## F004 슬라이스 17 (2026-10-30) — 변경 없음

- FR-53 분포 · 사례를 BFF · 화면이 처음 소비. 로컬 서버(4000) 실응답: `long_term.wait` 3 · `scalp.avoid` 4 · `scalp.wait` 47 — 구간 합 = 표본, `horizonDays` 30 · 1 · 1

## 2026-10-30 — F000 종목 검색 · 추적 자산 상한 (파일만 걸침)

- 파일만 걸침 — `env.ts` 에 `TRACKED_ASSET_LIMIT` 추가. LLM 예산 설정 무변경
- 확인: build · test pass

미검증: 없음 — 판단 무변경

## 2026-10-30 — F004 슬라이스 18 설정 화면

- F004 슬라이스 18 — **변경 없음.** FR-13 profile 그대로 소비. 관찰: `riskTolerance` · `rebalanceBand` · `notificationLevel` 은 저장만 되고 서버 안 소비처 0건(2026-10-30 grep) — 웹은 칸을 두지 않는다(`FE-REQ-026` FR-80 개정). 쓰게 되면 그때 화면을 연다
- 미검증 · 범위 밖: 없음

## 2026-11-02 — F008 해설 근거 슬라이스

| 확인 | 결과 |
|---|---|
| 해설 스트림 인용 | `explainCoachDecision.test.ts` — 카드 인용 `url` · `publishedAt` · `javascript:` 주소 `null` · 사실의 뉴스 칸. 26 / 26 |
| 행동 규칙 문장 | `buildBehaviorRules` 4문장 사실 서술(대기 시간 강제 "30분을 기다리세요" 삭제) — `coachPolicy.test.ts` 특성화 갱신 |
| 계약 | 추가 필드만. BFF 는 이벤트 이름만 걸러 통과(`BFF-REQ-037` 변경 없음) |

미검증: 실 토큰 스트림(상시 서버 미재기동 — 머지 뒤 · `QA-001`). **2026-11-17 `QA-001` →** 스트림 200 · 첫 바이트 8ms — 그날 LLM 몫 소진이라 `fallback` 한 벌. 문장 하나씩 흐름은 남음(LLM 몫 있는 날)

## 2026-11-02 — 해설 LLM 스위치

- `explainCoachDecision.test.ts` 27/27 — 끄면 단건 · 스트림 모두 LLM 0회 · 원장 미조회 · `polish skipped` · `replace` 없음 · `source: template`

미검증: 없음.

## F008 해설 공급자 라우팅 · 스트리밍 (2026-11-02) — 검증

Gemini 프롬프트 바이트 동일(같은 줄 배열) · RSI 반올림 테스트 · 기존 해설 테스트 통과

루트 `requirements/specs/done/F008-explain-llm-routing-slice.md` · 영역 `SRV-REQ-050` · `BFF-REQ-050` · `FE-REQ-059`

## 후속 — Swagger (2026-11-02, `SRV-REQ-050`)

Swagger `failOnErrors` 생성 — `/api/ai-coach/explain` 파라미터 `X-Salt-Client`

## F008 슬라이스 24 국내 증시 일정 (2026-11-02)

- 변경: `/api/coach/events` Swagger — 국내 종목 · `scope` · `region` · 응답 스키마(`SRV-REQ-041` FR-7)
- 검증: 빌드 통과(JSDoc)
- 미검증 · 범위 밖: 없음(슬라이스 2단계는 `FC-REQ-021` · `FE-REQ-046` 표)

## 2026-11-02 — MONEY-F1(`FE-REQ-053`) 투자 zone 분리 · 홈 카드

- MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 2개(경로 이동 내용 무변경 2 · 수정 0 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행(바뀐 TS 전부) · 실화면 — `salt-microFe/requirements/reports/checklists/FE-REQ-053.md` §2

## 2026-11-10 — F018 걸침

  - `salt-server/src/coach/application/GetSymbolCoach.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/coach/application/__tests__/explainCoachDecision.test.ts` — 테스트를 새 계약으로 — 비소유자 거절 단언을 "누구나 · 키 꺼짐만 숨김"으로
  - `salt-server/src/coach/application/__tests__/judgmentScoreboard.test.ts` — 테스트를 새 계약으로 — 비소유자 거절 단언을 "누구나 · 키 꺼짐만 숨김"으로
  - `salt-server/src/coach/presentation/aiCoach.routes.ts` — Swagger · 컨트롤러 — 국내 "소유자 전용 404" 문구 · 인자 정리
  - `salt-server/src/coach/presentation/coachReport.routes.ts` — Swagger · 컨트롤러 — 국내 "소유자 전용 404" 문구 · 인자 정리

검증은 F018 체크리스트(`SRV-REQ-056` · `BFF-REQ-055` · `FE-REQ-070` · 루트 `requirements/reports/checklists/F018-public-market-guest.md`) — 이 REQ 의 기존 확인 항목은 다시 열지 않음(동작이 바뀐 것은 국내 소유자 판정 · 로그인 조건뿐)


## F017 v2 단계 1 — 판단 막지 않음 (2026-11-10, `feat/f017-s1a-judgment-caveats`)

| 항목 | 결과 | 근거 |
|---|---|---|
| `ModeCoach` 응답 · FR-42 · 50 · Swagger | 충족 | `npm test` 1129/1129 · lint · build · `test:layer-check` · 레이어 훅 사후(음성 대조 exit 2) |

| 미충족 · 미검증 | 사유 | 언제 닫히나 |
|---|---|---|
| 3종 결함 ~~160~~ → **6**(1b 2026-11-10 — 코인 · 국내 단타 과거 검산 `signal-skill@1` `f38ca6ae` · 국내 단타 원장 `326a0553`, 서버 150요청 · 300모드 실측). 남은 6 = 코인 장기 피하기 — 과거 검산 판단 날 8 < 등록 10(본 기간 뒤 9-29 ~ 만기가 온 판단만) | 규칙을 고른 기간(2018 ~ 2026-09)은 등록상 화면에 못 쓴다 — 날이 쌓이길 기다림(숨기지 않고 결함 꼬리표) | ~~판단 날 ≥ 10 이 차면 `npm run judgments:signal-skill -- --write` 재실행 — 코인 장기 격자상 11월 중~~ **닫힘 2026-11-26** — 재실행(코인 장기 피하기 판단 날 15 · 표본 32 · 빗나감 2), 이후 `backfill.sh` 가 7일마다 자동(`OPS-002`) |

## F017 v2 단계 1b — 3종 채움 · 국내 단타 원장 (2026-11-10, `feat/f017-s1b-triad-backfill`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 국내 기본 모드 장기 | 충족 | `krStockJudgment.test.ts` "기본 모드는 장기" · `npm test` 1133/1133 · lint · build · 레이어 훅 사후(음성 대조 exit 2) · 서버 150요청 · 300모드 실측: 3종 결함 160 → 6 · p95 40ms(재시작 직후 292) |

## F017 단계 1c 수집 따라잡기 (2026-11-11, `feat/f017-s1c-collection`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 이 REQ 에 닿은 변경 | 충족 | 해설 테스트 가짜 시장에 `dailyBarCounts`(위와 같은 이유). 해설 계약 변경 0 · `npm test` 전체 · lint · build · 레이어 훅 사후(음성 대조 exit 2) |

## F017 v2 단계 2 점검 (2026-11-11, `feat/f017-s2-checks-plain-line`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 이 REQ 에 닿은 변경 | 충족 | `coachReport.routes.ts` 에 경로 `GET /api/coach/check`(Swagger 포함). 기존 경로 무변경 · `npm run build` · `npm run lint` · `npm test` 1200 통과 · `npm run test:layer-check` · 레이어 훅 사후 실행(음성 대조 exit 2) · `prisma migrate diff` 0 |

## F017 v2 단계 3 해설 늘 (2026-11-11, `feat/f017-s3-explain-always`)

| 항목 | 상태 | 근거 |
|---|---|---|
| DTO · 경로 | 충족 | `explainDto.test.ts` · Swagger · `npm test` 1208 |

## F017 v2 단계 3 — 죽은 분기 정리 (2026-11-11, `feat/f017-s3-explain-always`)

| 항목 | 상태 | 근거 |
|---|---|---|
| 사용자별 상한 삭제 | 충족 | `opsGuards.test.ts` 개정(서버 전체 시도 · 토큰 경계) · build · lint |

## F017 v2 단계 4 등급 (2026-11-11, `feat/f017-s4-grade`)

| 항목 | 결과 | 근거 |
|---|---|---|
| 이 REQ 에 걸린 몫 | 반영 | `salt-server/src/coach/application/GetSymbolCoach.ts` — 등급 리더(선택 생성자 인자)를 판단 재료와 나란히 한 번 읽어 모드마다 `tier` 를 붙인다 — 실패하면 참고, 판단 · 게이트 흐름 그대로. 주인 `SRV-REQ-053` FR-7 |
| 영역 검증 | 통과 | 서버 build · lint · test 1219 · test:layer-check / BFF test 449 · build / FE check-types · lint · test · test:layer-check / 예측 ruff · pyright · lint-imports · pytest · leakage |
| 이 REQ 의 기존 계약 | 변화 없음 | 칸을 더하기만 했다 — 지우거나 바꾼 필드 0 |

## F017 v2 단계 5 시나리오(`feat/f017-s5-short-direction`) (2026-11-11)

| 항목 | 결과 | 근거 |
|---|---|---|
| 기존 경로 | 충족 | 경로 하나 추가 · 서버 테스트 1236/1236 |

## F016 단계 D 짝(2026-11-12) — 이 REQ 가 머리 주인인 파일

루트 `requirements/specs/done/F016-D-move-summary-slice.md` · 체크리스트 `requirements/reports/checklists/F016-D-move-summary.md`

| 바뀐 것 | 확인 |
|---|---|
| `llmBudget.ts` FR-62 — `llmBudgetVerdict` 에 `reservedCalls`(기본 0) · `LLM_RESERVED_CALLS.moveSummary` 30. 상한 값 그대로 | 경계 표 테스트 · 실측(지난 24시간 300 = 상한 — 해설이 다 썼다) |

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 예약을 둔 날이 이미 상한이라 첫 효과는 창이 굴러간 뒤(해설이 270 에서 멈춤) — 다음 카드 날 배치 로그 `Move summaries` 로 본다 | 아래 회고 | 다음 카드 날 배치 로그 |

## F017 v4 순서 1a 짝 (2026-11-13) — 이 REQ 가 머리 주인인 파일

루트 `requirements/specs/in-progress/F017-v4-stage1-panel-slice.md` · 체크리스트 `requirements/reports/checklists/F017-v4-stage1-panel.md`

| 바뀐 것 | 확인 |
|---|---|
| `coachReport.routes.ts` · `coachTools.controller.ts` 시나리오 Swagger · 주석을 v4 계약으로(지평 넷 · 두 출처 · 404 없음) — 이 REQ 의 경로 변경 0 | 서버 build · lint · test 1325 · layer-check / BFF build · test 481 / FE check-types 13/13 · lint 13/13 · test(core 298 · ui 63) · 레이어 훅 사후(대조군 둘 exit 2 → 23파일 0) · 실스택(BFF 4001 — 비소유자 · 소유자 시험 토큰, BTC · 005930) · 실화면 1440 · 390 앱 UA |

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 없음 | — | — |

## F017 v4 1d 짝 (2026-11-13, `feat/f017-v4-s1d-coach-panel`)

| 항목 | 상태 | 근거 |
|---|---|---|
| `/api/coach/panel` 경로 · Swagger · 기존 경로 0 | 충족 | 주인 REQ 체크리스트 |

## 2026-11-14 — F017 v4 2c 걸침

- LLM 남길 몫 = 배치 순서 셋(`reservedCallsBehind`) · 경계 표(해설 210 · 한 줄 240 · 추출 300) — 검증은 `SRV-REQ-053` 2c 체크리스트

## 2026-11-14 — 상한 360

- 경계 시험(해설 270 · 한 줄 300 · 추출 360) · 시험의 300 숫자를 `DEFAULT_LLM_BUDGET` 로 바꿈 · 변이(300 으로 되돌리면 실패)

## 2026-11-16 — 단타 키 @4

- `SHORT_DIRECTION_KEY = "short-direction@4"` · 문서 주석. `shortHorizon.test.ts` 16 통과 · `tsc --noEmit` 0. 응답 모양 무변경
- 미검증: @4 첫 시험 실행 전까지 뷰에 @4 칸이 없어 패널 단타 칸은 '쌓는 중' — 머지 뒤 첫 예측 배치(`short_direction test`)로 닫힌다
- 2026-11-16 키 `@5`: `shortHorizon.test.ts` 16 · `tsc` 0



## 2026-11-17 — F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`)

이 REQ 몫: 짝 — `/api/coach/events` Swagger 에 `earnings` 블록 · 종류 둘

| 항목 | 상태 | 근거 |
|---|---|---|
| 빌드 · 린트 · 레이어 | 충족 | `npm run build` 0 · `npm run lint` 0 · `npm run test:layer-check` 차단 10 · 통과 6 |
| 단위 시험 | 충족 | `npm test` 1730/1730 — 새 시험 `dartEarnings`(실제 원문 픽스처 9건 · 분류 경계 표 19 · 결산 이름 8) · `collectDartEarnings` 6 · `refetchDartBodies` 2 · `dartDecode` 2 · `earningsOutlook` 11 · `macroEvents` 경계 |
| 마이그레이션 | 충족 | `20261117120000` · `120100` · `120200` 로컬 적용 — 추가만(표 · 뷰 · CHECK 넓히기 · 열 하나) |
| 실데이터 수집 | 충족 | DART 실호출: 유니버스 51종목 2016~ 실적 공시 5,245 · IR 4,006 · 예고 586 · 최근 1년 IR · 예고 본문 561건 전부 읽음(실패 0) — 실적 IR 174 · 결산 기간 158 |
| 분류 표본 눈 확인 | 충족 | IR 12건 무작위 — 첫 판 거짓 양성 2(기아 CLSA · 신한 MS: 내용 칸만 실적) → '개최목적' 칸만 · 결산 기간으로 고침 |
| EXPLAIN | 충족 | 새 쿼리 다섯 0.4~4.9ms — 대기 본문 부분 인덱스 · 종목 날짜 인덱스 · `event_reaction_stats_latest` |
| 응답(실DB · 프로세스 안) | 충족 | `GetSymbolEvents` 실DB 005930 · 000660 · 000270 · 035420 · BTC — 창 · 적중 · 빗나간 결산 · 반응 게이트, 코인 `null`, 1~24ms |

### 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| HTTP 실토큰 응답(서버 · BFF 경로) | 로컬 옛 HS 창이 닫혀(11-16) 소유자 토큰을 만들 수 없다 — 서명 키 읽기는 권한 거부. 같은 유스케이스 · 리더 · 정책을 실DB 로 프로세스 안에서 돌렸다 | 사용자 로그인 화면 QA(`QA-001`) · **2026-11-17 `QA-001` →** 닫힘 — 임시 계정을 소유자 목록에 넣은 별도 서버(같은 코드 · 같은 DB)로 실로그인 7화면 오류 0 |
| DART 본문 다시 받기 실회차 | 서버 · 뉴스 워커가 새 코드로 같이 재기동해야 한다(옛 서버 추출은 옛 사실을 안 지운다) | 머지 · `ops/salt.sh restart server news` 뒤 첫 회차 — 634건 · 하루 안 |

## 2026-11-18 — F008 O3 해설 에이전트 도구(`feat/fc-req-023-agent-tools`)

- 이 REQ 몫 변경 0 — 도구 칸이 없을 때 프롬프트 동일(해설 시험 전부 통과 · 프롬프트 판 그대로)

## 2026-11-18 — `SRV-REQ-060` 짝(`feat/srv-req-060-explain-reason-line`)

- `explanationPrompt.ts`(머리 주인): 원인 단계 '없음'이면 두 프롬프트(줄 형식 · JSON) 모두 원인 줄을 쓰지 않게 — 원인 줄은 서버 문장(`fixedCauseLine`). 프롬프트 @4. 시험 `explanationPromptCause.test.ts` · `explanationServerCause.test.ts` · 변이(규칙을 끄면 실패). 상세 `SRV-REQ-060` 체크리스트

## 2026-11-18 — F006 대화 2단계 짝(`feat/f006-coach-conversation-s2`)

- `GetCoachDetail.ts`(머리 주인) — 추천 조립을 `application/lib/recommendationCard.ts` 로 옮겨 대화와 같이 쓴다(동작 변경 0 — 같은 함수 본문 · 기존 상세 시험 전부 통과). 주인 `SRV-REQ-028` — 영역 시험 전부 통과 · 2회차 실 저장 추천으로 main · 브랜치 상세 응답 바이트 동일

## 2026-11-19 — `WEB-perf-req-close-slice.md` 짝(파일만 걸침)

- `GetCoachDetail.ts`(머리 주인) — 변동성 · 추천 카드 `Promise.all`. 기존 상세 시험 통과 · 실측 쿼리 11 · 서버 p95 5.0ms · BFF p95 9.1ms
- 미충족: 없음(이 REQ 몫 변경 0)
- 근거: 루트 슬라이스 `requirements/specs/done/WEB-perf-req-close-slice.md` 검증 절

## 2026-11-20 시세 등락 기준 걸침

- [x] 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0 — 확인은 `salt-server` 짝 REQ 체크리스트(`SRV-REQ-061` · `FE-REQ-075`)

- 2026-11-26 — 해설 사실에 근거 '최근 흐름'(닫힌 일봉) 추가 — 서버가 조립하는 원칙 그대로(`SRV-REQ-063` FR-2)

## 2026-12-02 SRV-REQ-072 걸침

- 상한 값만 바뀜 — 검증은 `salt-server/requirements/reports/checklists/SRV-REQ-072.md`(경계 690 · 720 · 780)
