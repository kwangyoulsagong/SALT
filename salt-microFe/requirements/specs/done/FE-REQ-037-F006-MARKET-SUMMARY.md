---
id: FE-REQ-037
feature: F006
area: fe
kind: UI
title: "투자 > 시장 요약 띠 UI 정의 — 서버가 정한 대표 1 + 항목"
priority: high
labels: [UI 정의, 투자, fe, market, realtime, sparkline, design]
created: 2026-09-22
revised: 2026-12-03
---

## Summary

`/investments`(자산 탭 `시장`) 제목과 탭 사이의 시장 요약 띠 UI를 정의한다. `FEATURE-006` FR-64~67 의 프론트 구현이다.

왼쪽은 대표 종목 하나(이름 · 가격 · 등락 금액 · 칸을 채우는 영역 차트), 오른쪽은 작은 항목들(작은 영역 차트 + 이름 · 태그 · 가격 · 등락)이 3줄씩 열을 이룬다. 무엇을 보여 줄지 · 태그 · 등락 금액은 서버가 정하고(`SRV-REQ-036` · `BFF-REQ-035`) 프론트는 받은 것을 그린다.

---

## Layout Explanation

### 띠 (FR-1 · FR-7)

#### Layout

| Property | Value |
|---|---|
| 위치 | `MarketBoard` 제목과 탭 사이 · 두 탭 모두 |
| 높이 | 176 |
| Direction | Horizontal — 대표 칸 → 항목 열 → 오른쪽 상자 |
| 대표 칸 | 240px |
| 항목 열 | 280px(3줄씩, 서버 기본 9개 = 3열) |
| 오른쪽 상자 | 남는 폭 · 최소 220 |
| 1379px 이하 | 항목 열이 띠 안에서 가로로 밀리고 상자는 남는다 |
| 767px 이하 | 대표 + 항목 가로 스크롤 한 줄 |
| 링크 | 항목 = 링크 → 상세 분석(`ROUTES.investmentDetail`) · 포커스 표시 유지 (FR-6) |

### 대표 칸 (FR-3 · FR-10)

#### Layout

| Property | Value |
|---|---|
| 구성 | 로고 → 이름 → 가격 + `±금액 (변동률%)` → 영역 차트 → 고가 · 저가 · 거래대금 줄 |
| 영역 차트 | 폭 칸 전체 × 77 |

#### 텍스트

| Property | Value |
|---|---|
| 로고 | 18 |
| 이름 | 13 |
| 가격 | 14 |
| 거래대금 표기 | `조 · 억 · 만` |

### 작은 항목 (FR-3 · FR-4)

#### Layout

| Property | Value |
|---|---|
| 높이 | 56 |
| 영역 차트 | 56×40 |
| 구성 | 로고 16 · 이름 12 · 태그 · 가격 14 + `±금액 (변동률%)` |
| 차트 선 | 1.6 · 회색 점선 기준선 |
| 차트 설명 | 이름 · 구간(서버 `sparklineWindowMinutes`) · 오름/내림 · `점선은 구간 시작 값` |

#### 태그

| Property | Value |
|---|---|
| 문구 | 서버 코드 → 문구(`wide_move` → `변동 큼`) |
| 모양 | 회색 알약 · 글자 11px |
| 태그 붙은 항목 | 변동률 방향 색으로 옅게 칠한다 |

### 오른쪽 상자 `오늘의 시장` (FR-10)

#### Layout

| Property | Value |
|---|---|
| 수 | 상승 · 보합 · 하락 종목 수(서버가 센다) |
| 막대 | 얇은 막대(`flex-grow` = 수) |
| 뉴스 | 대표 종목 최근 뉴스 3줄(서버가 중복 제목을 합쳤다) |
| 해석 문구 | 0 |

### 상태 (FR-8)

| 상태 | 표시 |
|---|---|
| 로딩 | 실제 칸과 같은 배치 · 폭의 스켈레톤(대표 · 항목 · 상자, CLS 0) |
| 조회 실패 | 띠를 그리지 않는다 |
| 스파크라인만 없음 | 그 자리 비움 |

### 동작 (FR-2 · FR-5 · FR-9)

| 항목 | 동작 |
|---|---|
| 조회 | `GET /api/app/market/summary` 한 번. 종목 · 순서는 응답 그대로(대표 `featured` + `items`). 프론트에 종목 목록 · 임계 상수 0 (FR-2) |
| 실시간 | 가격 · 변동률 · 등락 금액이 WS 로 갱신된다 — 관심 종목 탭에서도. 응답은 1분마다 다시 받는다(스파크라인) (FR-5) |
| 번들 | `/investments` First Load 가 늘지 않는다 — 띠는 `ssr:false` 잎 (FR-9) |

### 설계 원칙

- 서버가 정한다 — 종목 · 순서 · 태그 · 등락 금액 · 스파크라인이 응답 하나로 온다.
- 금액을 계산하지 않는다 — 등락 금액은 서버 값, 실시간 갱신은 거래소 값(BFF 가 WS 에 싣는다). 옛 BFF 라 없으면 이전 값을 둔다.
- 태그는 방향을 말하지 않는다 — "급등 · 급락" 0건(`FEATURE-006` FR-66).
- 치수는 참고 화면 실측(2026-09-22) — 띠 176 · 작은 항목 56 · 작은 차트 56×40 · 글자 11~14px · 선 1.6 · 회색 점선 기준선.
- 변경 금지 목록(`FEATURE-000` E절)을 건드리지 않는다 — 표 · 필터 · 2컬럼은 그대로, 띠는 그 위다.

### 하지 않는 것

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 한 줄 사유 태그(`ETF 순유입` 등) | 서버 생성 · 문구 검수 대상(공통 수용 기준 4) | F004 서버 후속 |
| 지수 · 환율 항목 | 데이터 소스 없음 · 자산군 결정 대기(`FEATURE-006` Q2 · Q7) | Q2 · Q7 결정 후 |
| 주요 일정 · 김치 프리미엄 · 시장 공포 · 탐욕 | 서버 소스 없음 / F003 소관 / 지금 값은 종목별이다 | 서버 명시 · F003 |
| 스파크라인 실시간 봉 병합 | 1분 재조회로 대신한다 | 필요 시 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경(관찰된 문제): ① 화면에 들어와 시장 전체가 어떤지 한눈에 볼 자리가 없다 — 표 100행을 훑어야 BTC · ETH 방향을 안다(2026-09-22 사용자 요청 — 참고 화면의 상단 띠를 코인 버전으로) ② 표는 거래대금 순이라 대표 종목의 행 위치가 계속 바뀐다(기본 목록 실측: XRP · BTC · ETH · USDT · ZETA …) ③ `@repo/ui/sparkline` 사용처 0, 선만 그린다 — 참고 화면은 영역 채움 + 점선 기준선
  - 배경: 처음 구현은 프론트에 종목 목록(BTC · ETH · XRP · SOL)과 5% 임계를 박았다 — 사용자 지적("summary 는 서버에서 줘야지, 그냥 정해버리면 안 돼")으로 걷었다. 첫 구현(카드 테두리 · 큰 글자 · 성긴 칸)은 사용자 판정 "디자인 별로"로 버렸다
  - 구현(FR-3): 스파크라인 `aria-label` 에 이름 · 구간 · 오름/내림 · 점선 설명
  - 정정: FR-7 의 "1379px 이하는 상자를 숨긴다"는 2026-11-02 정정으로 대체 — 항목 열 280 × 3 이 페이지 밖으로 145px 넘쳤다 · 국내 탭은 일정이 상자에만 있다
- **2026-11-20**: 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0
- **2026-11-17**: **F017 v4 순서 6 — 화면 정리**(`feat/f017-v4-s6-screen-cleanup`, 파일만 걸침) — 심리 · 스마트 머니 조회 훅(`useMarketIntelligencePreview`) 지움(F017 v4 순서 6 · `FE-REQ-064` FR-12)
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-microFe/packages/domain-invest/src/entities/market/api/useMarketQueries.ts` — 시장 조회의 로그인 조건 제거(게스트 토큰으로 이어 봄)
- **2026-11-06**: F016 단계 A — 요약 띠 위에 시장 조치 띠(`KrMarketActionBanner`, 국내만 — 코인은 빈 배열). 띠가 없으면 아무것도 그리지 않는다. 주인 `FE-REQ-063` FR-2 · 루트 `requirements/specs/done/F016-A-market-status-tags-slice.md`
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): 파일만 걸침 — `packages/domain-invest/src/entities/market/api/useMarketQueries.ts`(이 REQ 가 머리 주석 주인)에서 토큰 헤더(`authHeader()`)를 뺐다 · 로그인 여부 `useHasSession`. 토큰은 httpOnly 쿠키 · 같은 origin 이라 브라우저가 싣는다(`721063fc`). 화면 · 동작 무변경
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`) · 조회 훅 렌더 중 `localStorage` 토큰 읽기 → `useHasAccessToken`(`/search` 수화 불일치 수정)(`b4a59677`). 파일 3개(경로 이동 내용 무변경 0 · 수정 3 · 추가 0 · 삭제 0). 화면 · 동작이 바뀐 몫은 위 커밋 설명대로
- **2026-11-02**: `d57f10fb` fix(fe): FR-7 정정 — 1379px 이하 항목 열 가로 밀기 · 상자 유지(1024 폭 페이지 가로 넘침 145px 기존 결함, 코인 탭도 같았다)
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`, 루트 `F011-kr-market-summary-slice.md`): 칸 컴포넌트(`MarketSummaryFeatured` · `MarketSummaryItemLink`) · 오늘의 시장 상자가 국내 칸도 받는다 — `href?`(없으면 링크 아닌 `span`, 호버 면 없음) · `changeBasis` · `windowLabel` prop, `logoUrl` · 고가 · 저가 · 거래대금 null 허용, 상자에 `schedule` 행. `MarketSummaryStrip` 이 `assetClass` 로 조회를 고른다 · `useMarketSummary(enabled)`. 코인 화면 무변경(실화면 대조)
- **2026-10-30**: 파일만 걸침 — 웹 `entities/market/model/messages.ts` 에 차트 기간 이름 `1w`. 시장 요약 문구 무변경. 이 REQ 내용 무변경 — F004 슬라이스 19 차트 1주 탭. 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-10-30**: 파일만 걸침 — `useMarketQueries.ts` 에 `useAssetSearch` 추가. 시장 요약 훅 무변경 — F000 종목 검색 슬라이스. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-26**: F011 슬라이스 6(국내 지수 · 투자자 순매수) — 국내 주식 탭은 이 띠 자리에 `KrIndexStrip`(`FE-REQ-041` FR-31) — 같은 규칙(서버가 정함 · 실패면 안 그림 · 자리 고정). 코인 띠 무변경
- **2026-09-22**: 개정 — 사용자 피드백 "너무 텅 비었다 · 우측에 설명 같은 걸": 항목 3열(서버 기본 9개), 대표 칸 아래 고가 · 저가 · 거래대금, 오른쪽 "오늘의 시장" 상자(FR-10). 상자 첫 안(두 줄 문장 + 굵은 막대)은 "구리다"로 수 세 칸 + 얇은 막대로. 스켈레톤을 실제 배치 · 폭과 같게. 항목 열 260 → 280(ETH 변동률 잘림)
- **2026-09-22**: 개정 — 사용자 피드백 "상단 좌측이 여전히 크다 · 아이콘도": 대표 칸 240 · 차트 77 고정, 항목 열 260 고정, 코인 로고 추가
- **2026-09-22**: 개정 — **서버 소유로 전환**(사용자 지적). 종목 · 태그 · 등락 금액을 서버 응답으로, 프론트 상수 제거.
  디자인을 참고 화면 실측 치수로 다시(대표 1 + 작은 항목 3줄 열). 등락 금액이 범위 밖에서 범위 안으로
- **2026-09-22**: 신설 (사용자 요청 — 참고 화면 상단 띠의 코인 버전)
