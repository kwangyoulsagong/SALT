---
id: SRV-REQ-037
feature: F008
area: server
kind: API
title: "코치 > 사건 · 쏠림 · 해설 검증 API 정의"
priority: high
labels: [API 정의, API 연동, 코치]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md
---

## Summary

F008 예측 정보를 코치가 내려주는 API와, 해설 문장을 검증하는 규칙을 정의한다. 사건(`/api/coach/events`)과 쏠림 신호(`/api/coach/positioning`) 두 경로가 소유자 전용으로 열려 있다.

두 경로는 `forecast` 스키마 뷰만 읽고, 3종 근거가 하나라도 없으면 분포 없이 사유만 준다. 해설 문장은 검증기가 숫자 · 금지어 · 명령형을 거른다.

## API Specs

### 사건 — 주요 사건 · 과거 반응 (FR-10)

- 경로: `GET /api/coach/events?symbol=`
- 소유자(`FORECAST_OWNER_EMAILS`)가 아니면 404 — 존재를 알리지 않는다(ADR-003, FR-2)
- 3종(표본 · 분포와 평소 분포 · 빗나간 때) 중 하나라도 없으면 분포 없이 사유만 준다. 호재 · 악재 필드는 없다
- 종목 사건 → 시장 일정 순. 종류 표 `EVENT_KIND_META`(지역 · 범위), 계약 위반 행은 버린다(`SRV-REQ-041` FR-1~3)

```
GET /api/coach/events?symbol=
```

| Query Parameter | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 종목 |

Error

| 코드 | 경우 |
|---|---|
| 404 | 소유자가 아니다 |

### 쏠림 신호 (FR-11)

- 경로: `GET /api/coach/positioning?symbol=`
- 쏠림 신호: 펀딩비 1년 백분위 · 상태 코드 · 미결제약정 7일 · 김프 · 확정 부호 · 환율
- 신호 뒤 반응: 종류 4 × 기간 3, `current` = 지금 쏠림 · 20일 안 교차
- 소유자 404. 반응은 FR-10 과 같은 게이트(`toEventHorizon`)다
- 과열 · 매매 판정 필드는 없다

```
GET /api/coach/positioning?symbol=
```

| Query Parameter | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 종목 |

Error

| 코드 | 경우 |
|---|---|
| 404 | 소유자가 아니다 |

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 소유자 판정 (FR-2) | 소유자(`FORECAST_OWNER_EMAILS`)가 아니면 404. 국내 소유자 판정 걷기(`ADR-011`) 뒤에도 전망 셋만 소유자 전용이다. 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함) |
| 읽는 곳 | `forecast` 스키마 뷰만 `$queryRaw` 로 읽는다 |
| 코치 도구 | `coachTools.controller.ts` 의 `getTradeCheck`(주인 `SRV-REQ-053` · BFF `BFF-REQ-052` · FE `FE-REQ-064`) · `getScenario`(전망과 같은 소유자 판정 · 404) |

### 2. 응답 → 화면 매핑

| 항목 | 내용 |
|---|---|
| 사건 분포 (FR-10) | 3종이 다 있어야 분포를 준다. 없으면 사유만 |
| 쏠림 입력 신선도 (FR-11) | 배치 3일 초과면 `stale_inputs`. 미결제약정 1일 초과면 빼고, 모르는 상태 코드면 칸을 뺀다 |
| 범위 사유 (2026-10-23) | 국내 상태 사유 4개를 `KNOWN_RANGE_REASONS` 에 둔다(`FC-REQ-020` FR-9). `ForecastBlockedReason` 에 `not_sharper_than_baseline` · `skill_not_significant` 포함. 없으면 "표본이 쌓이는 중"(`insufficient_sample`)으로 접힌다 |
| 해설 허용 숫자 (2026-11-18) | 해설 허용 숫자(`allowedFacts`)에 에이전트 도구 사실 — 예측 계약 숫자는 모든 칸, 제목 줄 숫자는 뉴스 칸만(기사 규칙과 같다). 주인 `SRV-REQ-059` |
| 해설 막힘 (2026-11-10) | 해설은 판단 꼬리표로 막지 않는다(`ExplainBlockedReason` = `facts_unavailable` 하나) |
| 인용 출처 (FR-12) | `message.card.citations[]` = `{ title, source, url, publishedAt }`. `url` 은 `http(s)` 만(`citableUrl` — 수집 주소는 외부 입력이라 `javascript:` 를 막는다), 아니면 `null`. 둘 다 프롬프트 · 사실 지문(`explanationFactsHash`)에 넣지 않는다 — 문장이 쓰는 사실이 아니라 화면 링크다 |

### 3. 해설 검증기 · 문장 규칙

| 항목 | 내용 |
|---|---|
| 검증기 (FR-7) | 해설 검증기(숫자 대조 · 금지어 · 명령형) · 템플릿 해설 · 기존 규칙 문장 명령형 수정 |
| 숫자 대조 (FR-7a) | 값 · 단위 · 방향으로 대조한다(F009 슬라이스 0 C03). 원 · 억 · 만은 원으로 환산해 맞춘다. 1~12 는 세는 말(가지 · 개 · 차 …)이 붙을 때만 허용. 방향이 둘 다 있고 다르면 다른 사실. "~해서 · 때문에 · 영향으로" 인과 문장은 사실과 맞은 숫자가 없으면 버린다(`unsupported_causal` → 템플릿). 지표 이름(metricId)은 C01 뒤 — 근거가 자유 문자열이라 구조로 알 수 없다 |
| 명령형 빈틈 (FR-13) | 매매 동사 뒤 부정 명령(`마세요 · 마십시오 · 말라`)과 `-(으)세요 · -십시오` 어미도 `imperative_trade`. 완곡 권유(`advice_wording`: "고려해볼 만" · "~것이 좋아(적절해) 보입니다" · "전략이 유효" · "접근이 필요" · "보는 게 중요해요" · "필요가 있어요/생겨요" · "열어 둘 필요"), 문장 안 줄 라벨 · 칸 이름(`prompt_label`), 판단 문단은 문장 단위, 금액 사실 방향 없음(`SRV-REQ-050` FR-11 · 14), 가격 수준 목표("N달러까지 상승" → `target_price`)도 거른다 |
| 한국어 조사 (FR-14) | `shared/lib/josa.ts` `withJosa` — `es-hangul` `josa` + 영문은 알파벳 읽기(L · M · N · R 만 받침) · 숫자는 끝자리 · `%` 는 퍼센트. 결정적. 템플릿 중 변수 뒤 조사 자리(`explain.ts` 행동 안내 2곳 — "SOL는" → "SOL은")에 적용. 변형 문장은 아직 없다 — 생기면 같은 이유로 해시로 고른다 |
| 품질 측정 (FR-15) | 픽스처 50건 자동 지표(`explanationQuality.test.ts`: 검증기 탈락 0 · 금지어 0 · 인용 100% · 평균 ≤ 60자 · 최대 ≤ 160자 · 빈 칸 0) + 블라인드 A/B 평가지(`npm run explain:ab` — 템플릿 vs 검증 통과 LLM 20건, 키 분리, `--score` 집계). 사람 평가는 사용자가 한다. 사실표 문장 상한 시험 — 50건 평균 5문장 · 버림 0 |
| LLM 다듬기 스위치 (FR-16) | `COACH_EXPLAIN_LLM=on\|off`(기본 on). `off` 면 배치가 만들지 않고 화면은 사실표 문장. 공급자 라우팅은 `SRV-REQ-050` |
| 템플릿 문장 (FR-17) | 첫 문장은 판단 문장 그대로. 규칙이 준 주의가 없으면 "이 판단에 규칙이 적은 주의 사항은 없습니다." |
| 입력 밖 문장 | 입력이 말하지 않은 "마감"은 거른다 · 규칙 주의가 없으면 주의 칸을 비운다(내부 문구 0) · 원인 단계 '없음'이면 원인 줄은 서버 문장(`fixedCauseLine`, 모델이 원인을 다시 말하면 버린다). 프롬프트 @4 · 검증기 @5 (`explanationTemplate.ts`, `SRV-REQ-060`) |

### 4. Empty / Error

| 경우 | 응답 |
|---|---|
| 소유자 아님 | 404 |
| 3종 중 하나라도 없음 | 분포 없이 사유만 |
| 모르는 상태 코드 · 오래된 입력 | 칸을 빼거나 `stale_inputs` |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. FR 표 · 본문 배너를 API Specs · API Integration 으로 옮기고, 은퇴한 FR 은 여기에 적었다
  - 2026-10-29 전수 조사 정정: FR-9 history 일봉은 업비트 1d + 국내 KIS(`v_daily_close`, `SRV-REQ-040` FR-39)
  - 은퇴(2026-11-12): FR-1 `GET /api/coach/forecast?symbol=BTC`(기간 4개, 막힌 기간은 사유만, 17a-1) · FR-3 로그수익률 분위수 → 가격(기준가 × e^q), 보유 수량 → "이 주에 판다면" 평가금액 변화 범위(원 정수) · FR-4 전망 3종 — 채점 이력 · 기준 대비(폭 · 기준 폭 · pinball) · 빗나간 사례, 하나라도 없으면 범위 없음 · FR-5 방향은 기준을 이긴 기간(`renderable`)에만, 기저율과 한 묶음 · FR-6 `forecast.v_forecast_card` 뷰만 `$queryRaw` · FR-9 응답에 `history` — 전망이 쓴 것과 같은 일봉(업비트 1d) 최근 56개, `forecast.v_daily_close` 뷰. 화면 소비처 0 이라 경로 삭제(서버 `GetSymbolForecast` · `toForecastHorizon` · 리더 `cards` · `recentCloses`, BFF `getForecast` · `forecast.viewmodel` · 라우트). FR-2 소유자 404 는 events · positioning 에 그대로
  - 은퇴(2026-11-11 F017 v2 단계 3): FR-8 SSE 스트림 해설 `POST /api/ai-coach/explain/stream` — 템플릿 먼저 흘리고(delta), 같은 시각 출발한 LLM 이 검증을 통과하면 `replace`. 단계 이벤트는 실제 작업 경계에서만. LLM 원문은 흐르지 않는다. 15초 ping · 끊기면 LLM 까지 중단 · 한도는 단건과 공유(완료 2026-09-24). 해설은 배치가 미리 만든다(`SRV-REQ-053` FR-3)
  - 완료 상태(옛 표): FR-1 완료(17a-1) · FR-7 완료(17a-2) · FR-7a 완료(2026-09-24, 지표 이름 제외) · FR-10 완료(2026-09-24) · FR-11 완료(2026-09-27) · FR-12~17 완료(2026-11-02)
  - FR-13 확장 이력: 같은 날 완곡 권유(`advice_wording`) 확장 → 2026-11-02 로컬 Claude 블라인드로 더 확장. 전엔 "진입하지 마세요" · "분할 기준을 먼저 잡으세요"(`modeDecision` 헤드라인) · "확인하세요 · 기다리세요 · 설정하세요"(`behavior` · `profitPlan` 규칙 4문장)가 통과했다(헤드라인 2 포함 6개) — 전부 사실 서술로 고침(FEATURE-008 FR-43 · 49). 블라인드 평가 · 실호출 문장이 근거, 1차 평가지 Gemini 문장에서 15문장 더 걸러짐
  - FR-15 평가 이력: 픽스처 50 · 평가지 2회 · 평가는 독립 모델 평가자 3(opus · sonnet · haiku, 키 미열람) 다수결(사용자 "사람이 직접 하지 말고") — 1차 템플릿 20/20(평가자별 20 · 20 · 19) · 2차(입력 사실 칸 보완 + 새 검증기 재적용) 20/20(20 · 20 · 16). `ratings.json` 두 개
  - FR-16 이력: 스위치 `off` 면 원장도 읽지 않고 LLM 을 부르지 않는다 — 스트림은 다듬기 · 검사 `skipped` · `source: template`(옛 스트림 경로)
  - FR-17 이력: 전엔 `"…입니다. …"입니다.` 처럼 따옴표 안 두 문장 + "입니다", 입력에 없는 일반론 "가격 변동이 커질 수 있는 구간입니다." — 평가자 셋이 근거 없는 문장으로 짚음
  - FR-12 근거: FEATURE-008 FR-44(2026-11-02). FR-14 근거: FEATURE-008 FR-48. FR-15 근거: FEATURE-008 FR-49
  - FR-11 입력: `current` = 지금 쏠림 · 20일 안 교차 · 상태 코드 · 배치 3일 초과 `stale_inputs`
- **2026-11-20**: 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0
- **2026-11-18**: `SRV-REQ-060` 짝(`feat/srv-req-060-explain-reason-line`) — `explanationTemplate.ts` · `explanationQuality.test.ts`(머리 주인): 입력이 말하지 않은 "마감" 거름 · 규칙 주의가 없으면 주의 칸을 비움(내부 문구 0) · 원인 단계 '없음'이면 원인 줄은 서버 문장(`fixedCauseLine`, 모델이 원인을 다시 말하면 버림). 프롬프트 @4 · 검증기 @5
- **2026-11-18**: 해설 허용 숫자(`allowedFacts`)에 에이전트 도구 사실 — 예측 계약 숫자는 모든 칸, 제목 줄 숫자는 뉴스 칸만(기사 규칙과 같다). 도구 칸이 없으면 동작 같음(주인 `SRV-REQ-059`, 루트 `requirements/specs/done/F008-O3-agent-tools-slice.md`)
- **2026-11-17**: F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`) — 짝 — `GetSymbolEvents` 에 `earnings` · 종류 표(`EVENT_KIND_META`) 둘
- **2026-11-13**: F017 v4 1f 짝(`SRV-REQ-053` FR-16) — `explanationQuality.test.ts`(머리 주인) — 사실표 문장 상한 시험 · 소식 분모를 칸 상한(1)으로. 50건 평균 5문장 · 버림 0
- **2026-11-12**: `GET /api/coach/forecast`(주간 변동 범위) 서버 · BFF 경로 삭제 — 화면 소비처 0(F017 v2 단계 5 가 시나리오 카드로 교체) · 코치 도구 · 해설 읽기 0 확인. 서버 `GetSymbolForecast` · `toForecastHorizon` · 리더 `cards` · `recentCloses`, BFF `getForecast` · `forecast.viewmodel` · 라우트. 예측 쪽 생성은 그대로. 서버 test 1238 → 1223 · BFF 456 → 447(지운 기능의 테스트만)
- **2026-11-11**: F017 v2 단계 5 — `coachTools.controller` 에 `getScenario`(전망과 같은 소유자 판정 · 404). `/api/coach/forecast` 는 그대로(화면 소비처 0 — `FE-REQ-064` FR-4)
- **2026-11-11**: **F017 v2 단계 3**(`feat/f017-s3-explain-always`) — FR-8 해설 스트림 · FR-16 `COACH_EXPLAIN_LLM` — 스트림 경로 **은퇴**(해설은 배치가 미리 만든다, `SRV-REQ-053` FR-3). `COACH_EXPLAIN_LLM=off` 면 배치가 만들지 않고 화면은 사실표 문장
- **2026-11-11**: `feat/f017-s2-checks-plain-line`: `coachTools.controller.ts` 에 `getTradeCheck` 핸들러. 기존 핸들러 무변경. 주인 REQ 는 `SRV-REQ-053` · BFF `BFF-REQ-052` · FE `FE-REQ-064`
- **2026-11-10**: — F017 v2 단계 1(`d6105374`) — 해설은 판단 꼬리표로 막지 않는다(`ExplainBlockedReason` = `facts_unavailable` 하나)
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-server/src/coach/application/ExplainCoachDecision.ts` — 국내 소유자 판정 걷기(`ADR-011`) — 시세 · 관심 · 거래 · 국내 판단 · 미러 · 복기 · 해설은 로그인 전체(시세는 게스트 포함), 전망 셋만 소유자
  - `salt-server/src/coach/presentation/coachTools.controller.ts` — Swagger · 컨트롤러 — 국내 "소유자 전용 404" 문구 · 인자 정리
- **2026-11-02**: F008 슬라이스 24 국내 증시 일정(`feat/f008-slice24-kr-market-events`): `macroEvents.ts` 종류 표 `EVENT_KIND_META`(지역 · 범위) · 자산군별 지역 · 계약 위반 행 버림 · 종목 사건 → 시장 일정 순(`SRV-REQ-041` FR-1~3)
- **2026-11-02**: 검증기 후속 — `prompt_label`(블라인드 3회차 "뉴스1과…" 누출) · FR-13 행 그 자리에 확장 기록. 루트 `requirements/specs/done/F008-explain-llm-routing-slice.md`
- **2026-11-02**: 해설 스트림 의미 변경 — 토큰 스트림 공급자(로컬 Claude)는 검사를 통과한 문장을 즉시 `delta`(템플릿 선흘림 없음), 그 밖은 예전 길. FR-13 완곡 권유 확장("보는 게 중요해요" · "필요가 있어요/생겨요" · "열어 둘 필요") · 판단 문단 문장 단위 · 금액 사실 방향 없음. 평가지 `--provider` · 관찰 기간 줄 · 이름 버그. 근거 `SRV-REQ-050` FR-11 · 13 · 14. 루트 `requirements/specs/done/F008-explain-llm-routing-slice.md`
- **2026-11-02**: 후속(사용자 "베스트로 니가 해 사람이 직접 하지말고") — FR-15 평가 완료(독립 평가자 3 · 2회 · 템플릿 20/20) · FR-13 확장(완곡 권유 · 가격 수준 목표) · FR-16 전체 스위치 · FR-17 템플릿 문장. 평가지 스크립트 입력 사실 보완 · `--reuse` · 간격 8초. 다듬기 공급자 라우팅은 `SRV-REQ-050`(to-do)
- **2026-11-02**: **F008 해설 근거 슬라이스.** FR-12 인용 주소 · 시각 · FR-13 검증기 부정 명령 · `-세요` · FR-14 조사(`es-hangul` 2.4.0 + 영문 · 숫자 래퍼) · FR-15 품질 측정(픽스처 50 · A/B 평가지). 루트 `requirements/specs/done/F008-explain-citations-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-23**: **F011 슬라이스 5d — 국내 범위 사유 2개.** `ForecastBlockedReason` · `KNOWN_RANGE_REASONS` 에 `not_sharper_than_baseline` · `skill_not_significant`(국내 거부권 · 풀링 패배, `FC-REQ-020` FR-1 · FR-2 · ADR-003 §8). 없으면 "표본이 쌓이는 중"(`insufficient_sample`)으로 접혀 거짓 사유가 됐다. 응답 모양 무변경(사유 문자열 값만 늘어남). 근거 `reports/checklists/SRV-REQ-037.md` §5d
- **2026-10-23**: F011 5e — 국내 상태 사유 4개를 `KNOWN_RANGE_REASONS` 에(`FC-REQ-020` FR-9). 없으면 "표본이 쌓이는 중"으로 접힌다
- **2026-09-27**: **F008 슬라이스 23 — FR-11 쏠림 신호.** `FC-REQ-007` · `DB-REQ-029` FR-16 · 17. 새 경로 `/api/coach/positioning`(BFF `BFF-REQ-037` FR-9 짝). 근거 `reports/checklists/SRV-REQ-037.md` §슬라이스 23
- **2026-09-24**: **F009 슬라이스 0 — C03.** FR-7a 신설 · 구현. 근거 `reports/checklists/SRV-REQ-037.md` C03 절
