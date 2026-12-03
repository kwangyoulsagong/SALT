---
id: FE-REQ-030
feature: F006
area: fe
kind: UI
title: "투자 > 코치 대화 · 포지션 · 알림 UI 정의 (대화 · 포지션 · 알림 · PC 오른쪽 고정 칸)"
priority: critical
labels: [UI 정의, 투자, fe, ui, fsd, ia, conversation, movable-grid, a11y]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 대화 · 포지션(보유 · 거래 기록) · 알림 화면 · 공통 머리의 벨과 검색 진입점 UI를 정의한다. 대화가 제품의 중심이고, 어느 화면에서도 주문 링크 · 버튼은 없다.

대화는 오늘의 브리핑 카드와 시작 질문으로 시작하고 답에 추천 카드 · 출처 · 면책이 붙는다. 포지션은 Hero · 평가금 흐름 · 보유 목록 · 리스크 레이더이며 거래 기록은 시트로 한다. 알림은 머리 벨과 `/alerts` 목록으로 보인다.

## Layout Explanation

### 코치 대화 (`/coach/chat`)

| 항목 | 표시 |
|---|---|
| 첫 진입 (FR-31) | 오늘의 브리핑 카드 + 시작 질문. 빈 입력창만 보이는 상태 0 |
| 시작 질문 (FR-32) | 칩 4개 — `지금 팔 때인가?` · `이번 주 얼마 넣을까?` · `내 포트폴리오 위험한가?` · `내가 뭘 잘못했나?`. 아이콘 + 한 줄 힌트 카드(2×2), 이어 묻기 3 |
| 대화 요소 (FR-30) | 말풍선 · 자동으로 늘어나는 입력창 · 추천 질문 칩 · 로딩 표시 |
| 입력창 (FR-43) | 자동으로 늘어나고 최대 높이가 있다. 긴 질문도 쓸 수 있다 |
| 전송 (FR-44) | Enter 전송 · Shift+Enter 줄바꿈. 휴대폰 웹은 버튼 |
| 답 (FR-33) | 문장 단위로 흐른다. 흐르는 동안 말풍선 + 점 세 개 |
| 추천 카드 (FR-35 · 36) | 답 안에 추천 카드가 붙는다(F004 `RecommendationCard` 재사용). 3종 세트가 안 채워지면 카드 없이 텍스트만 |
| AI 표시 (FR-38) | AI 생성물은 `colors.ai.*` + `Badge tone="ai"` + 생성 시각 |
| 규칙 답 실패 표시 (FR-37) | 문장 대체 시 `규칙 기반 설명` 배지 |
| 면책 (FR-42) | 답에 항상 붙는다 |
| 지난 대화 (FR-39) | 위로 올리면 더 불러온다 |
| 보관 안내 (FR-128) | 지난 대화를 끝까지 불러오면 맨 위에 한 줄 — 12/500 2단 · 가운데. 숫자는 응답 `keep` |
| 전송 실패 (FR-40) | 입력을 보존하고 다시 시도 버튼 |
| 취소 (FR-41) | 흐르는 동안 취소 버튼 |

- 화면 제목은 가운데 대화 단(720)의 왼쪽 끝에 맞춘다(`TEXT_MAX_WIDTH`). 대화 기록 좌우 여백 0, 브리핑 · 시작 질문 양 끝 = 입력 상자.
- 가운데 한 줄(720) · 답 본문 · 내 질문 말풍선 · 입력 박스 하나 + 보내기 아이콘 · 출처 한 줄 · 면책 한 번.
- 첫 질문 전 브리핑 · 시작 질문은 입력 상자 바로 위에 둔다.

### PC 오른쪽 고정 칸 (FR-50~56 · 58)

| 항목 | 표시 |
|---|---|
| 자리 | `/coach/chat` 1280 이상 |
| 칸 | 가운데 대화 + 오른쪽 고정 칸(오늘의 추천 · 포지션 요약) |
| 옆 칸 | 포지션 요약 들여쓰기 0 · 꺾쇠 위치 같게 |
| 칸 이동 (FR-54) | 키보드 대체로 메뉴에 `movePanel` 노출 |
| 구분선 (FR-52 · 53) | 끌어 크기 조절 · 화살표 키 조절 |
| 배치 저장 (FR-55) | 바꾼 뒤 멈추면 한 번(800ms) 저장. 실패해도 기본 배치로 동작하고 알리지 않는다 |
| 격자 렌더 (FR-56) | 브라우저에서만 마운트 |
| 칸 주입 (FR-58) | 칸 내용은 페이지가 넣는다 |

### 공통 머리 — 벨 · 검색 (FR-80~82)

| 대상 | 표시 |
|---|---|
| 프로필 (FR-80) | 프로필 메뉴(`ProfileMenu`)가 설정 · 로그아웃을 연다 |
| 벨 (FR-80 · 81) | 모든 zone 머리, 프로필 앞. 안 읽은 수 배지(0이면 숨김, 99+) |
| 검색 (FR-82) | 종목 검색 진입(F000). 결과 행 → 상세 분석 페이지 |

### 포지션 (`/portfolio` 위쪽)

| 영역 | 표시 |
|---|---|
| Hero (FR-100) | 총 평가금 · 평가 손익(금액 · % · 부호 문자) · 투자 원금 · 보유 수 · 최대 비중 · 30일 수익률 + `거래 기록 추가`. PC 가로 1줄 · 휴대폰 웹 2×3 |
| 평가금 흐름 (FR-101) | 기간 4(1주/1개월/3개월/1년) 세그먼트 + 선 차트 + 기간 최대 낙폭 숫자. `과거 기준` 라벨. 예측선 · 목표선 0 |
| 보유 목록 (FR-102) | 종목 · 비중 · 평가금 · 손익률. 행 → 상세 분석 페이지. 세금 배지 0 |
| 리스크 레이더 (FR-103) | 4축(집중도 · 변동성 · 낙폭 · 뉴스 리스크) 레이더 + 축별 값/상한 표. 상한 초과 축은 경고 노랑 + 사유 문구, `value: null` 축은 `데이터 부족` |
| 보유 0건 (FR-107) | Hero 대신 첫 기록 안내 + `거래 기록 추가` + 종목 찾기. 차트 · 레이더 0 |
| 하단 링크 (FR-109) | `보유 기록 관리 →`(거래 목록) · `설정 →` |
| 손익 부호 | 색 + `+`/`−` 문자 |

### 거래 기록 시트 (FR-104 · 105 · 108)

| 항목 | 표시 |
|---|---|
| 형태 | 좁으면 바텀시트, 넓으면 모달 |
| 순서 | 자산군 → 종목(검색) → 매수/매도 → 수량 → 단가 → 거래일 → 미리보기 카드 → 저장 |
| 미리보기 카드 | 보유 수량 · 평단 전 → 후 · 총 취득금액(서버 값) |
| 과매도 (FR-105) | 저장 버튼 비활성 + 서버 사유 문구. 입력은 보존 |
| 주문 (FR-108) | 외부 주문 링크 · 버튼 0 |

### 거래 목록 (`/portfolio/transactions`, FR-106)

| 항목 | 표시 |
|---|---|
| 목록 | 최신순 |
| 행 | 누르면 같은 시트로 수정(종목 · 매수/매도는 잠김) |
| 삭제 | 시트 안 확인 한 줄 |

### 알림 (`/alerts`, FR-110~113)

| 항목 | 표시 |
|---|---|
| 목록 (FR-110) | 최신순. 행 = 아이콘 · 제목 · "무엇을 확인하라" · 시각. 안 읽음은 굵게 + 점 |
| 행 누름 (FR-111) | 읽음 처리 + 갈 곳(`target`)으로 이동 |
| 모두 읽음 (FR-112) | 상단 버튼. 안 읽은 것이 없으면 비활성 |
| 빈 상태 | `새 알림이 없어요` |
| 두지 않는 것 (FR-113) | `+ 알림` · 조건 알림 · 알림 만들기 시트 · 투자 피드 · 북마크 섹션 |

### 상태별 표시

| 상태 | 표시 |
|---|---|
| 로딩 | 블록별 스켈레톤(실제 블록과 같은 높이). 포지션은 Hero · 차트 · 목록 · 레이더별 |
| 일부 실패 | 그 블록만 `지금 불러올 수 없습니다` + 다시 시도. 금액은 `0` 으로 표시하지 않는다 |
| 게이트 미충족 | `표시할 추천이 없습니다` + 사유 |
| 전체 실패 | 마지막 성공 응답 + 갱신 실패 안내 |

### 하지 않는 것

- `/tax` 진입 링크(FR-3). 계좌 연결 · 세금 파라미터 · 보류 기능 토글(FR-127).
- 대화에 빈 입력창만 두기 · 낙관적 갱신(홈은 읽기 전용, 대화는 서버 응답이 내용).
- 설정 그룹은 한 그룹이 실패해도 나머지는 편집 가능(FR-126).

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 구현: FSD 배치 — `pages` `home` · `coach` · `assets` / `widgets` `home-briefing` · `coach-console` · `asset-workspace` · `position-overview` · `market-board` · `app-header` · `alert-list` · `settings-panel` · `transaction-list` · `pc-panel-grid` / `features` `ask-coach` · `arrange-panels` · `record-transaction` · `mark-alert-read` · `toggle-alerts` · `edit-plan-settings` / `entities` `coach` · `portfolio` · `plan` · `notification` / `shared` `ui` `BlockBoundary` / `@repo/ui` `radarChart` `RadarChart`(축 · 값 · 상한을 props 로)
  - 구현: 접근성 FR-70 탭바 `role="tablist"` + `aria-current` · 터치 44×44 / FR-71 총자산 `aria-label` / FR-72 손익 부호 색 + `+`/`−` / FR-73 대화 목록 `role="log"` · 스트리밍 중 매 토큰 낭독 안 함(완료 때만) / FR-74 스트리밍 `aria-busy` / FR-75 구분선 `role="separator"` + 화살표 키 / FR-76 격자 이동 키보드 대체(FR-54) / FR-77 늦게 오는 블록 `aria-busy`. 벨 `aria-label="알림 N건 안 읽음"`
  - 구현: FR-34 대화 목록 `role="log"` · FR-56 `MovableGrid` `ssr: false` · 폭 판정 `useWideViewport`(첫 렌더 `null`) · 칸 `widgets/pc-panel-grid` · 메뉴 · 저장 `features/arrange-panels` · 저장 형식 판정 `@repo/ui/layoutTree` `parseLayout` · 거래 시트 `features/record-transaction` `TransactionSheet`(`useNarrowViewport` 를 `@repo/web-shared/lib` 로) · `LedgerPreviewCard` · `LedgerSymbolPicker`(`useAssetSearch`) · `pages/portfolio-transactions` · 포지션 `PositionHero` · `ValueFlow` · 답 카드 한 화면에 한 번(`@repo/core/coach` `firstCardHolders`)
  - 구현: FR-36 · FR-16 F004 3종 세트 게이트 · FR-20 스켈레톤 높이 = 실제 높이 · FR-12 블록마다 `BlockBoundary` · FR-14 금액 블록 실패 시 `0` 금지 · FR-17 홈 읽기 전용(mutation 0)
  - 은퇴 · 대체(2026-11-19 정리, 루트 `requirements/specs/done/WEB-perf-req-close-slice.md`): FR-1 · 2 · 4 · 5 · 57 · 90~93(3탭 · 세그먼트 — 웹은 도메인 zone + 투자 머리 메뉴 `FE-REQ-069`, 시장은 `/investments` 그대로) · FR-10~24 · 375×667(홈 3블록 · 목표 카드 · `AnalysisGraph` · `TipsApp` — F015 홈 요약 카드 `FE-REQ-055` FR-2) · FR-60 · 61(온보딩 3스텝 — S3a 은퇴, `SRV-REQ-048` FR-1 · `BFF-REQ-046` FR-6 · `FE-REQ-055` FR-4) · FR-120~125(설정 한 화면 — ① 월 적립액 ② 배분 · 밴드 읽기 전용은 `/plan` `features/edit-plan-settings` `FE-REQ-022` G절 · `FE-REQ-023` E절 · ③ `/coach/settings` · ④ 셸 `/settings` `features/toggle-alerts` `FE-REQ-055` · `BFF-REQ-046` FR-8 · ⑤ `/portfolio` 하단 링크 FR-109) · 앱 하단 탭바(RN 폐기 `ADR-012`)
  - 남은 것: FR-37 `규칙 기반 설명` 배지 · FR-41 취소 버튼은 LLM 경로가 켜질 때(지금은 전부 규칙 · 질문 → 끝 p95 38ms)
  - 정정 이력: 경로 `/assets/transactions` → `/portfolio/transactions` · 확인은 `useDialog().confirm` 대신 시트 안 한 줄(앱에 `DialogProvider` 없음) · 칩 문구 "지금 팔아야 하나?" → "지금 팔 때인가?" · 격자 "추천 카드" 칸 = "오늘의 추천" · 저장 경로 `PUT /api/app/panel-layout` → `/api/app/coach/panel-layout` · FR-2 3탭 세그먼트 → 포트폴리오 페이지(`FE-REQ-069`) · FR-3 · Q1 `apps/web-tax` 삭제(`ADR-005` · `FE-REQ-052`)
  - 배경: Open Questions — 격자 기본 배치 저장은 기기별로 달라질 수 있음 · 대화 Enter 전송이 긴 질문 작성을 방해할 수 있음 · Q2 거래 시트 자산군 단계는 3종 유지 여부에 달림 · 공통 헤더는 홈 `ProfileHeader` 시각을 바꾸지 않고 우측에 아이콘 두 개만(FR-80)
  - 배경: 의존 — 선행 `FE-REQ-007` · `008` · `009` · `026` · `BFF-REQ-028` · `feature/repo-ui-component` 병합 · 짝 `FE-REQ-031` · `032` · `033`
  - 식별자 보존(옛 본문): 대체된 FR-13 블록 하나 실패 시 그 블록만 · FR-19 온보딩 카드 1개 · FR-26(`FE-REQ-008` 경계 상한 5) · FR-53 · FR-57 1280 미만 3탭 · FR-61 · FR-91 시장 PC 2컬럼 · FR-92 1280 미만 표 1열 · FR-121 월 금액 + 주간 기본액 · FR-122 밴드 임계값 읽기 전용 · FR-123 코치 성향 · FR-124 알림 `Switch` · FR-125 보유 기록 관리 링크. 옛 3탭 경로 `/assets` · `/coach` · `/assets/watchlist`(`자산 → 시장` · `시장` · `포지션` · `관심 종목` 세그먼트, `pages/investments` · `widgets/market-board` · `widgets/settings-panel` · `invoice` · `tax` 삭제 ADR-002). 옛 온보딩 `OnboardingStepKey` `link_account` → `first_holding` · `set_plan` · `skip-onboarding-step` · `/api/onboarding/status` · `/api/app/onboarding/status` · 근거 `requirements/specs/done/MONEY-S3a-identity-shell-slice.md`
  - 식별자 보존(구현): `ChatBubble streaming` · `Chip` · `Spinner` · `TextArea autoResize` · `maxHeight` · `SegmentedControl` · `Switch` · `RiskRadar` · `SuggestedQuestionChips` · `fallbackText` · `colors.status.danger`(레이더 상한 초과는 되돌릴 수 있는 상태라 경고 노랑) · `알림 벨` · `검색` · 정리 절 `## 정리 2026-11-19` · 격자 슬라이스 `requirements/specs/in-progress/F006-pc-panel-grid-slice.md` · 규칙 `fsd-pages.md` · `fsd-widgets.md` · `a11y-policy.md` · 짝 `FE-REQ-030` · ADR-002 003 · F000 `FE-REQ-010`
  - 식별자 보존: 대화 답 표시 `streaming`(`ChatBubble streaming`)
  - 메모: 선택 항목 FR-22 `TipsApp` 개인화 · FR-23 PC 홈 최대 폭 960px 은 홈 개편으로 대체. 2026-10-29 전수 조사 때 `AnalysisGraph`(삭제 `7b2663a`) · `TipsApp`(`SavingTipBlock`) 정정
- **2026-11-26**: 알림 벨(FR-80) 링크를 크롬 링크 `ChromeLink` 로 — 다른 zone 에서 누르면 "이동 중…" 이 벨 칸에 붙어 머리가 깨지고 미리 그리기 없이 새로 떴다. 값 · 배지 무변경. 루트 `requirements/specs/in-progress/F000-desktop-dashboard-slice.md`
- **2026-11-20**: 걸침 — `FE-REQ-076` 1단계(데스크톱 카드 판): 알림 화면 `/alerts` 을 카드 판(`PageFrame surface="cards"`) 위 카드로 — 목록 · 문구 · 동작 그대로
- **2026-11-20**: 시작 질문 = 아이콘 + 한 줄 힌트 카드(`COACH_CHIP_HINT` — 명령형 0)(`feat/fe-req-048-home-card-preview`). 첫 질문 전 브리핑 · 시작 질문을 입력 상자 바로 위로(첫 자식 `margin-top: auto` — `flex-end` 는 넘칠 때 스크롤이 막혀 쓰지 않음). 사용자 "적립 · 코치 대화도". 루트 `requirements/specs/in-progress/F000-home-dashboard-slice.md`
- **2026-11-19**: FR-128 신설 — 맨 위 보관 안내. `feat/f006-coach-chat-history`
- **2026-11-19**: **코치 대화 정렬**(사용자 2026-11-19 "정렬" — `FE-REQ-049` 브랜치 다른 커밋) — 화면 제목을 가운데 대화 단(720)의 왼쪽 끝에(`PageFrame` `headMaxWidth`) · 대화 기록 좌우 여백 4 → 0(브리핑 · 시작 질문 양 끝 = 입력 상자) · 옆 칸 포지션 요약 들여쓰기 12 → 0(꺾쇠 위치도 같게). 720 은 `@repo/web-shared/config` `TEXT_MAX_WIDTH` 한 곳
- **2026-11-19**: **코치 대화 재설계**(`feat/f006-coach-chat-redesign`) — 가운데 한 줄(720) · 답 본문 · 내 질문 말풍선 · 브리핑 카드 · 입력 박스 하나 + 보내기 아이콘(Enter · Shift+Enter · 한글 조합) · 시작 질문 2×2 / 이어 묻기 3 · 출처 한 줄 · 면책 한 번 · **PC 이동식 격자 → 오른쪽 고정 칸**(오늘의 추천 · 포지션 요약 — 사용자 결정). 리서치 `research/2026-11-19-coach-chat.md`. 체크리스트 같은 날 절
- **2026-11-19**: `FE-REQ-047` 데스크톱 틀(`feat/fe-req-047-desktop-shell`)이 이 REQ 파일을 걸침 — 코치 대화 페이지 틀을 `PageFrame` 으로(가운데 1536 → 가득 찬 폭). PC 격자 · 대화 본문은 그대로
- **2026-11-19**: 정리 — 남은 FR 대조(루트 `WEB-perf-req-close-slice.md`). 홈 · 3탭 · 알림 · 온보딩 · 설정 FR 에 대체 근거, 남은 것은 LLM 경로 · 앱. in-progress 유지
- **2026-11-19**: **PC 이동식 격자 구현**(`feat/f006-pc-panel-grid`) — FR-50~58. 격자 자리 `/coach/chat`(정정 — 3탭 없음) · 칸 "오늘의 추천"(정정) · 저장 경로 `/api/app/coach/panel-layout`(정정). 루트 `F006-pc-panel-grid-slice.md`
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — FR-80 벨 자리(모든 zone 머리 · 프로필 앞) · FR-81 배지(0 숨김 · 99+ · `aria-label`) · FR-110~113 `/alerts`(행 · 읽음 + 이동 · 모두 읽음 · 만드는 칸 0) · 빈 상태 문구 해요체로 정정. 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-18**: **F006 포지션 2단계**(`feat/f006-position-trades`) — FR-104 `features/record-transaction` `TransactionSheet`(좁으면 바텀시트 · 넓으면 모달 — `useNarrowViewport` 를 `run-preflight` 에서 `@repo/web-shared/lib` 로 내림) · 미리보기 카드 `LedgerPreviewCard` · 종목 찾기 `LedgerSymbolPicker`(기존 `useAssetSearch`) · FR-105 과매도 = 저장 막음 + 서버 사유 · 입력 보존 · FR-106 정정(경로 · 확인) `widgets/transaction-list` · `pages/portfolio-transactions` · FR-107 빈 상태 [거래 기록 추가] · FR-108 주문 링크 0 · FR-109 포지션 아래 보유 기록 관리 · 설정(코치 설정) 링크. 실화면 1440 · 390 앱 웹뷰 · 실패 둘(목록 · 미리보기)
- **2026-11-18**: **F006 포지션 1단계**(`feat/f006-position-overview`) — FR-100~103 · 107 + 보유 행 → 상세 링크: `/portfolio` 위쪽 `widgets/position-overview` — Hero(`PositionHero`) · 평가금 흐름(기간 4 · MDD · 구간 수익률, `ValueFlow`) · 리스크 레이더(`@repo/ui/radarChart` 새 컴포넌트 + 축별 표 · 사유 문장) · 보유 0 이면 첫 기록 안내 + 종목 찾기. 상한 넘음은 경고 노랑(되돌릴 수 있는 상태 — `danger` 아님). **정정 FR-2**: 3탭 세그먼트가 아니라 포트폴리오 페이지(`FE-REQ-069`). 남은 것 FR-104~106 · 109(거래 시트 · 목록). 루트 `requirements/specs/in-progress/F006-position-overview-slice.md`
- **2026-11-18**: F006 대화 2단계 확인 2회차 — 한 화면에 같은 추천 카드는 한 번(`@repo/core/coach` `firstCardHolders`, 나머지 자리는 한 줄)
- **2026-11-18**: **F006 대화 2단계**(`feat/f006-coach-conversation-s2`) — FR-31 오늘의 브리핑(지난 대화 다음 · 이번 질문 앞, 저장 0) · FR-35 · 36 답 카드(`RecommendationCard` 재사용 · 막히면 회색 사유) · FR-38 생성 시각(서울) · FR-39 위로 더 읽기. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md` 2단계
- **2026-11-18**: **`/coach/chat` 대화 화면** — 칩 넷 · `ChatBubble` · `TextArea` · `role="log"` · 출처 배지(규칙 계산) · 링크 · 면책 · 머리 메뉴 "코치 대화". FR-30 · 32(칩 문구 "지금 팔 때인가?" 정정) · 33 · 34. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md`
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 메모 — 앱 하단 탭이 4개(홈 · 저축 · 가계부 · 투자)가 됐다(`FE-REQ-054`, `FEATURE-015` FR-8). 이 REQ 의 3탭(홈 · 코치 · 자산)은 투자 zone 안 탭으로 다시 쓰는 범위(`FEATURE-015` 범위 밖)다. 코드 무변경
- **2026-11-02**: FR-3 · Q1 정정 — `apps/web-tax` zone 은 지웠다(`ADR-005` · `FE-REQ-052`). 링크를 뺀 판단은 그대로. 루트 `requirements/specs/done/MONEY-F0-domain-zones-slice.md`
- **2026-10-30**: FR-120 부분 — `/settings` 화면과 ③ 코치 그룹이 F004 슬라이스 18 에서 먼저 생겼다. FR-80 헤더의 "프로필 → `/settings`" 는 지금 홈 · 투자의 `ProfileMenu` 가 한다
- **2026-10-30**: F000 검색 · 추적 상한 10 구현(FR-93 이 기대던 것) — 3탭 IA 에서 관심 종목 세그먼트가 같은 위젯 · 계약을 쓴다. 루트 `requirements/specs/in-progress/F000-asset-search-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-10-27**: **FR-3 구현**, `to-do` → `in-progress`(`chore/adr-002-remnants` `e2f2dfc`, 루트 `F000-dormant-410`). 홈 브리핑 `CrossZoneLink href="/tax"` · 문구 `taxCockpitLink` 삭제. `CrossZoneLink` 는 소비처 0 이 됐지만 `shared/ui` 에 남긴다(zone 이 둘인 한 다음 교차 링크가 쓴다). `apps/web-tax` zone 은 Q1. 나머지 FR 은 F006. 근거: `requirements/reports/checklists/FE-REQ-030.md`
- **2026-09-21**: ADR-002 머리 배너. 개정: FSD 표 · 3탭 경로 · FR-2(세그먼트 D7) · FR-3(`/tax` 링크 제거, Q1) · FR-10(3블록 D6) · FR-15 · FR-16 · FR-18 · FR-21 · FR-32(Chip) · FR-51(격자 = 코치 탭) · FR-60(온보딩 B12, **BREAKING** 단계 키). 추가: FR-22(B6) · FR-23(B7) · FR-24 · FR-80~82(헤더 · 검색 D8) · FR-90~93(시장 · 관심 종목 D4 · D7) · FR-100~109(포지션 · 거래 시트 · `RadarChart`, B13 · B14) · FR-110~113(알림 D5 · B4 · B19) · FR-120~127(설정 D9 · B16 · B19). 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` · `ADR-002`
