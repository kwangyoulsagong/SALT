---
id: FE-REQ-057
feature: F013
area: frontend
kind: UI
title: "가계부 > 3초 입력 · 붙여넣기 · 봉투 · 착지 · 목표 시계 UI 정의"
priority: high
labels: [UI 정의, 가계부]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-013-household-budget.md
---

## Summary

가계부 zone(`apps/web-household` + `domain-household`)의 이번 달 · 지출 적기 · 붙여넣기 · 예산 · 월 화면 · 재미 요소를 정의한다.

웹은 붙여넣기 · 월 화면 · 예산 편집이 강하고, 빠른 입력의 주 무대는 휴대폰(F019 `/m` · `ADR-012`)이다.

---

## Layout Explanation

### 이번 달 (FR-1)

| 항목 | 내용 |
|---|---|
| 경로 | `/household` |
| 구성 | 쓴 돈 · 정확/대략 · 남은 돈 · 하루 가용 · 착지 구간 · 봉투 · 쓴 내역 · 지우기 · 최근 지출 |
| 첫 숫자 | 서버 렌더 |
| 머리 링크 | 챌린지 · 이야기 카드 등 글자 링크 |

### 지출 적기 (FR-2)

| 항목 | 내용 |
|---|---|
| 경로 | `/household/new` |
| 순서 | 금액 먼저(숫자 입력 포커스) · 최근 쓴 곳 칩(가맹점 + 분류) · 분류 칩 12 · 분류 제안 확인 · 한 줄 입력(서버 읽기 → 확인) |
| 탭 수 | 3탭 이내(금액 → 칩 → 저장) |

### 붙여넣기 (FR-3)

| 항목 | 내용 |
|---|---|
| 흐름 | 여러 문자 → 후보 목록(체크 · 분류 고치기) → 한 번에 저장 |
| 원문 | 컴포넌트 상태에서만. 읽기 누르면 즉시 비움. 로컬 저장 0 · 파싱 결과 캐시 0 |

### 반복 템플릿 · 대략 합계 (FR-4)

| 항목 | 내용 |
|---|---|
| 확인 카드 | `이번 달에도 나갔나요?` — 서버 `stage=ask` 만 · 금액 고쳐 확인 · `이번 달은 안 나가요` + 예정 한 줄 |
| 템플릿 화면 | `/household/templates` — 만들기 · 고치기 · 그만 적기 · 상한은 서버 `limit` |
| 대략 합계 | `대략` 라벨 |

### 목표 시계 (FR-5)

| 상태 | 문구 |
|---|---|
| 늦어짐 | `결혼 목표가 N일 늦어져요` |
| 안 늦어짐 | `하루도 안 늦어져요` |
| `pending` | `계산 중` 뒤 한 번 다시 묻는다 |

### 예산 · 봉투 (FR-6)

| 항목 | 내용 |
|---|---|
| 방식 | 예산 방식 고르기(50/30/20 · 소득만 보냄) · 봉투 편집 |
| 초과 | 회색 음수 — 같은 색 · −글자만. 빨강 · 경고 아이콘 · 팝업 0 |
| 통장 쪼개기 | 방식 셋 · 소득 + 통장 셋 칸(소득 · 생활비 · 저축 · 비상금) · 저장한 예산이 같은 방식이면 서버 `salaryShare` 한 줄 |
| 봉투 이름 | `급여 통장(고정비)` · `생활비 통장` |

### 월 화면 (FR-7)

| 항목 | 내용 |
|---|---|
| 경로 | `/household/month/[ym]` |
| 구성 | 착지 구간 + 지난달 적중 · 월 마감 리뷰 3문항 · 할부 띠 · 리볼빙 띠 · 공제 계기판(`추정` · 기준 연도) |
| 착지 상자 | `이 구간이 맞은 기록` 한 줄(서버 집계) 또는 이유 |
| 마감 리뷰 | 문항은 서버 값. 닫은 달은 같은 칸으로 답 고치기 |
| 리볼빙 띠 | 이 달 추정 청구 · 원금 몫 · 수수료 · 그 뒤 잔액 · 6개월 · 지난 명세서 한 줄 · 가정 문장. 명세서가 없으면 `리볼빙 명세서 적기` 한 줄(셰브론) |
| 리볼빙 적기 | `/household/revolving` — 칸 범위 · 안내는 서버 값 · 거절 코드를 한 줄로 · 입력 남음. 명세서 카드(6개월 표 · 수수료 합 · 남는 잔액 · 새 명세서 · `다 갚았어요` · `해지했어요`) · 끝낸 묶음 |
| 이름 없는 명세서 | `리볼빙 · {달} 명세서 {잔액}` |

### 감정 · 거울 · 사람 장부 · 노동시간 (FR-8)

| 항목 | 내용 |
|---|---|
| 감정 | 바로 적기에 `그때 기분(선택)` 칩(키는 서버 `emotions`) + 산 직후 만족 1~5 · `어제 단 기분, 지금은 어때요?` 카드 · 내역 줄 기분 낱말 |
| 만족도 거울 | 기분별 만족(점수별 건수 막대 — 색 하나 · 평균 0) |
| 노동시간 | 예산 화면 `근무 시간으로 보기`(시급 · 월급 · 월 근무 시간, 끄고 켬) · `이번 지출 = 근무 N분` · 달 합 · 내역 줄. 분 → `N시간 M분` 글자만 |
| 사람 장부 | `/household/people` — 준 돈 · 받은 돈 · 이름 · 금액 · 어떤 일 칩 · 날 · 메모 · 이름은 장부에만 남는다는 한 줄 · 해(`?year=` · 이전 · 다음) · 한 사람(`?person=` · 모든 해) · 줄 고치기 · 지우기 · 해 경조사 봉투(준 돈 / 봉투 · 남은 금액 — 넘어도 같은 색) · 사람별 합(셰브론 링크). 차액 · "갚을 돈" 0 · 이름 뒤 조사 0 |

### 재미 (FR-9)

| 항목 | 내용 |
|---|---|
| 챌린지 | `/household/challenges` — 고르기(예시 = 서버 키 · 이름 칸 · 날짜 칸 둘, min · max 는 서버 `today` · `startMax`, 상한은 서버 `canStart`) · 카드(단계 배지 · 기간 · 한 날 수 · 아낀 돈 합 · 보탠 합) · `오늘 했어요`(서버 `todayMarkable` · `today`) · 아낀 돈 적기 · 지우기 · 목표에 보태기(목표만 고름, 금액은 안 보냄) · 그만두기(확인 창 0). 내가 고름 · 언제든 종료 · 실패 · 성공률 · 연속 0. 끝난 카드도 같은 색, 아래 묶음으로만 |
| 달력 스티커 | 안 쓴 날 달력(칸 상태 · 표시 가능 · 요일 자리는 서버) · 누르면 표시 · 지우기 · 연속 일수 0. 챌린지 한 날은 같은 회색 테두리 동그라미(모양으로만 가름) · 머리에 `챌린지 한 날 N일` |
| 이야기 카드 | `/household/story/[period]`(달 · 해) · 문장은 한 곳(화면 카드 = 공유 이미지) · `금액 보이기` 꺼진 채 시작 · 가린 금액은 `가린 금액` · 이미지로 공유(공유 시트 또는 저장 · 시트를 닫으면 문구 0) · 빈 기간은 카드만 · 볼 수 있는 날은 서버 `readyOn` · 가계부 머리 `이야기 카드` 링크 · 카드 아래 `이 달 가계부` · `올해 이야기 보기` |

### 저장 실패 (FR-10)

- 저장 실패 시 입력값을 그대로 두고 `저장 못 했어요`.

### 고정비 · 평소보다 큼 (FR-11)

| 항목 | 내용 |
|---|---|
| 고정비 후보 카드 | 이번 달 화면 착지 아래. `매달 나가는 돈 같아요` — 줄마다 가맹점 · 분류 · `N번 · 지난번 금액 · 다음은 날짜쯤` · 올랐으면 `앞 달 X원보다 Y원 올랐어요`(같은 색 · 경고 0) · `매달 적기로`(서버 칸 그대로 템플릿 — 확인하고 적기) · `아니에요`(숨김 → 한 줄 + 되돌리기) |
| 내역 줄 | 배지 `평소보다 큼` + `이 분류 보통 N원`(서버 `typicalAmount` 가 있을 때만) |

### 내 분류 (FR-12)

| 항목 | 내용 |
|---|---|
| 패널 | 예산 화면 `내 분류` — 만들기(이름 · 묶음) · 고치기 · 지우기(보관 — 지난 지출 이름은 남는다는 문장) · `n / 상한` |
| 쓰이는 곳 | 칩 · 봉투 칸에 보관 안 한 내 분류, 지출 · 할부 · 고정비 · 다음 날 묻기 · 템플릿 줄에 그 이름(월 화면은 서버 HTML 부터) |
| 칩 | 기본 12 를 바로 그리고 내 분류를 뒤에 |
| 지운 분류 | 봉투 칸 `(지운 분류)` 유지 · 지운 분류 고정비 후보는 그 줄에서 분류를 골라 매달 적기로 |
| 규칙 | 상한 · 이름 규칙은 서버 |

### 하지 않는 것

- 지난 지출에 기분을 붙이거나 바꾸는 화면은 `FE-REQ-060` 에서 다룬다(API 만 있다).
- 공제는 S2 content 뒤.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경: FEATURE-013 대응 — FR-1(FR-6 · 7) · FR-2(FR-1 · 2) · FR-3(FR-3) · FR-4(FR-4 · 5) · FR-5(FR-8) · FR-6(FR-6) · FR-7(FR-7 · 9 · 10 · 11) · FR-8(FR-13~15) · FR-9(FR-16 · 19~21) · FR-10(UX) · FR-11(FR-12) · FR-12(FR-6). 계약 영향 BFF `BFF-REQ-048`
  - 구현: `packages/domain-household`(entities `household` · features `record-expense` · `edit-budget` · pages `household` · `new-expense` · `budget`) · `apps/web-household` 는 re-export 만 · `APP_TABS` 가계부 `readyBy: null`(`FE-REQ-054`). 첫 숫자 서버 렌더(쿠키 — `FE-REQ-013` FR-80 1단계)
  - 구현: F4a 슬라이스 `requirements/specs/done/MONEY-S1-household-entry-slice.md`. FR-2 금액 칸 자동 포커스 · `inputMode numeric`. 이야기 카드 `/household/story/[period]` 는 형식 · 미래면 404 · 첫 카드는 서버가 쿠키로(내 분류 이름은 받은 표로). 정정 슬라이스 `MONEY-S1g-household-story-slice.md`(이야기 카드만 닫음). 페이지 슬라이스 이름 `challenges` · `revolving` · `people` · `story`
  - 구현: FR-3 파싱 결과 캐시 `gcTime 0`. 실측: 저장소에 원문 조각 0
  - 구현: F4a 정정 — FR-6 예산 방식 50/30/20(소득만 보냄). 탭 · 번들(Next 표): `/household` 148 → 149 · `/household/new` 131 · `/household/budget` 127 kB · 공용 102 kB
  - 구현: F4b(`requirements/specs/done/MONEY-S1b-household-month-slice.md`) FR-4 `features/manage-recurring` · `pages/recurring` · FR-7 `features/close-month` · `entities/household` `InstallmentBand`. 분류 칩은 `entities/household` 로(`a4b3936b`). 번들 `/household` 149 → 157 → 158(`d91cb8db` 뒤) · `/household/templates` 131 kB · 공용 103 kB
  - 구현: F4c(`requirements/specs/done/MONEY-S1c-household-mirror-slice.md`) 감정 `EmotionChips` · `FeltScale` · `FeelingMirror` · `answer-feeling` · 노동시간 `set-work-hours` · `formatWorkMinutes` · 달력 `NoSpendCalendar` · `mark-no-spend`
  - 구현: F4d(`requirements/specs/done/MONEY-S1d-household-challenge-slice.md`) `ChallengeHead` · `start-challenge` · `track-challenge` · `pages/challenges`. 번들 `/household/challenges` 153 kB · `/household` 160 → 161 kB · 공용 102 kB
  - 구현: F4e(`requirements/specs/done/MONEY-S1e-household-fixed-cost-slice.md`) `FixedCostHead` · `find-fixed-cost` · `ExpenseList`. 새 동작이 지난 결과 · 실패 줄을 지운다. 가맹점 이름에 조사 0. 번들 `/household` 161 → 162 kB · 공용 103 kB
  - 구현: F4f(`requirements/specs/done/MONEY-S1f-household-categories-accounts-slice.md`) `manage-categories` · `CategoryNames` · `CategoryChips` · `useCategoryLabel` 한 곳(월 화면은 `CategoryNamesProvider` 에 `month.categories`, 다른 화면은 분류 표 조회 하나) · `EnvelopeList`(`ACCOUNT_LABEL`) · 409 · 400 코드 → 문장. 번들 `/household` 162 → 163 kB · `/household/budget` 134 kB · 공용 103 kB
  - 구현: F4g(`requirements/specs/done/MONEY-S1g-household-story-slice.md`) `StoryCard` · `storyText` · `useHouseholdStory` · `share-story` · `pages/story` · 시트를 못 열어도 저장 `eb9dc877`
  - 구현: F4h(`requirements/specs/done/MONEY-S1h-household-revolving-people-slice.md`) `RevolvingBand` · `ledger.ts` · `manage-revolving` · `pages/revolving` · `record-gift` · `set-occasion-envelope` · `pages/people` · 지우기 버튼 이름에 대상(`57121a0c`). 번들 `/household` 164 → 165 kB · `/household/revolving` 154 kB · `/household/people` 156 kB · 공용 103 kB
  - 구현: 수용 기준 — 한 건 입력 3탭 이내(실측 기록) · 예산 초과 화면에 경고 색 · 팝업 0 · 붙여넣기 원문이 localStorage · 로그 · 에러 리포트 0 · 연속 일수 표시 0 · 챌린지 실패 표시 0(달력 S1c — 연속 일수 칸 · 문구 0 을 서버 · 실화면으로 확인, 챌린지 S1d — 카드에 실패 · 성공률 · 연속 칸 0(응답 낱말 테스트) · 끝난 카드도 같은 색)
  - 정정: 사람 장부 · 이야기 카드는 S1d → S1e → S1f → S1g 로 미뤄졌다가(S1e 는 고정비 · 이상치만, S1f 는 내 분류 · 통장 쪼개기) 이야기 카드는 S1g, 사람 장부 · 리볼빙은 S1h 에서 닫았다. 빠른 입력의 주 무대는 ~~`RN-REQ-034`~~ → F019 `/m` · `ADR-012`. F4a 번들 `/household` ~~148~~ 149(리뷰 반영 뒤)
  - 확인: 2026-11-04 ~ 11-05 슬라이스마다 실화면(임시 사용자) · 4폭 × 3 ~ 4화면 넘침 0 · 웹뷰 390 · 콘솔 0 · `route` 로 로딩 · 실패
- **2026-11-20**: 걸침 — `FE-REQ-076` 2단계(하위 화면 · 팁 카드 판): 가계부 하위 화면 7(지출 적기 · 예산 · 매달 · 챌린지 · 이야기 · 리볼빙 · 사람 장부) 카드 판 — 기능 폼 상자 10을 공용 `formBox` 로 모음(휴대폰 값 그대로) · 지출 적기 사이드 빈 목록 한 줄. 데이터 · 동작 그대로
- **2026-11-20**: 걸침 — `FE-REQ-076` 1단계(데스크톱 카드 판): `/household` 카드 판 · 금액 카드 · 지출 행 판 40 · 묶음 카드 모서리 20 — 데이터 · 동작 그대로
- **2026-11-20**: 하위 화면 같은 틀(사용자 "안한거 ㄱㄱ") — 매달 나가는 돈 · 챌린지 · 사람 장부 · 리볼빙 · 이야기 카드 머리를 `PageFrame` + `BackNav`(가계부 › 이름)로 · 매달 나가는 돈 · 챌린지 · 리볼빙 본문을 목록 \| 입력 카드 2단(`@repo/web-shared/ui/surface.css` `toolGrid` — 1280 이상 나란히, 좁으면 입력이 위) · 빈 목록은 안내 상자 · 매달 나가는 돈 행에 분류 아이콘 · 지출 적기 옆 "이번 달 지금까지"(쓴 돈 · 날마다 막대 · 분류별, 같은 조회 키) · 예산 칸 옆 분류별로 쓴 돈 · 이야기 카드 공개 전 = 안내 \| 예시 카드 · 목표 만들기 = 입력 \| 계산 결과 2단 + 같은 머리. 앱 웹뷰 390 확인(넘침 0)
- **2026-11-20**: `FE-REQ-060` FR-15 가계부 재배치(`feat/fe-req-048-home-card-preview`)가 이 REQ 파일을 걸침 — 가계부 문구 · 분류 선 아이콘 · 날마다 막대 · 쓴 내역 목록/달력 전환(`?view=calendar`) · 빈 달 시작 카드. 기능 · 서버 계약 변경 0. 루트 `requirements/specs/in-progress/F000-home-dashboard-slice.md`
- **2026-11-20**: `FE-REQ-060` 3단계 금융 팁(`feat/fe-req-060-s3-tips`, 루트 `requirements/specs/in-progress/MONEY-desktop-tips-slice.md`) — 예산 · 지출 적기 서버 페이지의 `PageFrame` · `BackNav` import 를 `@repo/web-shared/ui/frame` 으로 — 첫 로드 지출 적기 164 → 137 · 예산 162 → 157 kB(같은 원인: 서버 페이지가 `ui` 배럴을 값으로 읽어 클라이언트 모듈이 전부 실림). 동작 변경 0
- **2026-11-19**: `FE-REQ-060` 1단계가 가계부 화면을 데스크톱 틀로 — 한 달 화면(요약 띠 · 날짜 묶음 · 달력 고르기 · 사이드) · 예산 봉투 행 · 지출 적기 틀. 안 쓴 날 표시는 달력 칸 누름 → 고른 날 칸 버튼(`MarkNoSpendButton`). 옛 `MonthTotals` · `EnvelopeList` · `ExpenseList` · `NoSpendCalendar` · `MarkableCalendar` 삭제(소비처 0). 기능 · 서버 계약 변경 0
- **2026-11-18**: F006 알림 화면(`feat/f006-alerts-screen`) — 파일만 걸침 — `CATEGORY_LABEL` 이 `@repo/core/labels` `HOUSEHOLD_CATEGORY_LABEL` 을 가리킨다(글자 같음). 루트 `requirements/specs/in-progress/F006-alerts-screen-slice.md`
- **2026-11-18**: FR-7 이어서(O4) — 착지 상자에 "이 구간이 맞은 기록" 한 줄(서버 집계) 또는 이유. 실화면 중 찾은 결함 고침: 머리 링크 여섯이 앱 웹뷰 390 에서 145px 넘침 → 줄바꿈. 루트 `requirements/specs/in-progress/MONEY-O4-personal-projection-scoring-slice.md`
- **2026-11-13**: 서버 S3d 짝(루트 `requirements/specs/done/MONEY-S3d-identity-classify-usage-slice.md`) — `ops/salt.sh` 웹 zone 줄에 `web-tips` 3005(가계부 줄은 그대로)
- **2026-11-05**: 금융 팁 S2a(`MONEY-S2a-tips-content`, 루트 `requirements/specs/done/MONEY-S2a-tips-content-slice.md`) — 이 REQ 에 걸린 몫: 가계부 `/household` 머리 설명 아래 때맞춘 팁 칸 0~1장(`TimelyTip` context=household — 달 트리거)
- **2026-11-05**: `57121a0c` — F4h 확인 단계: 사람 장부 줄 버튼 이름에 대상(접근성 트리로 발견). UI 고치기 · 지우기 · 봉투 지우기 · 새 명세서 · 서버 HTML 띠 · 접근성 트리 실화면
- **2026-11-05**: F4h — FR-7 리볼빙 띠 · FR-8 사람 장부 done(`38ed6518`). 실화면(임시 사용자) 4폭 × 4화면 넘침 0 · 웹뷰 390 · 페이지 오류 0 · 폼으로 적기 · 끝내기 · 거절 문장 · route 로 느림 · 500 · 저장 실패 입력 남음. 확인 중 결함 2 고침(이름 없는 명세서 순번 이름이 화면마다 갈림 · 이름 뒤 조사) — 남은 FR-7 공제(S2)
- **2026-11-05**: `eb9dc877` — F4g 확인 단계: 공유 시트 거절(`NotAllowedError`) · 실패면 저장으로 넘어간다("공유하지 못했어요" 문장 지움) · 저장 주소는 다음 틱에 푼다. 실화면 공유 넷 다시
- **2026-11-05**: F4g — FR-9 이야기 카드 done(`1c46db88`). 실화면(임시 사용자) 서버 HTML 카드 · 가림 기본 · 켜면 금액 · 이미지 저장 둘 · 공유 시트 셋(흉내) · 4폭 × 4화면 넘침 0 · 웹뷰 390 · route 로딩 · 500 · 빈 기간. 확인 중 결함 4 고침(같은 이름 영역 · 이번 달 링크 · 빈 기간 버튼 · 공유 실패 문장)
- **2026-11-05**: `65cc66ad` — 지운 분류 봉투 칸 "(지운 분류)" 유지(비우면 빠짐) · 지운 분류 고정비 후보는 그 줄에서 분류를 골라 매달 적기로(고르기 전 버튼 꺼짐). 사용자 "베스트케이스로" — 실화면 확인
- **2026-11-05**: `6b1aa765` — F4f 확인 단계: 소득 초과 거절이 까닭 없이 "저장 못 했어요"(코드 읽기로 발견) → 까닭 문장 · 지우기 실패 문장 · "내 분류" 영역 이름 이중(접근성 트리). route 로 로딩 · 실패 다섯 가지 · 보관한 분류 템플릿 고치기 실화면
- **2026-11-05**: F4f — FR-12 신설 · done · FR-6 통장 쪼개기(`3269eef3`). 실화면(임시 사용자) SSR 이름 · 칩 · 봉투 · 같은 이름 409 문장 · 만들기 · 고치기 · 지우기 · 급여 몫 갱신 · 4폭 × 3화면 넘침 0 · 웹뷰 390. 내 분류 패널 폭을 편집기와 같은 640 으로
- **2026-11-04**: F4e — FR-11 신설 · done(`b1d14ed6`). 실화면(임시 사용자) 후보 2 · 숨기기 · 되돌리기 · 매달 적기로 → 템플릿 화면 · 평소보다 큼 줄 · 4폭 넘침 0 · 웹뷰 390 · route 로 실패 → 다른 성공에 지워짐
- **2026-11-04**: `dc476f8d` — 챌린지 카드 실패 줄이 다음 동작이 성공해도 남던 결함(실패 상태인 동작 아무거나를 골랐다) → 새 동작 시작 때 다른 동작 실패를 지움. route 로 고치기 전 · 뒤 둘 다 확인
- **2026-11-04**: F4d — FR-9 챌린지 · 챌린지 스티커 done(`23d44bb6`). 실화면(임시 사용자 둘) 고르기 → 오늘 했어요 → 아낀 돈 → 보태기 → 그만두기 · 달력 동그라미 · 4폭 × 2화면 넘침 0 · 웹뷰 390 · 접근성 트리 · route 로 로딩 · 실패 5가지
- **2026-11-04**: `841e1b65` — 안 쓴 날 달력 · 기분별 만족이 화면 읽기에 안 읽히던 결함(grid 에 row 없음 · `aria-label` 만) → 목록 항목 + 숨긴 글자. 접근성 트리로 확인
- **2026-11-04**: F4c — FR-8(감정 · 거울 · 노동시간) · FR-9(무지출 달력) done(`f0c8793d`). 실화면(임시 사용자) 묻기 → 답 · 안 쓴 날 표시 · 기분 칩 저장 → 근무 30분 · 4폭 × 3화면 넘침 0 · 웹뷰 390 · 콘솔 0 · route 로 로딩 · 실패
- **2026-11-04**: `d91cb8db` — 화면을 연 채 다시 받아온 새 확인 항목의 금액 칸이 비어 "나갔어요"가 눌리지 않던 결함(Playwright 재현) → 보이는 항목마다 서버 금액으로 채우는 한 길(`fillIfEmpty`) · 처음 값도 같은 서식. 번들 `/household` 158 kB
- **2026-11-04**: F4b — FR-4 · FR-7(리뷰 · 할부) done(`a4b3936b` · `d31bff89`). 실화면(임시 사용자) 확인 카드 · 금액 고친 확인 · 템플릿 셋 · 지난 달 닫기 · 4폭 × 3화면 넘침 0 · 콘솔 0
- **2026-11-04**: `acbdf825` — 예산 화면이 저장해 둔 50/30/20 의 모으기 몫을 다시 열면 안 보이던 결함. 소유자 QA 행 닫음(소유자 전용 칸 없음 · 임시 사용자 실화면)
- **2026-11-04**: 리뷰 반영 `b147221e` — 목표 시계 다시 묻기 실패 시 "계산 중" 멈춤 → 줄 지움(Playwright route 로 성공 · 실패 둘 다 실측) · 엔티티 슬라이스 `expense` → `household`(서버 컨텍스트와 같은 이름) · 번들 `/household` 149 kB
- **2026-11-04**: F4a — in-progress(`df45ae7d`). FR-1~3 · 5 · 6 · 10 done · 4 · 7 일부. 수용 기준 4/4
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 이 REQ 에 걸린 몫(`FE-REQ-054`) — 가계부 탭은 `APP_TABS` `readyBy: "FE-REQ-057"`(비활성). 첫 화면이 생기면 `readyBy: null` · zone 레이아웃에 `AppShell` + `VIEW_TRANSITION_CSS` · 설정을 vanilla-extract 로
- **2026-10-30**: 신규(to-do)
