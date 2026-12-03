---
id: FE-REQ-058
feature: F014
area: frontend
kind: UI
title: "금융 팁 > 공개 글 · 퀴즈 · 때맞춘 팁 카드 UI 정의"
priority: medium
labels: [UI 정의, 금융 팁]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-014-money-tips.md
---

## Summary

금융 팁 zone(`apps/web-tips` + `domain-tips`)의 공개 목록 · 글 · 퀴즈 · 카드 모음과 각 도메인이 쓰는 때맞춘 팁 카드를 정의한다.

유일한 공개 zone 이다. 검색으로 들어오므로 **휴대폰 폭 레이아웃이 필수**라 768 미만 안내(`FE-REQ-043`)에서 뺀다. **법무 확인 전 robots 차단 · 공개 플래그 꺼짐**.

---

## Layout Explanation

### 목록 · 글 (FR-1)

| 항목 | 내용 |
|---|---|
| 경로 | `/tips` 목록 · `/tips/[slug]` 글 |
| 메타 | 출처 · 기준 연도 · 작성일 · 검수일 · 유효기한 다섯 칸을 항상 표시 |
| 목록 | `맞힌 카드 모음` 줄 |
| 글 날짜 | 이력 · 모은 날은 한국 날짜 |

### 확인 필요 (FR-2)

| 항목 | 내용 |
|---|---|
| 대상 | `needs_check` 글 |
| 띠 | 경고 + 제목 글자의 `확인 필요` 띠 |
| 목록 | 배지 |
| 색인 | 글 `noindex` |

### 내 숫자로 다시 읽기 (FR-3)

| 항목 | 내용 |
|---|---|
| 노출 | 로그인한 사람에게만 |
| 숫자 | 계산은 서버. 서버 HTML 에 개인 숫자는 없다 |
| 실패 | 글의 일반 예시 그대로 |
| 로그아웃 · 만료 세션 | 안내 한 줄 |
| 머리 문구 | 숫자가 있을 때만 |

### 제도 변경 diff (FR-4)

| 항목 | 내용 |
|---|---|
| 목록 | `바뀐 것` 이력 목록 |
| 줄 diff | 이력 줄 아래 바뀐 줄 — `<del>`(취소선 · 2단 회색) / `<ins>`(옅은 면) + 앞 글자 − · + + 읽기 프로그램 문구 |
| 색 | 빨강 · 초록 0(오름 · 내림 뜻) |
| 비교 | 서버 |

### 30초 맞히기 · 카드 모음 (FR-5)

| 항목 | 내용 |
|---|---|
| 위치 | 글 위(메타 아래 · 본문 위) `읽기 전에 맞혀 보기` |
| 보기 | 버튼(높이 44) → 서버 채점 → 맞음/정답 · 풀이 |
| 로그인 | `카드에 담았어요`(처음 한 번) / `이미 모은 카드예요`. 아니면 `로그인하면 … 모을 수 있어요` |
| 다시 풀기 | 있다 |
| 금지 | 시간 제한 · 점수 · 연속 0 |
| 카드 모음 | `/tips/cards`(개인 · 늘 noindex) — `N문제 중 M장` · 카드(글 제목 · 문제 · 정답 · 풀이 · 모은 날 · 글 보기 셰브론) |
| 카드 모음 상태 | 로그아웃 · 실패 · 늦음 · 공개 전 각각 한 줄 |

### 때맞춘 팁 카드 (FR-6)

| 항목 | 내용 |
|---|---|
| 컴포넌트 | `@repo/ui` 때맞춘 팁 카드 — 각 도메인 zone 이 쓰는 공용(닫기 · 공식 링크) |
| 자리 | 저축 `/goals` · 가계부 `/household` 요약 띠 아래. 홈은 홈 카드 묶음 때 |

### 휴대폰 폭 (FR-7)

| 항목 | 내용 |
|---|---|
| 레이아웃 | 휴대폰 폭. 360 · 390(웹뷰) · 1280 가로 넘침 0 |
| 껍데기 | 공개 zone `PublicShell`(앱 내비 · 검색칸 없음 · 768 미만 안내 · prerender 없음) |
| 데스크톱 | 1024 이상 본문 패널 · 목록 행 · 사이드(모아 보기 · 내게 맞춘 팁) · 글 단 720 · 회색 상자 → 정보 상자 · 글자 15 · 16 → 단 안 · 카드 모음 상태 한 줄 + 재시도 1회 |
| 성능 | LCP 2.5s(모바일 측정) |
| 안내 제외 | 768 미만 안내 제외 목록에 `web-tips` |

### 렌더 소스 (FR-8)

- 원문은 레포 파일 1안 — 서버가 주인이고 렌더 소스는 BFF 구조 응답이다(HTML 0). MDX 는 쓰지 않는다.

### 공개 · 색인

| 항목 | 내용 |
|---|---|
| 색인 | 레이아웃 기본 noindex. 페이지가 서버 공개 플래그로 켠다(프론트 상수 0) |
| 글 요청 | 목록이 공개 · slug 있을 때만 부른다 |
| 개인 데이터 | 공개 페이지에 사용자 데이터 0 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경: FEATURE-014 대응 — FR-1(FR-1) · FR-2(FR-2) · FR-3(FR-6) · FR-4(FR-7) · FR-5(FR-8) · FR-6(FR-4) · FR-7(NFR) · FR-8(Open Question). 계약 영향 BFF `BFF-REQ-049`
  - 구현: FR-1 `packages/domain-tips`(`entities/tip` · `pages/tips` · `pages/tip-detail`) · `apps/web-tips/app/tips/**` · ISR 60초 · 서버 컴포넌트. 메타 하나 없는 글은 서버 빌드(`./gradlew check` `CatalogSpec`)가 실패
  - 구현: FR-2 `NeedsCheckBand` · `tipMetadata`
  - 구현: FR-3 `features/read-my-numbers`(지연 로딩 잎 — 글 첫 로드 115 → 121 → 117 kB). ~~서버 렌더~~ → 계산은 서버 · 칸은 로그인한 사람에게만 부르는 클라이언트 잎(ISR 글 HTML 은 사람마다 같아야 한다). 내 숫자 · 고정비 증가(주거) 닫힘(S2d, `MONEY-S2d-tips-my-numbers`). 나머지 트리거는 원천 · 글이 생길 때
  - 구현: FR-4 `RevisionList` · `tip.css.ts`
  - 구현: FR-5 `features/answer-quiz` · `pages/quiz-cards` · `ROUTES.tipCards`. 결과 `role=status` · 정답 · 고른 보기는 글자 표지까지. "30초"는 문제 길이 목표 — 재촉하지 않는다(FEATURE-014)
  - 구현: FR-6 `@repo/ui/timely-tip-card` · `TimelyTipCard` + 칸 연결 `@repo/web-shared/ui` `TimelyTip`(조회 · 닫기 · 그리기)
  - 구현: FR-7 `@repo/web-shared/layout` `PublicShell`. LCP 는 미측정
  - 구현: FR-8 `SRV-REQ-047` FR-1
  - 구현: 색인 `publicTipsApi` · `tipsMetadata`(Next 데이터 캐시가 404 로 앞선 200 을 안 덮는다 — 실화면)
  - 구현: 날짜 정정 — 시각은 `formatTipDate` 로 한국 날짜(UTC 앞 열 글자라 0~9시가 하루 앞)
  - 구현: 번들 — 브라우저 요청은 엔티티 배럴 밖(feature · page `api/`): 배럴에 두니 공개 서버 페이지 `/tips` 가 143 → 147 kB, 옮긴 뒤 144. `entities/tip/model/queryKeys.ts`
  - 구현: 수용 기준 — 메타 하나 없는 글 빌드 실패 · 360px 폭 레이아웃 깨짐 0(360 · 390 · 1280 `scrollWidth - innerWidth` = 0) · LCP 측정 기록은 운영 빌드 측정 전(체크리스트 미검증 표) · 공개 페이지에 사용자 데이터 0(토큰 없는 fetch · BFF 가 서버 필드만) · 법무 확인 전 robots `noindex` 전역(레이아웃 기본 noindex · 플래그 꺼짐 실화면 `noindex, nofollow` · 글 404)
  - 확인: S2b 슬라이스 `requirements/specs/done/MONEY-S2b-tips-quiz-diff-slice.md`. 키보드(Tab · Enter · 2px 테두리) · Swagger 경로 8 · `test:layer-check` · zone 5 빌드
- **2026-11-26**: 걸침 — `FE-REQ-062`(`feat/fe-req-062-interaction-motion`): 공개 껍데기 본문 `main` 을 `RouteMain` 으로(같은 zone 안 이동 투명도)
- **2026-11-20**: 걸침 — `FE-REQ-076` 2단계(하위 화면 · 팁 카드 판): 금융 팁 목록 · 글 · 맞힌 카드 카드 판 — 목록 카드 · 글 카드(뒤로 · 제목 · 요약은 판 위) · 메타 · 맞혀 보기 · 내 숫자 상자는 `formBox`. 공개 플래그 · 데이터 그대로
- **2026-11-20**: 로컬 셸 포트 3000 → 3100(사용자 "3000번 회사거 해야해서", 주인 `OPS-002`) — 이 REQ 파일에 박힌 3000 만 3100 으로(레지스트리 셸 `devPort` · BFF `WEB_ORIGINS` 기본값 `localhost:3100,127.0.0.1:3100` · 측정 안내 주소 · zone 이름 표 주석). 동작 변경은 포트뿐
- **2026-11-20**: `FE-REQ-060` 3단계 금융 팁(`feat/fe-req-060-s3-tips`, 루트 `requirements/specs/in-progress/MONEY-desktop-tips-slice.md`) — 금융 팁 세 화면이 데스크톱 틀로(`FE-REQ-060` FR-10) — `PublicShell` 1024 이상 본문 패널 · 목록 행 · 사이드(모아 보기 · 내게 맞춘 팁) · 글 단 720 · 회색 상자 → 정보 상자 · 글자 15 · 16 → 단 안 · 카드 모음 상태 한 줄 + 재시도 1회. 공개 · ISR · noindex · 개인 데이터 0 그대로
- **2026-11-19**: `FE-REQ-060` 2단계 저축(파일만 걸침) — 저축 목록의 때맞춘 팁 칸(`TimelyTip` Savings) 자리를 요약 띠 아래로 옮김 — 동작 무변경. 루트 `requirements/specs/in-progress/MONEY-desktop-savings-slice.md`
- **2026-11-19**: `FE-REQ-060` 1단계 — 가계부 때맞춘 팁 칸 자리만 옮김(요약 띠 아래). 팁 계약 · 동작 변경 0
- **2026-11-19**: `FE-REQ-047` 데스크톱 틀(`feat/fe-req-047-desktop-shell`)이 이 REQ 파일을 걸침 — 팁 화면 글자 2단 하드코딩을 토큰(`colors.desk.text2`)으로 — 값 같음
- **2026-11-13**: 서버 S3d 짝(루트 `requirements/specs/done/MONEY-S3d-identity-classify-usage-slice.md`) — `ops/salt.sh` 에 금융 팁 zone `web-tips`(3005)가 **빠져 있었다** — 셸이 `/tips` 를 프록시하는데 아무도 띄우지 않았다(11-13 수동 기동 후 넣음)
- **2026-11-09**: FE-066 · 067(검색 모달 · 머리 내비 — 커밋 `334084aa`, 루트 `requirements/specs/in-progress/FE-066-067-search-header-slice.md`) — `PublicShell` 주석 — 공개 zone 은 앱 내비 · 검색칸 없음(변화 없음)
- **2026-11-05**: 금융 팁 S2d 확인 2회차 — 빈 사용자 머리 문구 결함 고침(숫자가 있을 때만) · `test:layer-check` · zone 5 빌드
- **2026-11-05**: 금융 팁 S2d — FR-3 done: `features/read-my-numbers`(지연 로딩 잎 — 글 첫 로드 115 → 121 → 117 kB) · 로그아웃 · 만료 세션 안내 한 줄 · 실패 = 글의 예시 그대로 · 서버 HTML 개인 숫자 0. 커밋 `c7508e54` · 레지스트리 features `read-my-numbers`
- **2026-11-05**: 금융 팁 S2b 확인 3회차 — 만료 세션 `/tips/cards` 는 로그아웃 안내("불러오지 못했어요" 아님) · `/tips` 에 "맞힌 카드 모음" 줄(모음으로 가는 길이 퀴즈 결과뿐이었다). `fd88af11`
- **2026-11-05**: 금융 팁 S2b 확인 2회차 — 결함: 공개 글에서 만료된 세션으로 퀴즈를 풀면 로그인으로 보냈다 → 공개 경로 판정 하나(`isPublicPath`, `/tips` 공개 · `cf93acb1`). 키보드(Tab · Enter · 2px 테두리) · Swagger 경로 8 확인
- **2026-11-05**: 금융 팁 S2b — FR-4 줄 diff done · FR-5 맞히기 · 카드 모음 done · 날짜 한국 날짜 정정. FR-3 은 S2d, LCP 는 공개 직전. 커밋 `d59efa9c` · 레지스트리 features `answer-quiz` · pages `quiz-cards`
- **2026-11-05**: 금융 팁 S2a — to-do → in-progress. FR-1 · 2 · 6 · 7 · 8 done, FR-4 첫 판, FR-3 · 5 S2b, LCP 미측정. 커밋 `5cc3b415` · `6f9cab4b` · `9e6973ae` · `5915638f` · 슬라이스 `tip` · 페이지 `tips` · `tip-detail` 레지스트리
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 이 REQ 에 걸린 몫(`FE-REQ-054`) — 금융 팁은 탭이 아니다. 화면이 생기면 zone 레이아웃에 `AppShell` + `VIEW_TRANSITION_CSS`(공개 화면이라 로그아웃이면 내비 · prerender 판단을 다시 본다 — 지금 공개 경로 목록은 `/` · `/login` · `/onboarding`)
- **2026-10-30**: 신규(to-do)
