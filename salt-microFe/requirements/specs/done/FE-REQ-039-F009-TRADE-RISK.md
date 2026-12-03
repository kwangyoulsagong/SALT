---
id: FE-REQ-039
feature: F009
area: fe
kind: UI
title: "투자 > 거래 기록 폼 · 내 계획 · 리스크 게이지 · 내 거래 미러 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-009-behavior-risk-coach.md
---

## Summary

거래 기록 폼 · 계획(선택) · 사이즈 결과 줄 · 내 계획 카드 · 리스크 게이지 · 3종 고지 · 내 거래 미러 · 태그 확정 · 폼 한 줄 · 월간 복기의 UI를 정의한다(F009 슬라이스 3 · 5).

사용자가 이미 한 거래를 적고, 원하면 손절가 · 이유를 붙이고, 그 크기가 내 손실 예산에서 얼마인지 서버 숫자로 본다. 새 화면은 없고 종목 상세 우측과 코치 리포트 안의 카드다.

---

## Layout Explanation

### 공통 값

| Property | Value |
|---|---|
| 밀도 | 조밀형 — 본문 13px · 보조 12px · 라벨 열 약 70px |
| 입력 | 32px · 0.75px 안쪽 헤어라인 · 초점 2px 진한 링 · 단위는 입력 안 오른쪽 |
| 보조 버튼 | 28px · 모서리 7 · 옅은 면 `rgba(7,25,76,.04)` · 13/600 |
| 간격 | 한 묶음 안 행 8px · 묶음 사이 14~16px |
| 패널 | 기존 표면(흰 면 · 모서리 16 · 1px 안쪽 헤어라인, `shared/ui/surface.css.ts`) |
| 계획(선택) 머리 | 셀렉트 행과 같은 높이 + 셰브론(접힘 구역) |

### 거래 기록 카드 (FR-1)

| 항목 | 내용 |
|---|---|
| 위치 | `features/record-transaction` 거래 기록 카드 |
| 구분 | 매수 · 매도 라디오그룹 |
| 입력 | 수량 · 단가(`현재가` 옮겨 적기) · 날짜(오늘 기본, 오늘이면 보내지 않음) |
| 버튼 | `기록하기` — 모달 · 확인 단계 없음 |

### 계획(선택) (FR-2)

| 항목 | 내용 |
|---|---|
| 구성 | 접힘 — 손절가 · 이유(200자) |
| 필수 여부 | 어떤 필드도 필수가 아니다. 비우면 계획을 만들지 않는다 |

### 사이즈 결과 줄 (FR-3 · FR-4)

| 항목 | 내용 |
|---|---|
| 계산 시점 | 입력이 멈추고 300ms 뒤 서버 계산. 이전 결과를 흐리게 두고 자리를 지킨다 |
| 줄 | 최대 손실 · 1회 한도 대비 · 월 잔여 대비 · 변동성 기준 참고 비중 vs 거래 후 · 참고 수량 상한(`limitedBy`) · 5연속 손절 · 가정(편도 수수료 · 갭 미반영 · 기본 목표 변동성) |
| 못 구한 값 | 줄을 빼고 사유 한 줄(같은 사유는 한 번) |

### 거래 기록 실패 · 부분 실패 (FR-5 · FR-6)

| 상태 | 표시 |
|---|---|
| 계획만 실패 | `거래는 기록했어요 · 계획만 다시 저장` — 같은 거래 id 로 다시 저장 |
| 보유 부족 매도(서버 `PORTFOLIO_INSUFFICIENT_QUANTITY`) · 로그아웃 · 실패 | 실패 문구를 보이고 입력은 그대로 둔다 |

### 내 계획 카드 (FR-7)

| 항목 | 내용 |
|---|---|
| 위치 | 종목 상세 우측 시나리오 카드 아래 |
| 구성 | 최신 계획의 방향 · D+N · 작성일 · 거래 연결 · 손절가 · 현재가 · 이유 · 판정 라벨(글자만) · 이전 계획 수 |
| 넣지 않은 것 | 거리 · 도달 확률 |

### 리스크 게이지 (FR-8 · FR-10 · FR-27)

| 게이지 | 표시 |
|---|---|
| 이번 달 손실 예산 | 사용 / 예산 · 막대 · 사용률 |
| 종목 집중도 | 종목 비중 · 내 상한 |
| 최근 1년 회전율 | 배수 · 올해 수수료 · 거래 수 |
| 흔들림 몫(FR-27) | 종목 아이콘 · 이름(`CaseIdentity` — 국내는 서버 이름) + `몫 · 비중 N%`. 몫 큰 순 위 4종목 + 음수 몫(`N% 줄임`)은 늘 보이고 나머지는 `그 밖 N종목`. 종목 하나면 칸 없음 |
| 나빴던 날 평균(FR-27) | 서버 금액 · `최근 1년 가장 나빴던 N일(국내 보유면 거래일) 평균 · 보유의 −X%` · 가장 나빴던 날 · `다시 일어날 확률은 말하지 않아요`. 막대 · `넘었어요` 없음. 옛 BFF 면 두 칸 없음 |

- 기준이 없으면 `기준을 정하면 보여요`(막대 없음). 넘으면 막대 색 + `기준을 넘었어요` 글자(막지 않는다).
- 게이지 자리는 코치 리포트다 — 웹에 포지션 화면(`position-overview`)이 없다. 리포트와 따로 부르고 따로 실패한다.
- 흔들림 몫 · 나빴던 날 평균을 더해 지금 게이지 5 + 측정 2다.

### 위험 기준 입력 (FR-9 · FR-22)

| 항목 | 내용 |
|---|---|
| 위치 | `features/set-risk-budget` |
| 입력 | 월 허용 손실 · 1회 최대 손실(원). 비우면 지움(`null`) |
| 시작 상태 | 기준이 없으면 펼친 채로 시작. 이미 % 로 정한 기준은 한 줄로 보인다 |
| IPS 3문항(FR-22) | 원/% 고르기(`SegmentedControl`, 단위를 바꾸면 칸을 비움) · 한 종목 상한(%, 비우면 기본 60%, 고치지 않으면 보내지 않음). 기준이 없으면 `세 가지만 정하면` 안내와 함께 펼친 채 시작 |
| 위치(FR-22) | 코치 대화 화면이 없어 게이지 패널에서(2026-09-27 사용자 결정) |

- % 는 적은 숫자를 비율로 옮길 뿐이다 — 원 환산은 서버.
- 손절 % 프리셋과 켈리 섹션은 두지 않는다(하지 않는 것).

### 3종 고지 (FR-11)

| 항목 | 내용 |
|---|---|
| 구성 | `@repo/ui/disclosureSlot`(세 줄 튜플 필수 · 끄는 prop 없음) + `entities/coach` `CoachDisclosure`(prop 없음) |
| 붙는 곳 | 새 카드 셋에 고정 |

### 입력 칸 변형 (FR-12)

| 항목 | 내용 |
|---|---|
| 컴포넌트 | `@repo/ui/textField` `compact` 변형 + 스토리 |
| 값 | 32px · 헤어라인 · 초점 링 · 오류 링 |

### 매입가 숨김 (FR-13)

| 항목 | 내용 |
|---|---|
| 토글 | 리스크 예산 패널 아래(`features/toggle-purchase-price`, PATCH `/api/app/ai-coach/profile`) |
| 숨는 곳 | 홈 투자 카드(손익률 대신 종목 수 + 값 아래) · 코치 리포트 맨 위 `내 보유`(종목별 손익률 칸 · 목록 아래). 웹에서 손익률을 보이는 곳은 이 둘뿐이다 |
| 한 줄 | `오늘 처음 본다면, 지금 값으로 이만큼 담을까요?` — 판정은 BFF(`BFF-REQ-046`, 설정을 못 받으면 숨김 쪽) |
| 설정 전 | 설정이 오기 전엔 손익률을 그리지 않고, 못 불러오면 서버 기본(보임) |
| 평단 | 웹에 평단 화면은 없다 |
| 토글 위치 | 포트폴리오 · 코치 설정에 둔다. 문구 `포트폴리오와 홈 투자 카드`(`FE-REQ-069`) |

### 내 거래 미러 (FR-14 · FR-15 · FR-16 · FR-20 · FR-25 · FR-26)

| 항목 | 내용 |
|---|---|
| 위치 | 코치 리포트 `내 거래 미러` 섹션(`widgets/coach-console` `MirrorPanel`). 리포트 · 게이지와 따로 부르고 따로 실패. 리포트가 `unavailable` 이어도 보인다 |
| 줄 | `entities/coach` `MirrorLines`(표시만) — 익절 · 손절 보유일 + PGR/PLR · 그냥 들고 있었으면 vs 실제 + 수수료 몫 · 계획 지킴(판정 수 · 비율 · 평균 수익률) · 실수 태그별 손익 · 기대값(R 또는 %) · 회전율 + 기준선 출처 |
| 표본 | 줄마다 표본 배지, 20 미만은 `표본 부족` 배지 + 굵기로 흐림(값은 보인다). 재료가 없으면 `기록이 모자라` |
| 엣지 없음 배지 | 서버 `noEdge` 인 태그 줄에만(FR-16). 판정은 서버 |
| 최근 행동(FR-20) | 기존 리포트의 `최근 거래 기록` 패널을 지우고 미러 안 `최근 행동` 줄로(`BehaviorFactList` 삭제) |
| 연승 · 연패(FR-25) | 태그 손익 · 엣지와 회전율 사이. 지금 이어지는 연승/연패(없으면 `없어요`) · 가장 길었던 연승 · 연패. `N연승 뒤 매수 금액이 평소의 X배였어요`는 서버 `observed` 일 때만, 그때 `매수 금액으로 비교했어요 · 자본이 늘어난 몫은 가르지 않았어요` 한 줄을 같이. 표본 배지 기준은 서버 `minSample`. 청산이 없으면 줄이 없다. 지시 문구 없음 |
| 진입 시간대 · 요일(FR-26) | 새벽(0~6시) · 오전 · 오후 · 저녁 4구간과 월~일, 칸마다 `N건 · 이익 X% · 평균 ±Y% · ±Z원`, 0건 칸은 뺀다. 줄마다 표본 부족 배지. 시각을 적은 진입이 없으면 시간대 목록 없음(요일은 보임) · `날짜만 적은 거래 N건은 시간대에서 뺐어요` |

### 청산별 태그 확정 (FR-17)

| 항목 | 내용 |
|---|---|
| 위치 | `features/confirm-outcome-tags` |
| 목록 | 최근 청산 20건(종목 아이콘 · 손익 · 보유일 · R · 30일 보유 대비 · 계획 라벨) |
| 상태 글자 | `자동 후보` / `확정` |
| 조작 | 그 줄에서 펼쳐 체크박스로 고르고 확정(모달 없음). 빈 선택 = 실수 없음 |
| 확정 뒤 | 목록 · 미러 · 사이즈 계산 무효화 |
| 넣지 않은 것 | 사용자 정의 태그 새로 적기 |

### 거래 폼 한 줄 (FR-18 · FR-19)

| 항목 | 내용 |
|---|---|
| 엣지 없음(FR-18) | 매수 입력 중 서버 `behavior.edgeWarnings` 를 한 줄씩(차단 아님). 요청에 `hasPlan`(손절가 또는 이유) |
| 매도 프레이밍(FR-19) | `이 종목을 오늘 처음 본다면 살까요?` + 계획 손절 vs 지금(서버 `sellFraming`). 매입가 · 손익률 없음. 입력은 그대로 진행 |
| 넣지 않은 것 | `그냥 들고 있었으면 대비 +2.1%` 조각 |

### 월간 복기 (FR-21)

| 항목 | 내용 |
|---|---|
| 위치 | 코치 리포트 월간 복기 섹션(`widgets/coach-console` `MonthlyReviewPanel` · `entities/coach` `MonthlyReviewCard`) — 미러 아래. 따로 부르고 따로 실패 |
| 구성 | 이번 달 한 가지(서버 문장) · 그달 거래 · 비용이 가장 컸던 태그 · 내 기준을 넘은 날(지금 기준이라고 밝힘) · 계획 지킴 · 익절/손절 · 그냥 들고 있었으면 · 그달 회전율 · 오를 확률 채점 |
| 달 고르기 | 저장된 달이 둘 이상이면 `select`(고른 달은 화면 상태만) |

### 시나리오 · 진입 전 체크 (FR-23 · FR-24)

| 항목 | 내용 |
|---|---|
| 시나리오(FR-23) | `내리면 얼마`(`entities/coach` `ScenarioList`) — 리스크 예산 패널 게이지 · 기준 아래. −10 · −30 · −50% 손실 · 남는 평가금 · 종목별 몫 · 2022-11 FTX 구간. 확률 문구 없음 |
| 진입 전 체크(FR-24) | `features/record-transaction` `EntryChecklist` — `계획(선택)` 안에 또 접힘, 매수 · 서버가 질문을 줄 때만. 질문 체크(네이티브 체크박스 · 무채색) + 프리모템 한 줄 → 계획 `invalidation`. 펼쳤을 때 보인 질문 · 체크를 계획 `checklist` 로. 막지 않는다 · 기록만 |
| 미러 채점 줄 | `오를 확률` 채점 줄(확률을 적은 계획이 없으면 줄 없음) |

### 하지 않는 것

- 손절 % 프리셋(−5/−8/−10%) — 가격 × 비율은 프론트 금액 계산이다(`fsd-features.md` "예외는 없다"). 서버가 프리셋 가격을 주면 붙인다.
- 켈리 섹션 — 승률 · 손익비 입력이 없다(추가 입력 2개 이내). FR-6 은 "입력이 없으면 섹션도 없다".

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현: FR-27 흔들림 몫 칸은 `entities/coach` `RiskGaugeList` `RiskShareItem`. FR-25 연승 · 연패 줄은 `mirrorMessages.ts` `streak`.
  - 구현: FR-3 결과 줄 `aria-live="polite"` · `aria-busy`(FR-4). FR-12 `@repo/ui/textField` `compact` 변형.
  - 구현: FR-13 토글은 낙관적 갱신 · 실패 시 되돌림 · 저장 중 입력 무시(`disabled` 는 키보드 포커스를 뺀다). 정정 2026-11-02: 숨는 곳은 ~~홈 보유 요약(`entities/portfolio` `HoldingSummaryList` 손익률 칸을 그리지 않는다 · 평가금액 · 합계는 그대로) + 목록 아래~~ 에서 홈 투자 카드 · 코치 리포트 `내 보유` 로 바뀌었다.
  - 배경: 참고 화면 실측(2026-09-24, 국내 증권 앱 웹 주문 패널 1920px) — 참고 패널엔 접힘 구역이 없어 `계획(선택)` 은 셀렉트 행과 같은 높이의 머리 + 셰브론으로 만들었다.
  - 전수 조사(2026-10-29) 정정: FR-13 매입가 숨김 보류 사유 `HoldingSummaryList` 소비처 0 · 손익률 화면 없음은 낡음(`entities/portfolio/ui/InvestmentSummary.tsx` 가 렌더하고 홈 `InvestmentsBlock` 이 쓴다). FR-8 리스크 게이지 3줄은 지금 게이지 5 + 측정 2(FR-27).
  - 상태: FR-1 ~ 12 완료. FR-7 거리 · 도달 확률 제외, FR-9 % 입력 제외(그 뒤 FR-22 로 닫힘), FR-17 사용자 정의 태그 제외, FR-19 일부 조각 제외(미검증 표). FR-13 완료 2026-10-29(슬라이스 10). FR-14 ~ 20 슬라이스 5, FR-21 ~ 24 슬라이스 6, FR-25 · 26 슬라이스 7.
  - 대응 FEATURE-009: FR-1 시나리오 1 · FR-10 / FR-2 FR-10 / FR-3 FR-4~8 / FR-5 FR-10 / FR-8 FR-17 · 23 · 24 / FR-9 FR-1~2 / FR-11 FR-32 / FR-13 FR-27 / FR-14 시나리오 4 / FR-15 FR-12 · 15~18 / FR-16 FR-19 / FR-17 FR-18 / FR-18 FR-19 / FR-19 시나리오 5 / FR-20 FR-21 / FR-21 시나리오 6 · FR-28 / FR-22 시나리오 7 · FR-2 · FR-31 / FR-23 FR-25 / FR-24 FR-30 · FR-13 / FR-25 FR-20 / FR-26 FR-22 / FR-27 FR-26.
- **2026-11-18**: F006 포지션 1단계 짝(`feat/f006-position-overview`) — 매입가 숨김 판정(보유 패널 인라인)을 `entities/coach` `usePurchasePriceVisibility` 로 — 두 번째 소비처(포지션 Hero 원금 · 손익)가 생겨 한 곳으로. 동작 변경 0. 루트 `requirements/specs/in-progress/F006-position-overview-slice.md`
- **2026-11-17**: **F017 v4 순서 6 — 화면 정리**(`feat/f017-v4-s6-screen-cleanup`, 파일만 걸침) — "내 거래 미러" → "내 매매 거울" 한 패널(코인 · 국내 세그먼트) · 상세 "내 계획"은 "내 거래" 한 카드 안 칸(3종 고지는 카드에 한 번 — FR-32 는 그 카드로 지킨다)(F017 v4 순서 6 · `FE-REQ-064` FR-12)
- **2026-11-11**: F017 v2 단계 5 — `TradePlanCard` 주석의 자리 설명 '변동 범위 카드 아래' → '시나리오 카드 아래'(코드 변경 0)
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-microFe/packages/domain-invest/src/features/record-transaction/ui/RecordTradeCard.tsx` — "국내 소유자 전용" 주석 정정(`ADR-011`)
  - `salt-microFe/packages/domain-invest/src/widgets/coach-console/ui/MonthlyReviewPanel.tsx` — "국내 소유자 전용" 주석 정정(`ADR-011`)
- **2026-11-10**: 커밋 대조 — 위 `FE-REQ-069` 줄의 커밋 `29b9a212`
- **2026-11-10**: 매입가 숨김 토글 — 리포트 위험 칸에서 빼고 포트폴리오 · 코치 설정에 · 문구 "포트폴리오와 홈 투자 카드"(`FE-REQ-069`)
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): 파일만 걸침 — `packages/domain-invest/src/entities/coach/api/useBehaviorMirror.ts` `packages/domain-invest/src/entities/coach/api/useCoachProfile.ts` `packages/domain-invest/src/entities/coach/api/useRiskBudget.ts` `packages/domain-invest/src/entities/coach/api/useTradePlans.ts` `packages/domain-invest/src/features/record-transaction/ui/RecordTradeCard.tsx`(이 REQ 가 머리 주석 주인)에서 토큰 헤더(`authHeader()`)를 뺐다 · 로그인 여부 `useHasSession`. 토큰은 httpOnly 쿠키 · 같은 origin 이라 브라우저가 싣는다(`721063fc`). 화면 · 동작 무변경
- **2026-11-03**: MONEY-S1b — `2bcea756` 숫자 칸을 `useNumberFields` 로: 칩 · 현재가 버튼 · 기록 뒤 비우기도 같은 규칙(안내가 남지 않음) · 1.2e-7 현재가 "1.27" 결함 닫음 · 원래 점을 받던 칸이라 price 규칙
- **2026-11-03**: MONEY-S1b — `7d22f6a1` 위험 기준 칸(원 · % · 한 종목 상한 · 투자금 · 목표 변동성) · 거래 기록 칸(수량 · 가격 · 손절): 받을 수 없는 입력(전각 점 · 가운뎃점 · 공백 — 지우면 숫자가 이어 붙어 10,005)은 값을 두고 칸 아래 안내. core 규칙 won · price · decimal. 사용자 결정(투자 동결 중이어도 같은 원인이라 같이)
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 후속 — `c5ec66ed` — 매입가 숨김 토글 설명: 숨는 자리 둘(홈 투자 카드 · 코치 리포트 "내 보유"). FR-13 본문도 그 자리 정정. 실화면 켬/끔 확인
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 셸 홈 → 도메인 요약 카드(투자 블록 · 매입가 숨김 잎 삭제)(`417076d8`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`) · 조회 훅 렌더 중 `localStorage` 토큰 읽기 → `useHasAccessToken`(`/search` 수화 불일치 수정)(`b4a59677`). 파일 28개(경로 이동 내용 무변경 12 · 수정 15 · 추가 0 · 삭제 1). 화면 · 동작이 바뀐 몫은 위 커밋 설명대로
- **2026-10-30**: F004 슬라이스 18 — FR-13 토글 코드 수정: 저장 응답을 숨김 한 필드가 아니라 설정 전체로 읽는다(`toCoachProfileSettings`) · 낙관적 갱신은 캐시가 있을 때만. 같은 토글이 설정 화면 `/settings` "보기"에도 놓인다(리포트 자리 그대로). 동작 변화 없음
- **2026-10-30**: BFF 경유 국내 주식 저장 확인(임시 계정) — 미검증 실경로 0. **done 이동** — 남은 것은 `QA-001` · 조건부 후속
- **2026-10-29**: 파일만 — 입력 디바운스 훅 `useDebouncedValue` 를 `features/record-transaction/lib` → `shared/lib`(주문 전 체크 `FE-REQ-026` FR-150~ 도 같은 300ms). 거래 기록 폼 동작 무변경. 같은 페이지에 주문 전 체크 카드가 생겼다 — 사이즈 계산과 따로 둔다(사용자 결정 2026-10-29)
- **2026-10-29**: FR-13 후속 확인 — 8개 경로 화면 글자 대조(보유 손익률은 홈에만) · 768 · 390 앱 웹뷰 토글 터치 · 설정 지연(손익률 안 그림) · 실패(보임). 코드 무변경. 남은 것 소유자 계정 화면(`QA-001`)
- **2026-10-29**: FR-13 완료(슬라이스 10) — 매입가 숨김 토글 · 홈 보유 요약 손익률 숨김. 서버 · BFF 무변경(S1 저장 · S3 통과 그대로). 주인 `FE-REQ-010` FR-5(보유 요약) Changelog
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-29**: `RiskGaugeList` 후속 — 덮은 몫 표시 내림 `formatCoveredRatio`(합산 변동성 · BTC 베타 "빼고 셌어요(보유의 N%)" — 0.995 가 "100%"로 보이던 것). 이 REQ 의 FR-27 두 칸과 같은 패널, 칸 주인은 `FE-REQ-041` FR-29 · `FE-REQ-040` FR-2
- **2026-10-29**: FR-27 — 흔들림 몫 · 나빴던 날 평균 칸(F009 FR-26). 근거 `BFF-REQ-038` FR-14 · `SRV-REQ-038` FR-17
- **2026-10-28**: `F000-api-error-normalize`(파일만 걸침) — 재시도 판정 · 에러 클래스 3개 → `ApiError`. 거래 기록 `code` 문구 매핑 무변경. 동작 변화: 연결 실패(`TypeError`) · 429 는 다시 부르지 않는다
- **2026-10-26**: F011 슬라이스 7 — `SizeCheckLines` 에 국내 주식 갭 두 줄 · 고지(`FE-REQ-041` FR-24). 코인 줄 · 문구 무변경
- **2026-10-26**: F011 슬라이스 7c — `SizeCheckLines` 국내 비용 고지를 수수료 편도 · 매도 거래세로(`FE-REQ-041` FR-27). 코인 문구 무변경
- **2026-10-26**: F011 슬라이스 7d — 국내 미러(`FE-REQ-041` FR-28): `KrMirrorLines` 가 `MirrorItem` · `worse` 를 재사용, `KR_MIRROR_MESSAGES` 는 `mirrorMessages.ts` 에 · `useKrBehaviorMirror`(404 = `notOwner`) · `CoachReport` 두 분기에 `KrMirrorPanel`. 코인 미러 무변경
- **2026-10-26**: F011 슬라이스 7d 후속 — `MirrorLines` 의 계획 지킴 · 태그 손익 줄을 `adherenceMirrorItem` · `tagCostsMirrorItem` 로 빼고 연승 · 시간대 · 손실 비대칭 함수도 내보냈다(코인 출력 그대로) · `useDecisionOutcomes(assetType)`
- **2026-10-26**: F011 슬라이스 7e — `RiskGaugeList` 다섯째 줄 "보유 전체 흔들림(연)"(`FE-REQ-041` FR-29) · `RISK_MESSAGES.gauge.portfolioVolatility*`
- **2026-10-26**: F011 7d 실데이터 수정 — `OutcomeList` 가 서버 이름이 있으면 `CaseIdentity`(국내 코드 "00" 이니셜 대신). 코인은 기존 `renderIdentity`
- **2026-10-26**: F011 7f — `MonthlyReviewPanel` · `MonthlyReviewCard` · `useMonthlyReview` 에 `assetType`(기본 코인 — 코인판 무변경). 국내판 문구 `KR_REVIEW_MESSAGES`
- **2026-10-26**: F011 7f 후속 — `MonthlyReviewCard` IPS 줄: 합산이면 `basisAllAssets` 문구 · 날 단위는 계산 범위를 따른다
- **2026-10-08**: F011 슬라이스 4 — `RecordTradeCard` 의 국내 주식 막음(계획 · 사이즈 계산 · 체크 숨김, 한 줄 안내)을 걷었다 — 코인과 같은 폼. 근거 `FE-REQ-041` FR-22
- **2026-10-08**: F011 슬라이스 3b — `RecordTradeCard` 에 `assetType` · `tickSize`(기본 코인 — 코인 화면 무변경). 국내 주식은 계획 · 사이즈 계산 없이 거래만(`FE-REQ-041` FR-16). 기록 뒤 홈 보유 요약 무효화를 코인에도 더함
- **2026-09-27**: 슬라이스 7 FR-25 · 26 — 미러 연승 · 연패 · 진입 시간대 · 요일 줄. 새 슬라이스 · 파일 없음(`MirrorLines` · `mirrorMessages` · `@repo/core/coach` `behaviorMirror.ts`). 근거 `reports/checklists/FE-REQ-039.md` §슬라이스 7
- **2026-09-27**: 슬라이스 6 FR-21~24 — 월간 복기 · IPS 3문항(원/% · 한 종목 상한) · 시나리오 · 진입 전 체크 · 미러 Brier 줄. 새 슬라이스 없음(`set-risk-budget` 에 `lib` 세그먼트). 근거 `reports/checklists/FE-REQ-039.md` §슬라이스 6
- **2026-09-27**: 슬라이스 5 FR-14~20 — 내 거래 미러 · 청산별 태그 확정 · 폼 한 줄(엣지 없음 · 매도 프레이밍) · 행동 알림 → 미러 줄. 새 feature `confirm-outcome-tags`(레지스트리 등록). 근거 `reports/checklists/FE-REQ-039.md` §슬라이스 5
- **2026-09-24**: 신설 · FR-1~12 구현, FR-13 보류. 근거 `reports/checklists/FE-REQ-039.md`
