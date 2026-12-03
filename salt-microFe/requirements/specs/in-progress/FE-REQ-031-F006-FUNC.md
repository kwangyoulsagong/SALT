---
id: FE-REQ-031
feature: F006
area: fe
kind: FUNC
title: "투자 > 코치 대화 · 포지션 · 알림 기능 정의 (SSE 구독 · 재연결 · 대화 상태 · 거래 기록 · 알림 읽음)"
priority: critical
labels: [기능 정의, 투자, fe, func, fsd, sse, reconnect, layout-tree]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 대화의 SSE 구독 · 재연결 · 취소와 대화 상태, 포지션 표시 · 거래 기록 · 알림 읽음 · PC 칸 상태의 기능 규칙을 정의한다.

핵심은 SSE 구독 · 재연결 · 취소다. 재연결해도 질문을 다시 보내지 않고, 격자는 저장이 실패해도 동작하며, 금액은 프론트가 계산하지 않는다.

## Feature Description

### SSE 구독 (FR-1 ~ FR-8)

| 항목 | 동작 |
|---|---|
| 구독 주체 (FR-1) | `features/ask-coach` 의 훅이 한다. 컴포넌트가 `EventSource` 를 직접 만들지 않는다 |
| 흐름 (FR-2) | `POST /messages` → `messageId` → `GET /stream?messageId` 구독 |
| `message.delta` (FR-3) | 마지막 말풍선에만 누적한다. 목록 전체를 다시 그리지 않는다 |
| `message.card` (FR-5) | 완성 객체로 한 번에 붙인다 |
| `message.done` (FR-6) | 스트리밍 상태를 해제하고 `explanationSource` 배지를 결정한다 |
| `message.error` (FR-7) | `fallbackText` 를 렌더하고 배지를 붙인다. 빈 화면 0 |
| 언마운트 (FR-8) | 구독을 해제한다. 유령 구독 0 |

### 재연결 — 중복 생성을 막는다 (FR-10 ~ FR-15)

| 항목 | 동작 |
|---|---|
| 재연결 (FR-10) | 자동 재연결하고 같은 `messageId` 로 다시 붙는다 |
| `Last-Event-ID` (FR-11) | 서버가 받으므로 그 이후 델타부터 온다. 서버가 `Last-Event-ID` 다음 문장부터 보내 같은 id 가 다시 오지 않는다 |
| 중복 방어 (FR-12) | 같은 이벤트 id 가 두 번 오면 무시한다 |
| `POST /messages` (FR-13) | 재연결 때 다시 부르지 않는다(부르면 메시지가 두 개 생긴다) |
| 반복 실패 (FR-14) | 3회 넘으면 구독을 끊고 `다시 받기` 버튼을 준다(질문은 다시 보내지 않는다) |
| 재연결 중 (FR-15) | `연결 중` 을 표시한다 |

### 대화 상태 (FR-20 ~ FR-26)

| 항목 | 동작 |
|---|---|
| 목록 (FR-20) | 역순 커서 페이징. 위로 스크롤하면 과거를 불러온다 |
| 따라 내려가기 (FR-21) | 새 메시지가 오면 아래로 자동 스크롤한다. 사용자가 위를 보고 있으면 스크롤하지 않고 `새 답 보기` 버튼을 준다(문턱 80px). 내가 보낸 질문은 늘 따라간다 |
| 전송 실패 (FR-22) | 입력을 보존한다. 입력창을 비우지 않는다 |
| 전송 중 (FR-23) | 입력을 비활성하지 않는다. 다음 질문을 미리 쓸 수 있다 |
| 대화 목록 (FR-24) | `lastMessageAt` 내림차순 커서 |
| 삭제 · 보관 (FR-25) | 자동 삭제는 보관 한도 하나(최근 질문 100 · 90일, `SRV-REQ-028` FR-113), 그 밖에는 0 |
| 시작 질문 칩 (FR-26) | 누르면 그 문구를 입력에 채우고 즉시 전송한다 |

#### 지난 대화 무한 스크롤 (FR-123)

| 항목 | 동작 |
|---|---|
| 미리 불러오기 | 맨 위 600px 앞에서 다음 쪽을 부른다 |
| 되풀이 멈춤 | 이미 쓴 커서가 다시 오면 멈춘다(`nextHistoryCursor`) |
| 겹침 거르기 | 쪽이 겹쳐도 같은 메시지는 한 번(`mergeHistoryPages`, `@repo/core/coach` — 앱도 같은 함수) |
| 지난 쪽 실패 | 저절로 다시 부르지 않는다. 버튼 옆 `이전 대화를 불러오지 못했어요` + `다시 불러오기` |
| 첫 쪽 실패 | 첫 쪽 실패 문구와 섞지 않는다 |

### PC 격자 상태 (FR-40 ~ FR-46)

| 항목 | 동작 |
|---|---|
| 배치 상태 (FR-40) | `features/arrange-panels` 의 `model`. `@repo/ui/layoutTree` 의 순수 함수를 쓴다 |
| 저장 실패 (FR-41) | 화면이 동작한다. 기본 배치로 폴백 |
| 저장 (FR-42) | 디바운스 1초. 드래그 중 매 프레임 저장하지 않는다 |
| 손상된 배치 (FR-43) | 파싱 실패면 기본 배치로 폴백하고 개발 로그에 남긴다 |
| 1280 미만 (FR-45 · 44) | 격자를 마운트하지 않고 같은 대화 화면으로 동작한다. 판단은 마운트 후에 한다(SSR 에서 뷰포트를 모른다) |
| 키보드 대체 (FR-46) | `movePanel` 메뉴 |

### 문구 (FR-50 ~ FR-55)

| 항목 | 동작 |
|---|---|
| 사용자 문구 (FR-50) | `shared/i18n`. 추천 질문 4개도 여기 |
| 금지 표현 (FR-51) | 금지 표현 검사를 카탈로그에 적용한다 |
| 서버 코드 (FR-52) | `messageCode` · `noteCode` · `blockedReason` · `errorCode` 를 i18n 키로 매핑한다 |
| 매핑 없는 코드 (FR-53) | 원문으로 노출하지 않는다 |
| LLM 답 (FR-54) | 서버가 후처리한 것이다. 프론트가 다시 검사하지 않되 개발 환경 스캔 경고를 낸다 |
| 면책 (FR-55) | 답변마다 붙인다 |

### 주문 미실행 (FR-60)

- 대화 화면에 `주문하기` 버튼 · 거래소 링크 0.

### 알림 배지 (FR-72)

| 항목 | 동작 |
|---|---|
| 벨 배지 | 문서 이동 · 알림 읽음 무효화 때 안 읽은 수를 다시 조회한다. 폴링 0 · 포커스 재요청 끔 |

### 거래 기록 (FR-80 ~ FR-86)

| 항목 | 동작 |
|---|---|
| 시트 상태 (FR-80) | `features/record-transaction` 의 `model`. 필드 순서 자산군 → 종목 → 매수/매도 → 수량 → 단가 → 거래일 |
| 미리보기 요청 (FR-81) | 수량 · 단가 · 거래일이 모두 유효할 때만. 입력 디바운스 300ms · 이전 요청은 취소(키가 입력이라 앞 요청 끊음) |
| 계산 (FR-82) | 평단 · 총액을 프론트에서 계산하지 않는다. 미리보기가 실패하면 `미리보기를 불러올 수 없습니다` 이고 저장은 가능하다(서버가 다시 검사한다) |
| 쓰기 (FR-83) | 저장 · 수정 · 삭제는 mutation, 재시도 0회, 낙관적 갱신 0. 성공 후 포지션(`positionAll` — 개요 · 흐름 · 레이더 · 목록 · 미리보기) · 홈 요약 · 코치 보유 칸 · 거래 목록 · 홈 총자산 쿼리를 무효화한다 |
| 과매도 (FR-84) | 422 `INSUFFICIENT_QUANTITY` 는 수량 필드 에러로 매핑. 입력 보존 |
| 수정 (FR-85) | 종목 · 매수/매도 필드는 잠근다(서버가 허용하지 않는다) |
| 거래일 (FR-86) | 기본값 오늘, 미래 날짜 선택 불가 |

### 포지션 표시 (FR-90 ~ FR-93)

| 항목 | 동작 |
|---|---|
| 섹션 독립 (FR-90) | 섹션별 `status` 로 독립 렌더한다. 레이더 실패가 Hero 를 가리지 않는다 |
| 기간 버튼 (FR-91) | 성과 경로만 다시 부른다. 포지션 전체 재조회 0(실측 1회) |
| null (FR-92) | 금액 `null` 을 `0` 으로, 레이더 `value: null` 을 0점으로 그리지 않는다(`데이터 부족` · `30일 미만 보유`) |
| 서버 코드 (FR-93) | 레이더 `reasonCode` · 과매도 코드 등을 i18n 키로 매핑한다. 매핑 없으면 렌더하지 않는다(`entities/portfolio/model/position.ts`) |

### 알림 (FR-100 ~ FR-103)

| 항목 | 동작 |
|---|---|
| 행 누름 (FR-100) | 읽음을 즉시 반영(낙관적)하고 `target` 으로 이동한다. 실패하면 되돌린다 — 금액이 아니라 표시 상태라서 예외로 허용 |
| 모두 읽음 (FR-101) | 낙관적 반영 + 실패 시 되돌림. 성공 후 벨 배지 0 |
| 갈 곳 매핑 (FR-102) | `@repo/web-shared/config` `alertTargetHref` 한 곳 — `invest.symbol` → 종목 상세(종목 없으면 코치 리포트) · `invest.coach` → `/coach/report` · `savings.goals` → `/goals` · `household.board` → `/household` |
| 만들기 (FR-103) | 알림 생성 UI 0 |

### 하지 않는 것

- 홈 블록 기능(FR-30~36) · 세그먼트 · 설정 그룹 저장 · 옛 온보딩 건너뛰기는 이 REQ 가 정의하지 않는다(Changelog).

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 은퇴 · 대체(2026-11-19 정리, 루트 `requirements/specs/done/WEB-perf-req-close-slice.md`): FR-4 토큰 프레임 버퍼링(델타가 문장 2~6개 한 번에 — 대상 없음, 긴 프레임 0 실측) · FR-30~36 홈 읽기 전용 · 블록 순서 · 온보딩 카드 · 환율 툴팁(F015 홈 요약 카드 `FE-REQ-055` FR-2) · FR-44 3탭(3탭 없음 — `FE-REQ-069` · 앱 하단 탭 `FE-REQ-054`) · FR-70 · 71 세그먼트(없음) · FR-87 삭제 확인(앱에 `DialogProvider` 없음 — 시트 안 한 줄, 루트 `F006-position-trades-slice.md` 판단 7) · FR-110~113 설정 그룹 저장(① 월 적립액 · ② 배분 · 밴드 읽기 전용은 `/plan` `features/edit-plan-settings` `FE-REQ-022` G절 · `FE-REQ-023` E절 · ③ `/coach/settings` · ④ 알림 스위치는 셸 `/settings` `features/toggle-alerts` `FE-REQ-055` · `BFF-REQ-046` FR-8 · ⑤ `/portfolio` 하단 링크 `FE-REQ-030` FR-109) · FR-120~122 온보딩(S3a 은퇴, 알림은 Kotlin `notification` `SRV-REQ-048` FR-5)
  - 남은 것: FR-9 취소 버튼이 구독을 끊고 서버로 종료 전파(종료 전파는 있다) · FR-61 주문 약속 개발 경고 — 모두 LLM 경로(A/B 먼저)가 켜질 때
  - 구현: FR-5 · FR-6 · FR-3 · FR-2 · FR-10 · FR-13~15 · FR-24 · FR-26 · FR-60 — 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md` · 재설계로 격자 상태(배치 저장 · 칸 메뉴)는 대화 화면에서 쓰지 않는다(코드 · 경로는 남김). 입력 Enter · Shift+Enter · `isComposing`
  - 구현: `CoachConversation` 에 `fill`(격자 칸을 채움) · `asideCard`(옆 칸에 펼친 카드와 같은 판단이면 대화 안 카드를 한 줄로). 첫 질문 전 배치(입력 상자 바로 위 · 넘치면 스크롤). 코치 대화 CSS 의 웹뷰 선택자를 `/m` 표지(`ON_MOBILE`)로(값 그대로, 루트 `requirements/specs/done/F019-s2-mobile-screens-slice.md`)
  - 구현: 포지션 — 상세 화면 기록 폼(`useRecordTrade`)이 포지션을 무효화하지 않던 같은 원인을 고쳤다. 루트 `F006-position-overview-slice.md` · `F006-alerts-screen-slice.md`
  - 배경: FSD — `features/ask-coach` · `features/arrange-panels` · `features/record-transaction` · `shared/i18n` · `shared/config`. 선행 `FE-REQ-030`(UI) · `FE-REQ-009`(FSD) · `BFF-REQ-028`. 규칙 `streaming-ssr.md` · `i18n-policy.md` · `state-convention.md` · `ssr.md`
  - 배경: Open Questions — `EventSource` 는 헤더를 붙일 수 없다(쿠키 전환 `FE-REQ-008` 이 선행이거나 `fetch` + `ReadableStream`, 착수 전 결정) · 새 메시지 자동 스크롤 "위를 보고 있음" 판정 임계 · 격자 배치를 서버에 저장할지 `localStorage` 에 둘지(`DB-REQ-021`) · FR-100 낙관적 읽음은 FEATURE-006 "Optimistic update 없음"의 예외(PR 에서 판단 확인)
  - 정정 이력: FR-102 `coach` → `/coach` · `home.weekly-plan` → `/#weekly-plan`(홈 `/home#weekly-plan`) 은 2026-11-18 종류 셋(서버 S2c)으로 · FR-25 "자동 삭제 0건" → 보관 한도(사용자 "너무 쌓이면 안 되니까") · FR-123 보강 — 지난 쪽 실패 시 요청 폭주(1.5초 62번)와 실패 문구 중복을 고쳤다 · 2026-10-29 전수 조사: 온보딩 3단계 `ONBOARDING_STEP_BODY.pending` 키 없음 · 거래 기록 추가는 이미 `features/record-transaction`(`FE-REQ-039` FR-1, F009)이 `/api/app/coach/trades` · `size-check` 호출 · 두 경로(`coach/trades` · `portfolio/transactions`) · FR-35 · `EventSource` 재연결 전제 재검토(레포 선례 `shared/api/streamSse.ts` · `@repo/core/sse` 는 POST fetch 스트림 + Bearer, 파서가 `id:` 를 버린다)
  - 식별자 보존: 은퇴 FR-31 블록 → 해당 탭 이동 · FR-33 금액 `null` 을 `0` 으로 표시 안 함 · FR-34 추천 게이트 · FR-71 마지막 세그먼트 기억 안 함 · FR-111 적립 월 금액 저장 뒤 서버 주간 환산값 · FR-112 밴드 임계값 입력 0 · 환율 툴팁 `fxBasisCode = null` 이면 렌더 안 함 · 세그먼트 `<Link>` soft navigation · 옛 삭제 확인 `useDialog().confirm` · 흐름 `POST` → `GET stream` · 스트림 이벤트 `done` · `error` · 홈 `/` 는 로그인 · ADR-002 003 · F000 `FE-REQ-010`(FR-25 카드 + 블록 공존) · 정리 절 `## 정리 2026-11-19`
  - 메모: 옛 FR — FR-32 블록 순서 · FR-36 세금 툴팁 삭제(ADR-002) · FR-30~36 · FR-120 `skip` · FR-121 거래 시트 FR-80~86 · FR-122 · `shared/i18n` · `fxBasisCode` · `renderable` · `/investments` · `시장` · `포지션`
- **2026-11-20**: `FE-REQ-072` 가 걸침(`feat/fe-req-072-mobile-screens`) — 코치 대화 CSS 의 웹뷰 선택자를 `/m` 표지(`ON_MOBILE`)로 바꿨다 — 값 그대로. 루트 `requirements/specs/done/F019-s2-mobile-screens-slice.md`
- **2026-11-20**: `FE-REQ-030` 시작 질문 카드가 이 REQ 파일을 걸침(`feat/fe-req-048-home-card-preview`) — `CoachConversation` 첫 질문 전 배치(입력 상자 바로 위 · 넘치면 스크롤). 조회 · 보관 · 무한 스크롤(FR-123) 동작 무변경
- **2026-11-19**: FR-123 보강(2회차 검증) — 지난 쪽 실패 시 요청 폭주(1.5초 62번) 고침 · 실패 문구 두 번 고침
- **2026-11-19**: FR-25 정정(자동 삭제 0 → 보관 한도, 사용자 결정) · FR-123 신설 — 미리 불러오기 600px · 되풀이 멈춤 · 겹침 거르기. 사용자 2026-11-19 "무한 스크롤 해야한다 코치대화에 늘어나면 감당 안되니" · "대화도 어느정도 되면 날려버려야". `feat/f006-coach-chat-history`
- **2026-11-19**: 코치 대화 재설계(`feat/f006-coach-chat-redesign`)가 이 REQ 파일을 걸침 — 격자 상태(배치 저장 · 칸 메뉴)는 대화 화면에서 쓰지 않는다(코드 · 경로는 남김). SSE · 재연결 · 따라 내려가기 규칙은 그대로. 입력 Enter · Shift+Enter · `isComposing` 더함
- **2026-11-19**: 정리 — 남은 FR 대조(루트 `WEB-perf-req-close-slice.md`). 홈 · 3탭 · 알림 · 온보딩 · 설정 FR 에 대체 근거, 남은 것은 LLM 경로 · 앱. in-progress 유지
- **2026-11-19**: PC 격자 짝(`feat/f006-pc-panel-grid`) — `CoachConversation` 에 `fill`(격자 칸을 채움) · `asideCard`(옆 칸에 펼친 카드와 같은 판단이면 대화 안 카드를 한 줄로). 질문 · 스트림 동작 무변경
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — FR-72 배지 다시 부르기(문서 이동 · 읽음 무효화, 폴링 0 · 포커스 재요청 끔) · FR-100 · 101 낙관적 읽음 + 실패 되돌림 · FR-102 갈 곳 매핑 한 곳(코드 넷으로 정정) · FR-103 만드는 칸 0. 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-18**: **F006 포지션 2단계**(`feat/f006-position-trades`) — FR-80 시트 상태는 `features/record-transaction`(필드 순서 그대로) · FR-81 세 칸 유효할 때만 미리보기 · 300ms · 키가 입력이라 앞 요청 끊음 · FR-82 계산 0 · 미리보기 실패면 문구 + 저장 가능(실화면 route 500) · FR-83 재시도 0 · 낙관적 0 · 무효화 `positionAll`(개요 · 흐름 · 레이더 · 목록 · 미리보기) + 홈 요약 + 코치 보유 칸. **같은 원인**: 상세 화면 기록 폼(`useRecordTrade`)이 포지션을 무효화하지 않던 것 고침
- **2026-11-18**: **F006 포지션 1단계**(`feat/f006-position-overview`) — FR-90 섹션 독립(흐름 실패가 Hero · 레이더를 가리지 않음) · FR-91 기간 버튼은 흐름만 다시 부름(실측 1회) · FR-92 null 을 0 으로 그리지 않음("데이터 부족" · "30일 미만 보유") · FR-93 축 키 · 사유 코드 → 문구(`entities/portfolio/model/position.ts`). 남은 것 FR-80~83 거래 시트. 루트 `requirements/specs/in-progress/F006-position-overview-slice.md`
- **2026-11-18**: **F006 대화 2단계**(`feat/f006-coach-conversation-s2`) — FR-5 카드 한 번에 · FR-20 역순 커서 위로 · FR-21 맨 아래를 보던 사람만 따라감 + "새 답 보기"(문턱 80px). 내가 보낸 질문은 늘 따라간다. FR-4(토큰 버퍼)는 문장 단위라 해당 없음. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md` 2단계
- **2026-11-18**: **묻기 · 답 받기 흐름** — POST → 같은 답 id 로 EventSource · 문장을 마지막 말풍선에만 · 재연결 3회 넘으면 끊고 "다시 받기"(질문 다시 안 보냄) · "연결 중". FR-2 · 3 · 10 · 13~15 · 24 · 26 · 60. 루트 `requirements/specs/in-progress/F006-coach-conversation-slice.md`
- **2026-10-29**: 전수 조사 — 현재와 다른 서술 정정(머리 블록). 본문은 당시 기록으로 둠
- **2026-09-21**: ADR-002 머리 배너. 개정: FR-32(블록 순서 D6) · FR-36(세금 툴팁 삭제). 추가: FR-70~72(세그먼트 D7 · 벨 D5) · FR-80~87(거래 시트 B14) · FR-90~93(포지션 B13) · FR-100~103(알림 D5 · B19) · FR-110~113(설정 D9 · B16) · FR-120~122(온보딩 B12). 근거: `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` · `ADR-002`
