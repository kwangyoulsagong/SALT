---
id: FE-REQ-038
feature: F008
area: fe
kind: UI
title: "투자 > 상세 분석 가격 변동 범위 카드 UI 정의 (소유자 전용)"
priority: high
labels: [UI 정의, 투자, 전망]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md
---

## Summary

상세 분석의 가격 변동 범위 카드와 그 옆 카드(주요 사건 · 쏠림 신호)의 UI를 정의한다. 소유자 전용이고, 비소유자 · 로그아웃 · 불러오는 중에는 자리 자체가 없다.

범위 카드는 과거 일봉 선 + "지금"에서 펼쳐지는 부채꼴 차트이고, 기간 하이라이트가 자동으로 넘어간다.

---

## Layout Explanation

### 가격 변동 범위 카드

#### 차트 (FR-8)

| Property | Value |
|---|---|
| 모양 | 선 + 부채꼴 차트 |
| 과거 | 8주 일봉 실선 |
| 미래 | "지금"에서 펼쳐지는 90% / 50% 범위, 점선 중앙값 |
| 폭 비율 | 과거 : 미래 = 58 : 42 |
| 선 끝 | 마지막 일봉 |
| 접근성 | 차트는 `aria-hidden`, 같은 숫자를 화면 밖 표로 읽는다(FR-11) |

#### 현재가 점 (FR-9)

| 항목 | 표시 |
|---|---|
| 점 | "지금"에서 숨 쉰다 |
| 값이 오면 | 미끄러진다(WS, 500ms throttle) |

#### 기간 하이라이트 (FR-10)

| 항목 | 표시 |
|---|---|
| 자동 | 1주 → 2주 … 2.8초마다 넘어간다 |
| 칩으로 고르면 | 자동 넘김이 멈춘다 |
| 아래 | 고른 기간의 범위 · 중앙값 · `이 주에 판다면` 이 올라온다 |
| 줄인 모션 | 자동 넘김 없음 |

#### 이 주에 판다면 (FR-2)

| 항목 | 표시 |
|---|---|
| 내용 | 보유 수량 기준 평가금액 변화(서버 값) |
| 부호 | 부호 문자 + 국내 색 |

#### 성적 (FR-3)

| 항목 | 표시 |
|---|---|
| 한 줄에 | 실제 적중 · 범위 폭(단순 예측 대비) · 표본 |
| 라벨 | 백테스트 |

#### 빗나간 때 · 꺼 둔 기간 (FR-4)

| 항목 | 표시 |
|---|---|
| 내용 | 빗나간 때 · 꺼 둔 기간의 사유 |

#### 보이는 조건 (FR-5)

| 대상 | 표시 |
|---|---|
| 비소유자(404) · 로그아웃 · 불러오는 중 | 자리 자체가 없다 |

#### 움직임 (FR-6)

| 항목 | 표시 |
|---|---|
| 순서 | 선이 그려지고 → 범위가 펼쳐지고 → 하이라이트가 뜬다 |
| 줄인 모션 | 즉시 |

### 상세 머리 가격 · 변동률 (FR-12)

| 항목 | 표시 |
|---|---|
| 첫 값 | 서버 값으로 먼저 그린다(SEO) |
| WS 가 오면 | 값을 바꾼다 |
| 바뀔 때 | 색 밑줄이 한 번 스친다 |

### 주요 사건 카드 (FR-13)

| 항목 | 표시 |
|---|---|
| 일정 | 다가오는 일정(D-day · 서울 시각) |
| 펼침 | 한 번에 하나 |
| 기간 | 하루 / 5일 / 20일 고르기 |
| 차트 | `이 일정 뒤` 와 `평소` 를 같은 축에(0% 점선) |
| 숫자 | 평소 대비 움직임 배수 · 오른 비율 · 표본 · 선반영 · 빗나간 때 |
| 접근성 | 화면 밖 표 |
| 금지 | 호재 · 악재 표시 없음. 줄인 모션이면 즉시 |

### 쏠림 신호 카드 (FR-14)

| 항목 | 표시 |
|---|---|
| 선물 펀딩비 | 8시간 비율 · `1년 중 상위/하위 N%` 상태 칩 · 미결제약정 · 쏠림일 때만 `통상 해석` 한 줄 |
| 김치 프리미엄 | 값 · 확정 부호와 날짜 · 확정 전이면 한 줄 · ECB 환율과 날짜 |
| 이어진 신호(`current`) | 과거 반응 — 주요 사건과 같은 `ReactionDetail`(기간 고르기 · 같은 축 두 막대 · 빗나간 때) |
| 색 | 판정 색 없음(중립 칩) |
| 보이는 조건 | 소유자만(404 = 자리 없음). 토큰은 `useHasAccessToken` |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 표(FEATURE-008 대응 · 상태)와 파일 중간에 섞여 있던 Changelog 줄을 아래에 모았다
  - 대체됨: FR-1(기간별 90% 범위 띠 + 가격 표, FEATURE-008 FR-65)은 FR-8(선 + 부채꼴, 사용자 "이 차트는 사람들이 모를거같에")로 대체
  - 은퇴: FR-7 해설 SSE 스트리밍 카드(단계 체크리스트 · 타자 표시 · 뉴스 출처 칩 · `규칙 기반 설명` 배지 · 막힌 모드 자리)는 2026-11-11 은퇴 — 해설은 배치가 미리 만든 것을 읽는다(`GET /api/app/ai-coach/explanation`, `BFF-REQ-052` FR-2 · `SRV-REQ-053` FR-3 · `FE-REQ-064` FR-2). `POST …/explain` · `…/explain/stream` 과 중계 · 화면은 지웠다(제거 = 404)
  - FEATURE-008 대응: FR-2 FR-65 · FR-3 FR-10 · 67 · FR-4 FR-66 · FR-5 ADR-003 · FR-6 FR-62 · 64 · FR-9 FR-62 · FR-10 FR-62 · 64 · FR-11 a11y · FR-12 사용자 요청 · FR-13 FR-29~31 · FR-14 FR-32 · 53 · FR-7 FR-60~64
  - 완료일: FR-13 2026-09-24 · FR-14 2026-09-27
- **2026-11-17**: F008 슬라이스 24 2단계(`feat/f008-slice24-s2-earnings-window`, 루트 `requirements/specs/in-progress/F008-slice24-kr-market-events-slice.md`) — 짝 — `EventsCard` · `eventMessages` 에 실적 공시 줄(주인 `FE-REQ-046` FR-3)
- **2026-11-11**: 해설 스트림 카드 **은퇴** — 늘 보이는 4단 해설 칸(`FE-REQ-064` FR-2). `@repo/core` `explainStream.ts` → `explanation.ts` — F017 v2 단계 3(`feat/f017-s3-explain-always`)
- **2026-11-10**: F017 v2 단계 1(`f7ce96dc` · `41447893`) — 해설 카드 막힌 모드 분기 삭제 · 성적 · 사례 중복 제거(판단 카드가 3종을 늘 보임)
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): 파일만 걸침 — `packages/domain-invest/src/entities/coach/api/useSymbolEvents.ts` `packages/domain-invest/src/entities/coach/api/useSymbolForecast.ts` `packages/domain-invest/src/entities/coach/api/useSymbolPositioning.ts`(이 REQ 가 머리 주석 주인)에서 토큰 헤더(`authHeader()`)를 뺐다 · 로그인 여부 `useHasSession`. 토큰은 httpOnly 쿠키 · 같은 origin 이라 브라우저가 싣는다(`721063fc`). 화면 · 동작 무변경
- **2026-11-04**: `ForecastFanChart` 의 렌더 중 `Date.now()` 두 줄에 `no-render-read` 예외 주석 — 전망은 소유자 전용 조회라 마운트 뒤 브라우저에서만 그려진다(서버 렌더에 없음, `DEV-001`)
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`) · 조회 훅 렌더 중 `localStorage` 토큰 읽기 → `useHasAccessToken`(`/search` 수화 불일치 수정)(`b4a59677`). 파일 11개(경로 이동 내용 무변경 4 · 수정 7 · 추가 0 · 삭제 0). 화면 · 동작이 바뀐 몫은 위 커밋 설명대로
- **2026-11-02**: F008 슬라이스 24 국내 증시 일정(`feat/f008-slice24-kr-market-events`): `EventsCard` 가 국내 · 미국 섞임을 그린다 — 지역 표시 · 짧은 이름 · 범위 묶음 · 국내 안내 문구(`FE-REQ-046` FR-1 · 2). 종류 이름은 `@repo/core/coach` 한 벌
- **2026-11-02**: 해설 카드 끝 문구 — 흘린 문장("Claude 문장을 한 문장씩 검사해 보여 드렸어요") · 공급자별 교체 알림. 근거 `FE-REQ-059`. 루트 `requirements/specs/done/F008-explain-llm-routing-slice.md`
- **2026-11-02**: **FR-7 출처 칩 → 원문 링크 + 게시 시각**(FEATURE-008 FR-44 · `SRV-REQ-037` FR-12). `ExplainCitation` 에 `url` · `publishedAt`(`@repo/core`). 시각 문구는 클라이언트(`formatRelativeTime`). 초점 표시는 다른 폼과 같은 `neutral[800]`. 루트 `requirements/specs/done/F008-explain-citations-slice.md`
- **2026-10-28**: `F000-api-error-normalize`(파일만 걸침) — 404 = 소유자 아님은 `hasApiStatus` · 해설 429 = 잠시 후 판정 그대로 · `StreamHttpError` → `ApiError`. 동작 변화: 연결 실패(`TypeError`) · 429 는 다시 부르지 않는다
- **2026-10-23**: 막힘 사유 문구 2개 — `not_sharper_than_baseline` "단순 예측보다 범위가 좁지 않아 꺼 둠" · `skill_not_significant` "단순 예측보다 낫다는 근거가 부족해 꺼 둠"(국내 거부권 · 풀링 패배, ADR-003 §8). 없으면 "지금은 보여 드릴 수 없어요" 로 떨어졌다
- **2026-10-23**: **F011 슬라이스 5d — 국내 주식이 같은 카드를 쓴다.** `ForecastCard` 에 선택 prop `assetType`(기본 `crypto`). `kr_stock` 이면 거래일 안내 줄 · 기준가 "개장 전 · 직전 거래일 종가" · 시나리오 "기간 끝에 판다면 — 보유 N주". 코인 출력 무변경(prop 생략 = 이전과 같은 JSX). 문구는 `FORECAST_MESSAGES.kr`. 근거 `FE-REQ-041` FR-23 · `reports/checklists/FE-REQ-038.md` §슬라이스 5d
- **2026-10-23**: F011 5e — 막힘 문구 4개(국내 상태, `FC-REQ-020` FR-9). 코인 경로에는 나오지 않는 사유
- **2026-09-27**: **F008 슬라이스 23 — FR-14 쏠림 신호 카드.** 주요 사건 카드의 반응 분포를 `ReactionDetail` 로 떼어 두 카드가 같이 쓴다(동작 변화 없음). 근거 `reports/checklists/FE-REQ-038.md` §슬라이스 23
- **2026-09-27**: FR-7 — 판단이 막힌 모드에서 해설 카드가 자리째 사라지던 것을 고쳤다(사용자 신고 "AI 코치해설은 왜 없어짐?"). C06(`6c18593`) 이후 판단 표본을 live 만 세면서 표본 20 미만 종목의 판단이 닫혔고, 카드가 `null` 을 돌려 기능이 없어진 것처럼 보였다. 자리 · 이유 · 표본 수만 남기고 3종 규칙은 그대로. 슬라이스 3(`68d6bd0`)이 거래 기록 폼 아래로 밀어 둔 해설 · 수익 플랜을 위로 되돌렸다. 사용자 결정(2026-09-27): 게이트 유지 · 이유 표시 · 위로 이동. 근거 `reports/checklists/FE-REQ-038.md` §2026-09-27
