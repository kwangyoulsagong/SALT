---
id: FE-REQ-010
feature: F000
area: fe
kind: UI
title: "투자 > F000 정리 · 편집 UI 정의 — 수리 9건 · 변경 금지 목록 · 초대 코드 화면"
priority: high
labels: [UI 정의, 투자, fe, ui, fsd, repair, no-change-list, a11y, responsive]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-scope-reset.md (C절 FR-20~29, D-2절 FR-40~46), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

F000 정리 · 편집의 웹 UI를 정의한다. 시세 화면의 수리 9건, 관심 종목 탭 · 뉴스 프리뷰 · 종목 검색 · 뉴스 감정 배지 · 북마크 · 목표 수량 입력, 그리고 초대 코드 화면의 배치와 문구를 다룬다.

F000의 UI 작업은 깨진 것을 고치는 것이다. 새 화면은 초대 코드 하나뿐이고 나머지는 수리이므로, 변경 금지 목록을 침범하지 않는 것이 가장 중요하다. 이관 · 수리 과정에서 파일이 옮겨질 뿐 렌더 결과가 같아야 하고 작업 전 / 후 스크린샷 비교로 닫는다.

---

## Layout Explanation

### 바꾸지 않는 것 (변경 금지 목록)

| 대상 | 근거 |
|---|---|
| 홈 목표 진행 카드 · `AnalysisGraph` 카테고리 막대(진입 애니메이션 포함) · `TipsApp` 금융 팁 · 프로필 헤더 | 사용자 명시: *"이뻐서 냅두고 싶어, 의미도 있고"* |
| 실시간 테이블 **5컬럼**(현재가·변동률·최고가·최저가·거래대금) · 정렬 5 / 순서 2 / 기간 7 필터 · 별 아이콘 · 로고 · **변동률 blink 2초** · `limit=100` | 완성도가 가장 높은 화면 |
| `PreviewChart` 5분봉 + 실시간 캔들 수신 | 동작 확인됨 |
| 심리 온도계 · 스마트 머니 원형 게이지 | 시각 · 정보 모두 유효 |
| 2컬럼 레이아웃 (좌측 테이블 + 우측 392px 프리뷰) | PC 그대로 |
| 색 토큰 — 상승 `#FF2E55` / 하락 `#1677EE` / 브랜드 `#007AFF` / 배경 `#F2F4F6` | 신규 화면도 이 규칙을 따른다. 브랜드 `#007AFF` 확정(기본안 — 감사 문서 B8) |
| 목표 카드(아이콘 · 이름 · 카테고리 · 목표일 · 진행률 % · 진행 바 · 현재/목표 값) | 수량 목표(FR-90~93)가 와도 모양은 그대로, 값 자리의 단위만 바뀐다 (2026-09-21, 기본안 — 감사 문서 B5) |
| 표 선택 행에 색을 칠하지 않는다 | 05b0427 사용자 결정. 검색 · 관심 종목 · 북마크 목록도 같다 |

- `TipsApp` · `Goals` · `MarketIntelligencePreview` · `InvestmentFilterTabs` 는 삭제하지 않고 3탭 IA 안에 배치한다(`FEATURE-005` 의 삭제 요구는 철회, `FEATURE-000` 개정이 이긴다).

### 수리 목록

| ID | 대상 | 표시 |
|---|---|---|
| FR-1 | 관심 종목 탭 | 탭을 누르면 관심 종목 목록이 나온다. 탭은 없애지 않는다 |
| FR-2 | 표 머리 시각 | 하드코딩 `"실시간 오늘 19:30 기준"` 대신 WebSocket 마지막 수신 시각 |
| FR-3 | 뉴스 프리뷰 | 테스트 문자열 `faskdljfaksjf…` 대신 `/api/app/news` 실데이터. 블록은 없애지 않는다 |
| FR-4 | 문구 오타 | `덜 썼어요` (`{difference}% 덜 썼어요`) |
| FR-5 | 홈 "주식" 섹션 | 도메인 요약 카드만 그린다(`ADR-005` §2). 투자 카드 = 보유 평가 + 손익률(매입가 숨김이면 종목 수 + "오늘 처음 본다면")(`FE-REQ-055` · `BFF-REQ-046`). 종목별 목록(평가금액 · 손익률 · 합계 · 매입가 숨김)은 코치 리포트 맨 위 "내 보유"(`coach-console` `HoldingsPanel`, 사용자 결정 2026-11-02 `c5ec66ed`) |
| FR-6 | 행 선택 | 터치(클릭)로도 우측 상세가 바뀐다. hover 는 유지 |
| FR-7 | 반응형 | 표 자체 가로 스크롤 · 모바일에서 `MarketPreview` 를 아래로 접기 · 높이는 뷰포트 기준. 레이아웃은 바꾸지 않는다 |
| FR-8 | 차트 기간 | `period=minute` |
| FR-9 | 목표 저축 저장 | `POST /api/goals` 까지 연결. UI 는 유지 (Should) |

### 시세 화면 — 반응형 (FR-7 · FR-50~55)

#### Layout

| Property | Value |
|---|---|
| PC | 2컬럼 유지 — 좌측 표 + 우측 프리뷰(FR-50) |
| 표 | 자체 가로 스크롤 컨테이너, 페이지 본문은 가로로 스크롤되지 않는다(FR-51) |
| 표 컬럼 | 5개를 줄이지 않는다. 좁으면 스크롤한다(FR-55) |
| 모바일(< 768px) | `MarketPreview` 를 아래로 접는다. 숨기지 않는다(FR-52) |
| 높이 | `maxHeight="800px"` 고정 대신 뷰포트 기준(`calc(100vh - N)`). PC 에서는 표와 프리뷰가 한 높이를 나눠 쓴다(FR-53, 2026-09-21 D14) |
| 페이지 스크롤 | 헤더 높이만큼 허용 — 끝까지 내리면 필터 줄 ~ 아래 여백이 한 화면(FR-53, 2026-09-22) |
| 검수 뷰포트 | 375 / 390 / 1440 (FR-54) |

#### 선택 상태

| 대상 | 표시 |
|---|---|
| 선택된 행 | 색을 칠하지 않는다. 우측 프리뷰가 말한다 |
| 손익 부호 | 색 + `+` / `−` 문자(FR-62) |

### 관심 종목 탭 (FR-1 · FR-30~38)

#### 목록 행

| Property | Value |
|---|---|
| 구성 | 종목명 · 심볼 · 현재가 · 변동률 · 자산군 배지 · 별 아이콘(제거 액션)(FR-30) |
| 색 | 실시간 테이블과 같은 규칙 — 상승 `#FF2E55` / 하락 `#1677EE`(FR-35) |
| 지연 | `priceStale: true`(국내 · 미국 주식)면 `지연` 배지(FR-31) |
| 행 선택 | 우측 프리뷰가 그 종목으로 바뀐다. 실시간 탭과 같은 동작(FR-32) |
| 별 아이콘 | 실시간 탭 별과 상태가 같다(FR-34) |
| 신호 컬럼 | 두지 않는다 — action · 점수 없음. 판단은 우측 패널 · 상세에서만(FR-36, F004, 스토리보드 `watchlist` n2 폐기 D4 2026-09-21) |

#### 추적 카운터

| Property | Value |
|---|---|
| 위치 | 표 위 |
| Text | `추적 n / 10` — `n` 은 BFF `tracked.count`(보유 제외 관심 수) 그대로(FR-37, D8 2026-09-21) |

#### 비어 있음

| 대상 | 표시 |
|---|---|
| 관심 종목 0건 | `실시간 차트에서 별을 눌러 추가하세요` + `🔍 종목 검색` 버튼(FR-33 · FR-70). 보유 종목이 있으면 0건이 아니다(추적 = 관심 ∪ 보유, D8) |

#### 북마크한 뉴스 블록 (FR-38 · FR-86)

| Property | Value |
|---|---|
| 위치 | 표 아래, 관심 종목 탭의 좌측 컬럼 안. 우측 프리뷰는 건드리지 않는다(기본안 — `FEATURE-000` FR-43, 2026-09-21) |
| 행 | 제목 · 출처 · 발행시각 · 감정 배지 · 종목 칩 · ☆(해제). 제목 → 원문(FR-44) |
| 목록 | 최신 북마크순 10건 + `더 보기`(페이지) |
| 비어 있음 | `북마크한 뉴스가 없어요 · 기사의 ☆ 를 눌러 모으세요`. 알림 화면 · 알림 배지에 북마크가 나타나지 않는다(FR-87, D5) |

### 뉴스 프리뷰 (FR-3 · FR-40~45)

| 대상 | 표시 |
|---|---|
| 내용 | 실데이터: 제목 · 요약 · 이미지 · 출처 · 발행시각(FR-40) |
| `imageUrl` 이 `null` | 이미지 영역을 그리지 않는다. 플레이스홀더를 만들지 않는다(FR-41) |
| 뉴스 0건 | `관련 뉴스가 없습니다`. 더미를 만들지 않는다(FR-42) |
| 발행시각 | 상대 시간(`3시간 전`). 서버가 준 ISO 를 클라이언트가 포맷(FR-43) |
| 제목 | 누르면 원문이 새 탭으로 열린다(`target="_blank"` + `rel="noopener"`)(FR-44) |
| 블록 | 구조 · 크기를 바꾸지 않는다. 데이터만 실제로 바꾼다(FR-45) |

### 뉴스 — 감정 · 종목 · 북마크 (FR-80~87, 2026-09-21)

FR-40~45(프리뷰 블록 구조 · 크기 유지)가 그대로 걸린다. 근거 `FEATURE-000` FR-42 · 43 · 스토리보드 `news` n1.

| 대상 | 표시 |
|---|---|
| 감정 배지(FR-80) | 기사마다 `긍정` · `중립` · `부정`. `sentiment` 가 `null` 이면 그리지 않는다. 글자가 있어 색만으로 구분하지 않는다. 상승 / 하락 색(`#FF2E55` / `#1677EE`)을 쓰지 않는다(가격 방향과 혼동) (기본안 — 감사 문서 B11) |
| 종목 칩(FR-81) | `symbols` 최대 3 + `+n`. 칩 → 그 종목 상세(FR-73 과 같은 목적지). 시세 목록에 없는 심볼은 칩을 그리되 링크를 걸지 않는다 (기본안 — 감사 문서 B11) |
| 블록 크기(FR-82) | 칩 · 배지를 넣어도 블록 높이 · 카드 크기를 바꾸지 않는다(FR-45). 넘치면 한 줄 말줄임 (기본안 — 감사 문서 B11) |
| ☆ 북마크(FR-83) | 기사마다 토글(`features/toggle-news-bookmark`). 로그인 전이면 ☆ 를 그리지 않는다(`isBookmarked` 없음 = 모름) (D5) |
| 해석 문구(FR-85) | "매수 신호" · "호재" 같은 해석 0건 — 배지는 서버 값의 번역뿐이다(공통 기준 ④) |

### 종목 검색 (FR-70~78, 2026-09-21 D8)

근거: `FEATURE-000` FR-40 · 41 · 스토리보드 `search`. 전체 시장 목록이 아니라 추적 자산을 고르는 화면이다.

#### 진입 · 배치

| Property | Value |
|---|---|
| 진입(FR-70) | 머리 검색칸 · `/` 단축키 · 관심 종목 빈 상태 버튼(FR-33). 화면은 페이지가 아니라 모달(`FE-REQ-066`). `/search` 는 모달을 연 채 그리는 주소로 남는다(D5). 투자 화면 머리 "종목 검색 ›" 링크는 없다 |
| 검색바(FR-71) | 상단 고정 · 자동 포커스. 입력 디바운스 300ms 후 BFF `GET /api/app/search` |
| 결과 줄(FR-72) | 모달 결과 줄(54 · 격자 — 줄마다 고르는 칸 + ★ 칸, `FE-REQ-066` FR-4): 로고 · 종목명 · 심볼 · 현재가 · 변동률 · `보유` 배지(`isHeld`) · ★(`isTracked`). 자산군 배지 칸은 자산군 칩이 대신한다. 768 미만은 안내 화면(`FE-REQ-043`)이 덮는다 |
| 행 클릭(FR-73) | 종목 상세 분석 페이지(F004 소유). 그 페이지가 생기기 전에는 `/investments?symbol=` 로 가서 그 종목을 선택 상태로 연다 |
| 자산군 칩(FR-77) | 검색어가 있고 결과에 자산군이 둘 이상일 때만 `전체 · 크립토 · 국내주식` 칩 — 결과에 실제 있는 자산군만. 고르면 서버가 거른다(`assetType`). 모달에서는 전체 · 종목 탭에서만(`FE-REQ-066` FR-8) |

#### ★ · 상한 (FR-74 · FR-75)

| 상황 | 표시 |
|---|---|
| ★ | `features/toggle-watchlist` 를 재사용. 상단 카운터 `추적 n / 10` 이 즉시 반영 |
| 보유 종목 | ★ 를 해제할 수 없다 — 비활성 + 툴팁 `보유 중인 종목은 늘 추적돼요` |
| 상한 `409 TRACKED_ASSET_LIMIT` | ★ 를 되돌리고 `하나를 빼야 추가할 수 있어요` 인라인 안내 + 카운터 `10 / 10` 강조 |

#### 빈 검색어 (FR-76)

| 대상 | 표시 |
|---|---|
| 최근 검색 | 칩 — 기기 `localStorage`, 최대 10, 서버 전송 없음 |
| 거래대금 상위 | 코인 · 국내(`FE-REQ-066` FR-3 · D3). 추적 수는 카운터, 목록은 관심 종목 탭 |

### 목표 수량 입력 (FR-90~93, 2026-09-21)

근거: `FEATURE-000` FR-44. 카드는 변경 금지 목록이다 — 입력만 늘린다. 모두 기본안(감사 문서 B5), Should.

| 대상 | 표시 |
|---|---|
| 목표 추가 폼 첫 줄(FR-90) | `금액` / `수량` 선택. 기본 `금액` — 지금 폼과 같다 |
| `수량` 선택(FR-91) | 금액 입력 대신 종목 선택(검색 FR-71 재사용, 모달) + 목표 수량(소수 허용, 크립토 8자리). 카테고리 · 목표일은 그대로 |
| 목표 카드(FR-92) | 그대로 두고 값 자리만 `0.42 / 1 BTC`. 진행률 % 는 서버 `progressRate` 를 표시만 한다. 프론트가 나누지 않는다(공통 기준 ③) |
| 수량 목표 카드(FR-93) | `금액 적립` 동작을 숨긴다(서버 422). 수량은 보유 기록이 말한다 |

### 초대 코드 화면 (FR-20 · 23 · 24 · 26)

| 대상 | 표시 |
|---|---|
| 회원가입 · 비밀번호 변경 · 계정 삭제 | 화면이 없다. 회원가입 화면은 초대 코드 화면으로 대체(FR-20) |
| 코드 입력 중 | `invite/check` 로 유효성을 보여준다. 상한 초과는 노출하지 않는다(FR-23) |
| 실패 `reasonCode` 3종 | 없는 코드 / 이미 사용됨 / 만료됨 — 각각 다른 문구(FR-24) |
| 코드 입력 필드 | 붙여넣기를 허용한다. 자동 대문자화 · 공백 제거(FR-26, Should) |

온보딩은 도메인 선택(모으기 · 쓰는 돈 · 투자) → 고른 도메인 첫 기록 하나 → 끝이다(`FEATURE-015` FR-1 · `SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4). 그 외 질문은 없다.

### 투자 화면 상태 표시 (FR-100~107, 2026-09-21)

근거: `FEATURE-000` FR-45 · 스토리보드 `states` (기본안 — 감사 문서 B22). 화면이 비는 순간을 만들지 않는다 · 부분 실패는 블록 단위로 격리 · 실패를 빈 목록으로 위장하지 않는다.

| ID | 블록 | 로딩 | 오류 | 부분 / 지연 | 비어 있음 |
|---|---|---|---|---|---|
| FR-100 | 시세 표 | 헤더 + 행 스켈레톤(필터 · 컬럼 자리 유지, 레이아웃 이동 0) | 빈 표 금지. 표 자리에 `시세를 불러오지 못했어요` + 다시 시도. 서버 422(모르는 기간)는 `이 기간은 아직 볼 수 없어요` | `periodChange` 가 `null` 인 행은 `—` | 필터 결과 0건: `조건에 맞는 종목이 없어요` |
| FR-101 | 우측 프리뷰 | 차트 · 게이지 · 뉴스 각각 스켈레톤 | 실패한 블록만 오류 + 다시 시도. 나머지는 렌더 | 3블록 중 일부만 성공 = 정상 화면. 전부 실패해도 프리뷰 틀은 유지 | 종목 미선택: 첫 행 자동 선택 |
| FR-102 | 관심 종목 탭 | 표 스켈레톤 | 표 자리 오류 + 다시 시도 | `priceStale` → `지연` 배지(FR-31) | FR-33 |
| FR-103 | 검색 | 결과 자리 스켈레톤 3행(첫 요청만). 이후 요청 중에는 이전 결과 유지 + 검색바 스피너 | `검색하지 못했어요` + 다시 시도. 최근 검색 · 추적 목록은 유지 | — | `'{q}' 와 맞는 종목이 없어요` |
| FR-104 | 북마크한 뉴스 | 3행 스켈레톤 | 블록만 오류. 관심 종목 표는 영향 없음 | — | FR-87 |
| FR-105 | 실시간 연결 | — | — | WS 끊김 → 헤더 `연결 끊김 · 재연결 중`, 마지막 값 유지(`FE-REQ-011` FR-12) | — |
| FR-106 | 웹 오프라인 | — | — | 별도 오프라인 화면 · 배너를 만들지 않는다. FR-105 의 `연결 끊김` 으로 갈음한다. REST 실패는 각 블록 오류로 드러난다 | — |
| FR-107 | 상태 문구 | 전부 `shared/i18n`. 서버 원문 노출 0건. 비난 · 확신 표현 0건 | | | |

### 접근 방식 (FR-60~65)

| ID | 표시 |
|---|---|
| FR-60 | 터치 선택(FR-6)이 키보드로도 동작한다(Enter / Space) |
| FR-61 | 표 행이 선택 가능함을 보조 기술에 알린다 |
| FR-62 | 손익 부호를 색 + `+` / `−` 문자로 |
| FR-63 | 필터 버튼은 탭이 아니라 켜고 끄는 버튼 묶음으로 읽힌다. `SegmentedControl` 도입은 `FE-REQ-005` 에서 결정 |
| FR-64 | 온보딩 단계 표시에 현재 위치를 알린다 |
| FR-65 | 별 아이콘 버튼 이름 `관심 종목 추가/제거` |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현: FR-61 `role` · `tabIndex`, FR-60 `onKeyDown` Enter/Space, FR-64 `ProgressStepper` `aria-current="step"`, FR-65 `aria-label`, FR-78 검색바 `role="searchbox"` + `aria-label` · 결과 수 `aria-live="polite"` 1회(타이핑마다 낭독하지 않는다) · ★ `aria-pressed`
  - 구현: FR-63 — `role="tablist"` · `aria-selected` 대신 `role="group"` + `aria-label` + `aria-pressed`. 이 필터 버튼들은 탭이 아니다(대응하는 `tabpanel` 이 없고 화면을 바꾸지 않는다) — `tablist` 로 선언하면 스크린리더가 "탭 1/5" 로 읽어 패널 전환을 기대하게 한다. `radiogroup` 이 의미상 더 가깝지만 roving tabindex 와 화살표 이동을 요구하고 시각 구성이 변경 금지 목록이라 상호작용까지 바꾸는 것은 범위를 넘는다. REQ 문구를 고칠지 `SegmentedControl` 로 갈지는 열린 판단이다. 스토리보드 `tokens` 의 `SegmentedControl` 이 `@repo/ui` 에 없던 갭은 이후 `3f67f12`(`FE-REQ-044` B)로 생겼고 쟁점은 `MarketFilterTabs` 를 교체할지만 남았다
  - 구현: FR-71 모달 자동 포커스 `Modal` `initialFocusRef`
  - 구현: 변경 금지 목록의 `AnalysisGraph` · `TipsApp` 은 코드에 없다 — 지출 그래프는 `7b2663a`(MSW 제거)로 삭제, 팁은 `widgets/home-briefing/ui/SavingTipBlock.tsx`. 홈은 Goals · Investments · SavingTip
  - 구현: 문구는 `@repo/core/http`(웹 `shared/i18n` 재수출), period 는 `ChartPeriod` enum. 768px 미만은 `NarrowScreenNotice`(`FE-REQ-043`)가 대신 — FR-52 · 54 의 모바일 접기는 앱 웹뷰에만 해당. FR-73 · 81 목적지는 `/investments/[symbol]`(상세 라우트 있음) — Open Q 닫힘
  - 확인(수용 기준): 변경 금지 목록 항목이 3뷰포트에서 시각적으로 동일(작업 전/후 스크린샷) · 변동률 blink 2초 · 실시간 테이블 컬럼 5개 / 필터 정렬 5 · 순서 2 · 기간 7 · `limit=100` 유지 · 관심 종목 탭이 빈 화면이 아님 · 현재가 · 변동률 · `priceStale` "지연" 배지 · 행 선택이 프리뷰를 바꿈 · 별 동기화 · 시각이 WS 마지막 수신 시각
  - 확인(수용 기준): `grep -rn "faskdljf" apps/` = 0 · `grep -rn "덜 썻어요" apps/` = 0 · `grep -rn "miniute" apps/` = 0 · 375px 에서 `body` 가로 스크롤 없이 표만 자체 스크롤 · 모바일 `MarketPreview` 접힘(숨김 0) · `maxHeight` 뷰포트 기준 · PC 2컬럼 유지 · 목표 submit `POST /api/goals` 까지(E2E 1건) · 회원가입 · 비밀번호 변경 · 계정 삭제 화면 0건 · 코드 입력 유효성 · 상한 초과 비노출 · reasonCode 3종 문구 · 온보딩 미완료 시 홈 카드 1개
  - 확인(수용 기준 2026-09-21): 헤더 🔍 → `/search` → 300ms 디바운스 → 결과 `보유` 배지 · ★ · 행 클릭 → 상세(또는 `/investments?symbol=`) · 관심 10개에서 11번째 ★ 되돌림 + 안내, 보유 ★ 해제 불가 · `추적 n / 10` 카운터 + 신호 컬럼 0 · 뉴스 감정 배지 · 종목 칩 · 프리뷰 블록 크기 before/after 동일 · 감정 배지가 상승/하락 색을 쓰지 않음 · ☆ → `북마크한 뉴스` → 해제 · 알림 화면 0건 · 로그인 전 ☆ 없음 · 수량 목표 생성 + 목표 카드 before/after 같음 · 서버를 끄면 시세 표가 오류 + 다시 시도 · 뉴스 API 만 막으면 뉴스 칸만 오류 · WS 를 끊으면 `연결 끊김 · 재연결 중` · 확신 표현 · 수익률 예측 0건
  - 배경: 선행 `FE-REQ-009`(FSD) · `BFF-REQ-008`(F000 계약 — 2026-09-21 검색 · 북마크 · 뉴스 필드). 연동: 상세 분석 페이지는 F004 FE REQ, 자산 탭 세그먼트 재배치는 F006 FE REQ — 이 REQ 는 목적지를 가리키기만 한다. 짝 `FE-REQ-011`(FUNC) · `012`(API) · `013`(PERF). 순서: FR-8(`period`)은 프론트가 먼저 배포된 뒤 서버가 오타를 거부한다. 규칙 `a11y-policy.md` · `i18n-policy.md` · `component-convention.md`
  - 결정 대기: 홈 "주식" 섹션이 크립토를 포함할지(`SRV-REQ-008` Open Question) · 관심 종목 탭이 3탭 IA 에서 어디에 있을지(F000 은 현재 자리에 고치고 F006 에서 재배치) · 북마크 목록 위치(FR-38 · 86)가 관심 종목 탭 아래로 맞는지(`FEATURE-000` OQ-1 — F006 이 자산 탭을 재배치할 때 `관심 종목` 세그먼트로 같이 옮김) · Q2 검색 자산군 필터 칩(FR-77)과 `assetType` 배지(구현 2026-10-30 닫힘) · FR-73 · 81 목적지 `/investments?symbol=` 를 읽는 코드가 없던 문제(선택 상태를 URL 로 받는 작은 수리)
  - 정정(2026-11-06 서버 S3a, 루트 `requirements/specs/done/MONEY-S3a-identity-shell-slice.md`): 온보딩 3스텝(초대 → 첫 보유 기록/계좌 → 적립 · 목표)과 그 계약(`/api/onboarding/status` · `/api/app/onboarding/status` · 단계 키 `link_account` · `first_holding` · `set_plan` · 건너뛰기)은 은퇴. 은퇴한 FR: FR-21(온보딩 3스텝: ① 초대 코드 ② 첫 보유 기록(건너뛰기 가능, 계좌 연동은 영구 Non-Goal — ADR-002 · 기본안 감사 문서 B12) ③ 월 적립액 — 그 외 질문 없음) · FR-22(`ProgressStepper`) · FR-25(미완료면 홈에 온보딩 카드 1개) · FR-64
  - 이전 값(수리 전 상태): FR-1 `{activeTab === "realtime" && <RealtimeInvestment/>}` 뿐이라 탭이 빈 화면 · FR-2 `RealtimeInvestment.tsx:103` · FR-3 `MarketIntelligenceNewsPreview.tsx:27` · FR-4 `MyInvestments.tsx:36` `{difference}% 덜 썻어요` · FR-5 `<Heading>주식</Heading>` 만 있고 자식 없음 · FR-6 `onMouseEnter` 만 → `onClick` 을 추가(hover 유지) · FR-7 `overflow-x` 컨테이너 · FR-8 `constants/api.ts:28` `period=miniute` · 이후 `constants/api.ts` 는 없다
  - 구현: 온보딩 ③ 은 월 적립액이 아니라 첫 목표(`widgets/onboarding-flow/model/messages.ts`, `d6342a1`). 관심 종목 탭은 현재 `/investments` 탭이고 F006 에서 `자산` 탭 또는 PC 격자 패널로 옮겨진다. FR-84 는 FUNC(`FE-REQ-011`)의 번호다. 투자 `/investments` 경로
  - 구현: `FE-REQ-006` 회고의 `@repo/ui` 제약 — `FilterTabs` `role="tablist"` 판단 근거. 휴대폰 안내: 768 미만 모바일 리스트는 RN(`RN-REQ-004` → F019 `/m` · `ADR-012`)의 일이었다. 019 = F019
  - 이전 값: FR-5 는 `portfolio/summary` 로 보유 요약(종목 · 평가금액 · 손익률 · 자산군 배지)을 홈에 그리는 것이었다(2026-11-02 정정). FR-72 는 PC 표 + 자산군 배지 칸이었다(2026-11-09 모달로). FR-76 은 거래대금 상위 대신 추적 자산 목록(관심 ∪ 보유)이었다(2026-11-09). FR-70 은 헤더 🔍 종목 검색 · `apps/web` `pages/search`(`/search`)였다(2026-10-30 투자 화면 머리 "종목 검색 ›" → 2026-11-09 머리 검색칸 · `/` 단축키 · 모달). FR-53 은 "페이지는 세로로 스크롤되지 않는다"였다(2026-09-22 개정)
- **2026-11-26**: 걸침 — `FE-REQ-062`(`feat/fe-req-062-interaction-motion`): `FilterTabs` 고른 면이 새 칸으로 미끄러진다(세 변형 — `useSlidingIndicator`). 투자 표 필터 `segmented` 끝 모양 · 크기 그대로(변경 금지 목록)
- **2026-11-20**: 시세 등락 기준 바로잡기(`fix/crypto-change-basis`, `SRV-REQ-061` · `FE-REQ-075`)가 걸침 — 업비트 등락 · 고저는 당일(오전 9시) 전일 종가 대비라 "24시간" 이름표 · 프롬프트 줄 · 주석을 "전일 대비 · 당일"로. 값 · 계약 필드 이름 변화 0
- **2026-11-20**: `FE-REQ-060` 4단계 앱 웹뷰(`feat/fe-req-060-s4-webview-mobile`, 루트 `requirements/specs/done/MONEY-webview-mobile-slice.md`) — 홈 온보딩 카드(`OnboardingCard`, 앱 웹뷰에서만 보임)를 맨 위 한 줄 배너 + 닫기로(`FE-REQ-048` FR-9 · `FE-REQ-060` FR-M3). 다음 단계 문구는 서버 값 그대로
- **2026-11-19**: `FE-REQ-047` 데스크톱 틀(`feat/fe-req-047-desktop-shell`)이 이 REQ 파일을 걸침 — 시세 화면 머리 · 표 탭 — 제목 18/700 h1 · 위 빈칸 제거 · 표 탭 `?tab=` 주소 · 뒤로 스크롤 복원. 표 · 세그먼트 필터(변경 금지)는 그대로
- **2026-11-19**: 파일만 걸침 — 뉴스 창 · 거래 시트를 나중에 받는 공용 훅 `useLazyComponent`(청크 실패면 화면 그대로 · 한 줄 `BOUNDARY_MESSAGES.lazyFailed`). 루트 `WEB-perf-req-close-slice.md` 판단 12
- **2026-11-18**: 파일만 걸침(`feat/f006-alerts-screen`) — `@repo/ui` 필터 탭 미선택 글자색 `neutral.500` → `text.tertiary`(대비, `FE-REQ-047` FR-13). 탭 동작 무변경
- **2026-11-18**: F006 포지션 1단계 짝(`feat/f006-position-overview`) — 보유 목록(`HoldingSummaryList`) 행을 `wrap` 으로: 390 앱 웹뷰에서 이름이 한 글자씩 꺾이던 결함(금액 묶음이 아랫줄로). 루트 `requirements/specs/in-progress/F006-position-overview-slice.md`
- **2026-11-17**: **F017 v4 순서 6 — 화면 정리**(`feat/f017-v4-s6-screen-cleanup`, 파일만 걸침) — 시장 미리보기의 심리 · 스마트 머니 조회 경로(`intelligencePreview`)를 지움 — 온도계 · 스마트 머니 화면 삭제(F017 v4 순서 6 · `FE-REQ-064` FR-12)
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-microFe/packages/domain-invest/src/entities/market/model/messages.ts` — 유리막 칸 이름 · 안 쓰게 된 "로그인하면 …" 문구 정리
  - `salt-microFe/packages/domain-invest/src/widgets/asset-search/ui/AssetSearchDialog.tsx` — 게스트 검색 결과 대기 결함(꺼진 관심 조회 `isPending`) 고침 · 주석 정정
  - `salt-microFe/packages/domain-invest/src/widgets/market-board/ui/WatchlistTab.tsx` — 사람 · AI 칸 유리막(`SignInRequired`)
- **2026-11-10**: 투자 화면 본문 자산군 탭 · 리포트 링크 삭제 · `market-board` 문구(`coachReportLink`) 정리 — 머리 메뉴로(`FE-REQ-069`) `29b9a212`
- **2026-11-10**: `MarketNewsPreview` — 모달을 그리지 않고 열기만(`?newsOf=` 같이) · 받는 건수 `NEWS_PREVIEW_FETCH_LIMIT`(호스트와 같은 쿼리 키) — `FE-REQ-065` 새로고침 결함 `87eb8083`
- **2026-11-10**: 검색 모달 2단계 — 경로 셋(`endpoints.ts` `searchGroups` · `risingSectors` · `searchRelated`) · 자산군 칩은 전체 · 종목 탭에서만(`FE-REQ-066` FR-8 `19539c95`)
- **2026-11-09**: 확인 2회차 `6a062b24` — **퇴행 고침**: 모달 결과 줄에서 FR-72 `보유` 배지가 빠졌다 → 다시 붙임. 쓰이지 않게 된 문구 셋(추적 목록 머리 · 빈 문구 · 표 열 이름) 삭제
- **2026-11-09**: FE-066 · 067(검색 모달 · 머리 내비 — 커밋 `b37bf890` · `6a062b24`, 루트 `requirements/specs/in-progress/FE-066-067-search-header-slice.md`) — FR-70 · 72 · 76 정정 — 검색은 모달(머리 칸 · `/`), 결과는 줄(격자), 빈 검색어 첫 화면은 최근 + 거래대금 상위. 검색 문구(`SEARCH_MESSAGES`) 더함 · `AssetSearchTable` 삭제
- **2026-11-09**: 시세 엔드포인트 둘(`krWhyMoved` · `cryptoWhyMoved`) · 시장 개요 행 `moveCard` 타입(F016 단계 C)
- **2026-11-09**: 기사 본문(`SRV-REQ-054` · `BFF-REQ-053` · `FE-REQ-068` 주인) — `MARKET_ENDPOINTS` 본문 경로 둘 · `marketQueryKeys.articleBody`
- **2026-11-06**: 파일만 걸침(F016 단계 B) — `entities/market/api/endpoints.ts`(머리에 이 REQ)에 국내 경로 둘(`krNews` · `krIntradayFlows`, `FE-REQ-063`). 기존 경로 무변경. 루트 `requirements/specs/done/F016-B-kr-news-flows-slice.md`
- **2026-11-06**: 서버 S3a 확인 2회차 — 온보딩 조회 `readApiError`(401 재시도 안 함) · 만료 세션이면 초대 단계 `698da12b`
- **2026-11-06**: 서버 S3a identity 셸 설정(`MONEY-S3a-identity-shell`): 온보딩 화면(FR-21 · 22 · 25) — 3스텝 → 도메인 선택(초대 · 고르기 · 첫 기록 · 끝). 홈 안내 카드는 서버 다음 단계 이름. 본문 그 자리 정정 `c1baa77a`
- **2026-11-05**: 금융 팁 S2b(`MONEY-S2b-tips-quiz-diff`, 루트 `requirements/specs/done/MONEY-S2b-tips-quiz-diff-slice.md`) — 이 REQ 에 걸린 몫: `ROUTES.tipCards`(`/tips/cards`). 기존 경로 무변경(`d59efa9c`)
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`, 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md`) — 이 REQ 에 걸린 몫: `ROUTES.tips` · `ROUTES.tip(slug)` — 금융 팁 zone 경로. 기존 경로 무변경
- **2026-11-05**: FE-REQ-013 FR-80 2단계 확인 단계: 이 REQ 가 주인인 화면 파일의 낡은 이유 주석("토큰이 `localStorage` 라 클라이언트")에 정정 문장(`95829941`, 주석만 · 동작 0). 서버 조회 이관은 `FE-REQ-013` FR-81(국내 주식은 약관상 대상 아님). 루트 `requirements/specs/done/F000-cookie-session-slice.md`
- **2026-11-05**: FE-REQ-013 FR-80 2단계 쿠키 세션(`feat/fe-req-013-fr80-cookie-session`, 루트 `requirements/specs/done/F000-cookie-session-slice.md`): 파일만 걸침 — `apps/web/src/widgets/onboarding-flow/ui/OnboardingFlow.tsx` `packages/domain-invest/src/entities/market/api/marketApi.ts`(이 REQ 가 머리 주석 주인)에서 토큰 헤더(`authHeader()`)를 뺐다 · 로그인 여부 `useHasSession`. 토큰은 httpOnly 쿠키 · 같은 origin 이라 브라우저가 싣는다(`721063fc`). 화면 · 동작 무변경
- **2026-11-05**: 가계부 S1h — `ROUTES.householdRevolving` · `ROUTES.householdPeople`(`38ed6518`)
- **2026-11-05**: 가계부 S1g — `ROUTES.householdStory(period)`(`/household/story/…`)(`1c46db88`)
- **2026-11-04**: 가계부 S1d — `ROUTES.householdChallenges`(`/household/challenges`)(`23d44bb6`)
- **2026-11-04**: 가계부 S1b — `ROUTES.householdRecurring`(`/household/templates`)(`d31bff89`)
- **2026-11-04**: 가계부 S1a(`MONEY-S1-household-entry`) — `ROUTES` 에 가계부 경로 4(`household` · `newExpense` · `householdBudget` · `householdMonth`)(`df45ae7d`)
- **2026-11-03**: MONEY-S1a — 이 REQ 에 걸린 몫(`c60f5bfb`): 셸 `store.ts` 에서 `goal` 가지 삭제 · 셸 목표 엔티티 · 기능 · 페이지 삭제(`domain-savings` 로)
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 홈 페이지가 놓던 `ProfileMenu` 를 지웠다 — 머리 프로필은 zone 공용 `AppShell` 머리 한 자리(`e0bce695`). 홈 화면 내용 무변경
- **2026-11-02**: MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 앱 프레임 · 프로바이더 · 프로필 메뉴를 zone 공용 레이아웃으로(설정 · 로그아웃 이동은 문서 이동)(`d8692621`) · 공용 레이아웃 폴더 이름 `chrome` → `layout`(`7dbb0c56`) · 투자 코치 설정 `/settings` → `/coach/settings`(셸 `/settings` 는 링크 목록)(`08a3aabf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 24개(경로 이동 내용 무변경 12 · 수정 12 · 추가 0 · 삭제 0). 화면 · 동작이 바뀐 몫은 위 커밋 설명대로
- **2026-11-02**: 국내 탭 요약 띠(`feat/kr-market-summary`, 루트 `F011-kr-market-summary-slice.md`): 파일만 걸침 — `entities/market/api/endpoints.ts` · `queryKeys.ts`(국내 요약 · 지수/일정 삭제) · `model/messages.ts`(요약 문구 기준별) · `widgets/market-board/ui/MarketBoardLayout.css.ts`(옛 지수 · 일정 자리 스타일 삭제)
- **2026-11-02**: F008 슬라이스 24 국내 증시 일정(`feat/f008-slice24-kr-market-events`): 시장 엔드포인트 · 쿼리 키에 국내 일정 · 시장 보드 레이아웃 css 에 일정 자리(44) — 같은 파일
- **2026-10-30**: 파일만 걸침 — `entities/market/model/messages.ts` 차트 기간 이름 `1w: "1주"`. 서버 코드 주석이 이 REQ 의 FR-50 · 51(레이아웃 · 표 넘침)을 차트 주기 근거로 잘못 인용하던 4곳을 `SRV-REQ-008` 로 정정(`36b09989`). 이 REQ 내용 무변경 — F004 슬라이스 19 차트 1주 탭. 루트 `requirements/specs/done/F004-chart-week-tab-slice.md`
- **2026-10-30**: 파일만 걸침 — `shared/config/routes.ts` 에 `settings: "/settings"`(F004 슬라이스 18). 검색 경로 옆 한 줄
- **2026-10-30**: **F000 종목 검색 화면 구현**(`c7e13616`) — FR-70 `/search`(진입점: 투자 화면 머리 "종목 검색 ›" · 관심 종목 빈 상태 — 전역 헤더는 `FE-REQ-047`) · FR-71 자동 포커스 · 300ms · FR-72 결과 표(로고 · 이름 · 심볼 · 자산군 · 현재가 · 변동률 · 보유 배지 · ★) · FR-73 행 → 상세 · FR-74 · 75 ★ · 상한 인라인 · FR-76 최근 검색 · 추적 목록 · FR-77 자산군 칩(둘 이상일 때만) · FR-78 접근성 · FR-33 빈 상태 검색 링크 · FR-37 카운터 · FR-103 상태 표. 위젯 `asset-search`(레지스트리 추가). 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-30**: 온보딩(FR-21 · 22 · 25) — 초대 수락 직후 첫 상태 조회 동안 로딩 화면으로 바꾸지 않는다(`FE-REQ-044` P-40 결함 수정, `16bd446`). 단계 판정 · 순서 무변경
- **2026-10-29**: FR-5 후속 확인 — 숨김 켠 홈 보유 요약을 768 · 390 앱 웹뷰에서 확인(손익률 없음 · 가로 스크롤 없음), 설정 실패 시 손익률 보임. 코드 무변경
- **2026-10-29**: FR-5 보유 요약 — 매입가 숨김(F009 FR-27 · `FE-REQ-039` FR-13)이면 손익률 칸을 그리지 않는다(`showProfitRate`) · 목록 아래 물음 한 줄. 평가금액 · 합계 · 배지 무변경
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-28**: `F000-api-error-normalize`(파일만 걸침) — 프리뷰 차트 `period` 상수 → `ChartPeriod.Minute`. 동작 변화: 전역 기본값이 4xx 를 더는 두 번 더 부르지 않는다
- **2026-10-27**: F011 슬라이스 6b(호가 · 시간외) — `MARKET_ENDPOINTS` · `marketQueryKeys` 에 국내 호가 키 · `KrChangeText` 에 `strong`(새 자리 진한 색, 기존 자리 무변경). 이 REQ 의 수리 · 변경 금지 목록 무변경(본문 `FE-REQ-041` FR-33 · 34)
- **2026-10-26**: F011 슬라이스 6(국내 지수 · 투자자 순매수) — `MARKET_ENDPOINTS` · `marketQueryKeys` 에 국내 두 키 · 시장 화면 레이아웃 CSS 에 국내 지수 자리(74px). 이 REQ 의 수리 · 변경 금지 목록 무변경(본문 `FE-REQ-041` FR-31 · 32)
- **2026-10-08**: F011 슬라이스 3b — 홈 보유 목록에 국내 주식 행(배지 "국내주식"). 아이콘 이니셜을 숫자 코드 대신 이름으로("00" → "삼"). 거래 기록 뒤 요약 무효화(`record-transaction`). 근거 `FE-REQ-041` FR-18
- **2026-09-23**: 홈 보유 목록에 종목 아이콘(BFF `logoUrl`), 지출 막대 삭제(목 제거), 목표 D-Day · 달성률은 서버에 없어 "—"
- **2026-09-22**: **FR-53 개정 (사용자 결정).** 상자 높이 `calc(100dvh − 395px)` → `calc(100dvh − 140px)`. 900px 화면에서 505px 에 갇혀 표 8줄 · 프리뷰는 차트 아래가 잘렸다. 이제 760px(표 13줄, 프리뷰 심리 · 스마트 머니까지). 대가로 페이지가 헤더 높이(255px)만큼 세로 스크롤된다. 140 = 필터 줄 · 간격 60 + 아래 여백 80. 1920 · 1440 · 1280 · 1024 가로 넘침 0, 375 그대로
- **2026-09-21**: **FR-53 구현 (감사 문서 D14).** PC(≥768) 에서 2컬럼 상자 높이를 `max(320px, calc(100dvh − 395px))` 로 두고 표 · 프리뷰가 그 안에서 각자 스크롤한다. 395 = 위 315(헤더 · 제목 · 탭 · 필터) + 아래 80(여백). 900px 화면 문서 높이 1195 → 900. 모바일은 세로로 쌓이는 설계라 그대로
- **2026-09-21**: **스토리보드 갭 감사 + ADR-002 반영.** 추가: FR-36~38(관심 종목 — 신호 컬럼 없음 D4 · 추적 카운터 · 북마크 블록) · FR-70~78(종목 검색 D8) · FR-80~87(뉴스 감정 배지 · 종목 칩 B11 · ☆ 북마크 D5, 목록 위치는 관심 종목 탭 아래 — 기본안) · FR-90~93(목표 수량 입력, 카드 불변 — B5) · FR-100~107(투자 화면 UX 상태 표, 웹 오프라인 = WS "연결 끊김" — B22). 개정: FR-21 온보딩 2단계 → 첫 보유 기록(B12) · FR-33 빈 상태에 검색 버튼 · FR-63 `SegmentedControl` 갭 **열린 채로**. 변경 금지 목록에 목표 카드 · 선택 행 무색 추가. 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md`
- **2026-09-21**: **반응형 판정 정정.** 2026-09-18 에 FR-51 을 닫았지만 375/390/1440 만 봤다 — **1280·1024 에서 페이지가 가로로 밀렸다**(2컬럼 상자 폭이 내용 폭). 고치고 FR-54 를 5뷰포트(1920·1440·1280·1024·375)로 넓혔다. **FR-50 은 다르게** — 프리뷰는 392 가 아니라 500px 이었고, 이제 500 → 최소 320 으로 먼저 줄어든다. 프리뷰 뉴스 제목 · 차트의 가로 넘침도 닫았다. **FR-53 미충족**(세로 페이지 스크롤). 근거: `requirements/reports/checklists/F000-market-table.md`
- **2026-09-18**: **초대 코드·온보딩 3스텝 화면을 구현했다.** 닫힌 것: FR-20~26 · FR-64. 슬라이스 셋이 생겼다 — `features/accept-invite` · `widgets/onboarding-flow` · `pages/onboarding`. **회원가입 화면은 구현된 적이 없었다**(경로만 `PUBLIC_PATHS` 에 있었다). 온보딩 2·3단계는 **안내만** 한다(F001·F003). **남은 것**: FR-63(`FilterTabs` — 다르게 구현) · **브라우저 화면 실측**. 근거: `requirements/reports/checklists/FE-REQ-010.md` §7~§10
- **2026-09-18**: **수리 9건(FR-1~9)과 상세 규칙을 구현하고 `in-progress` 로 옮겼다.** 닫힌 것: FR-1(관심 종목 탭) · FR-2(하드코딩 시각) · FR-3·40~45(뉴스 실데이터) · FR-4(오타) · FR-5(홈 "주식" 섹션) · FR-6·60·61(터치·키보드 선택) · FR-7·50~55(반응형, 375/390/1440 실측) · FR-8(`period` 오타) · FR-9(목표 submit) · FR-30~35(관심 목록 표시) · FR-65(별 `aria-label`). **남은 것**: FR-20~26(초대 코드·온보딩 3스텝 화면) · FR-64(`ProgressStepper` — 그 화면이 생길 때) · FR-63은 **다르게 구현**했다(아래). 근거: `requirements/reports/checklists/FE-REQ-010.md`
