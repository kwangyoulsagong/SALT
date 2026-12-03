---
id: FE-REQ-062
feature: F000 · F012 · F013 · F015
area: frontend
kind: UI
title: "화면 > 움직임 UI 정의 — 호버 · 눌림 · 등장 · 스켈레톤 · 숫자 · 차트 그리기를 전 화면 같은 값으로"
priority: medium
labels: [UI 정의, 화면 움직임]
created: 2026-11-04
revised: 2026-12-03
source: 사용자 "우리도 ○○처럼 애니메이션 넣어야돼"
---

## Summary

전 화면의 움직임 값을 정의한다. 목록 행 · 카드 · 탭 · 칩이 마우스와 데이터 도착에 반응하는 짧은 전환을 호버 · 눌림 · 등장 · 스켈레톤 · 숫자 · 막대 · 차트 · 탭 · 페이지 사이 열 가지로 나눠 같은 토큰 값으로 통일한다.

값은 전부 `@repo/tokens` `motion` 토큰이고 컴포넌트에 숫자를 쓰지 않는다. 움직이는 속성은 `transform` · `opacity` 뿐이다.

---

## Layout Explanation

### 호버 · 포커스 면 (FR-1)

| Property | Value |
|---|---|
| 대상 | 누를 수 있는 행 · 카드 · 타일 · 칩 · 탭 전부 |
| 배경 | `duration.hover` 0.2s |
| 글자색 | `duration.instant` |
| 금지 | `transition: all` — 바뀌는 속성만 적는다 |
| 포커스 링 | 지우지 않는다 |

### 눌림 (FR-2)

| Property | Value |
|---|---|
| 대상 | 버튼 · 칩 · 행 |
| 값 | `scale(.97)` · `instant` + `spring.snappy` |

### 등장 (FR-3)

| Property | Value |
|---|---|
| 대상 | 패널 · 카드 · 목록이 데이터와 함께 올 때 |
| 카드 · 패널 | `enterReveal` (8px 떠오름 · `slow`) |
| 목록 행 | 투명도 + 크기 .96 → 1 · `base` · `easing.enter` 한 번 |
| 차례 | 행당 20ms, 최대 8행까지만 (그 뒤는 같이) |
| 서버 HTML | 마지막 프레임 (`motion.md` §6) |

### 스켈레톤 반짝임 (FR-4)

| Property | Value |
|---|---|
| 대상 | 행 모양 스켈레톤 (`FE-REQ-060` FR-13) |
| 값 | 반짝임 한 줄 |
| 줄인 모션 | 반짝임 없이 옅은 면 |

### 숫자 (FR-5)

| 대상 | 표시 |
|---|---|
| 요약 띠 주인공 숫자 (가계부 쓴 돈 · 저축 모은 돈 · 홈 카드 값) | 값이 바뀔 때 `NumberText` 굴림 (`base`) |
| 가격 · 등락률 | 굴리지도 깜빡이지도 않는다 (사용자 결정 2026-09-30) |

### 막대 · 진척 · 봉투 · 착지 구간 (FR-6)

| Property | Value |
|---|---|
| 값 | `transform: scaleX()` (원점 왼쪽) — `width` 애니메이션 아님 |
| 처음 | 처음 그릴 때 0 → 값, `slow` 한 번 |

### 차트 선 그리기 (FR-7)

| Property | Value |
|---|---|
| 방향 | 왼쪽에서 오른쪽으로 한 번 |
| 길이 | `duration.scene` 0.9s · 곡선 `easing.standard` |
| 실시간 갱신 | 다시 그리지 않는다 |

### 탭 · 세그먼트 · 알약 탭 (FR-8)

| Property | Value |
|---|---|
| 선택 면 | 옮겨 갈 때 `transform` 으로 미끄러짐 · `base` |

### 페이지 사이 (FR-9)

| 대상 | 표시 |
|---|---|
| 같은 zone 안 이동 | 본문만 투명도 `base` |
| zone 사이 | 문서 간 전환 그대로 (`FE-REQ-054`) |

### 토큰 (FR-10)

값은 전부 `@repo/tokens` `motion` — 컴포넌트에 숫자 0. 새 토큰은 `motion.md` §3 표에 행을 먼저 둔다.

| 토큰 | 쓰는 곳 |
|---|---|
| `duration.hover` 0.2 | 호버 면 |
| `duration.instant` 0.12 | 글자색 · 눌림 |
| `duration.base` | 등장 · 숫자 · 탭 미끄러짐 |
| `duration.slow` | 카드 · 막대 |
| `duration.scene` 0.9s | 차트 |
| `duration.loop` | 스켈레톤 |
| `easing.standard` | 상태 전환 · 차트 |
| `staggerRow` | 목록 행 차례 |

### 하지 않는 것

- `width` · `height` · `box-shadow` 를 애니메이션하지 않는다. 우리는 그림자 카드가 없다.
- 한 화면에 동시에 움직이는 장면은 하나다. 무한 반복은 진행 중(로딩 · 실시간 점)에만 쓰고 줄인 모션을 존중한다.
- 수익 · 매매 결과를 축하하지 않고 판정 카드에 맥박을 넣지 않는다 (`motion.md` §8).
- 가격 깜빡임 · 숫자 굴림 0.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 배경: `FE-REQ-044`(done)는 상태 그래픽 · 장면 일러스트 · 누름/숫자/등장 컴포넌트를 만들었다. 빠진 것은 화면 전체의 손맛이었다. 2026-11-04 1440 측정: 가계부는 누를 수 있는 요소 25개 중 전환이 1개, 저축 11개 중 4개(그중 진척 막대는 `width` 애니메이션 — `motion.md` §5 금지), 투자는 230개가 `transition: all 0.1s`
  - 배경(기준 화면 전환 · 키프레임 실측 2026-11-04, 공개 홈 1440): 행 · 카드 · 버튼 호버 면 `background, box-shadow 0.2s ease` 224곳 → 새 토큰 `duration.hover` 0.2(결정 2026-11-04) · 글자색 호버 `color 0.1s ease` 106 → `duration.instant`(0.12) · 작은 컨트롤 `0.15s` 6 → `instant` · 투명도 `opacity 0.15~0.2s` 4 → `instant` · `base` · 펼침 · 미끄러짐 `transform 0.3s ease-out` 12 → `base` · 등장 `opacity 0 → 1` · `opacity .3 + scale(.96) → 1` → `enterReveal` 와 같은 뜻 · 스켈레톤 배경 위치 `150% → -50%` · 차트 · 지수 타일 `2000ms cubic-bezier(.25,.1,.25,1)` 6곳 한 번 · 실시간 점 `1500ms linear` 무한 4곳 · 로딩 원 회전 + `stroke-dashoffset` → `Spinner` 그대로
  - 배경(원문 표기 보존): 작은 컨트롤(칩 · 탭) `background-color / color 0.15s ease` · 투명도 `opacity 0.15~0.2s ease` · 펼침 `transform 0.3s ease-out` · `background 0.3s ease-out` · 일부 컴포넌트는 이미 `@repo/ui` 에 있다(FR-2) · 캔버스 클립 사각형은 `canvas.md`
  - 결정(2026-11-04): 호버 = 새 토큰 `duration.hover` 0.2s(사용자 "베스트 케이스") — 기준 값이 0.2 로 220곳 넘게 통일. `motion.md` §3 표에 "신설 예정" 행을 먼저 넣었다. 적용은 단계마다 그 화면에(D1~D4)
  - 정정(2026-11-26): FR-3 카드 · 패널 등장은 `enterReveal` 그대로(8px 떠오름 · `slow` — 측정 표가 "같은 뜻"으로 대응시킨 값, 휴대폰 `mobile-motion.md` §3 과 한 벌). 투명도 + .96 · `base` 는 목록 행에(행은 배경이라 더 짧고 작게). FR-6 "처음 보일 때" → "처음 그릴 때"(CSS 애니메이션 — 서버 HTML 도 끝 상태. 막대는 서버 컴포넌트 안이 많아 보임 관찰을 붙이면 잎마다 클라이언트가 된다 · 화면 밖 CSS 애니메이션은 칠하지 않는다). FR-7 길이는 기준 2000ms 가 아니라 `duration.scene` 0.9s(`motion.md` §4-1 "한 장면은 1초 안") · 곡선은 기준과 같은 `ease`(`easing.standard`). FR-1 · 2 · 3 은 화면마다 붙이지 않고 데스크톱 전역 `:where()` 한 곳(행을 그리는 자리 80곳 가까이 · 전환 없는 링크 372개 — 컴포넌트마다 붙이면 다음 화면에서 다시 빠진다). 휴대폰 `/m` 은 `MobileShell.css.ts` 그대로
  - 구현(2026-11-26 done, `feat/fe-req-062-interaction-motion`): FR-1 옛 `vars.transitions`(속성 없이 → `all`) 지움 · `HOVER_TRANSITION`(면 `hover` 0.2 · 글자색 `instant`) 한 벌 · 데스크톱 전역 `:where()` 바닥값(특이도 0 — 컴포넌트 값이 이긴다) — `@repo/ui/transition` · `@repo/web-shared/layout/globals.css`. FR-2 버튼(옛 아래로 1px · 안쪽 그림자) · 아이콘 버튼 · 목록 행 누름 0.97, 전역 버튼 · 접힘 머리 바닥값 — `@repo/ui/press`. FR-3 본문 목록 행 · 표 행 차례 등장(.96 · `base` · 20ms · 8행 넘으면 같이) 전역 한 곳 — `globals.css` · `enterRow`. FR-4 `Skeleton` `::after` 띠를 `transform` 으로(배경 위치 이동 0). FR-5 `RolledText`(포맷된 글자를 숫자로 나눠 굴리고 같은 모양으로) — `SummaryBand` · `MobileSummary` · 홈 카드. FR-6 `ProgressBar` 값 = `scaleX`(옛 `width` 전환) · 막대 열한 곳 처음 차오름(`growInX` · `growInY` — 크기는 값 그대로, `transform` 만) — `@repo/ui/enterReveal`. FR-7 `Sparkline` · `PreviewChart` = 바깥 `<svg>` `clip-path: inset()` 넓힘(안쪽 사각형 `scaleX` 는 레이아웃 70 → 248 이라 버림) · `TradingChart` = 기본 캔버스 오른쪽을 덜 지우며 rAF — `chartReveal` · `engine/reveal.ts`, 처음 한 번. FR-8 `FilterTabs` 세 변형 미끄러짐(`useSlidingIndicator`) · 시세 표 필터가 대기 분기에 갈아 끼워지던 것 고침 — `FilterTabs` · `RealtimeMarketTable`. FR-9 `RouteMain` — 경로가 바뀔 때만(첫 마운트 · `?tab=` 0) — `@repo/web-shared/layout`. FR-10 토큰 `duration.hover` · `loop` · `easing.standard` · `staggerRow` — `motion.md` §3 표 · 3-1 바닥 표 · 기계 검사 `motionBudget.test.ts`
  - 확인: 전환 있는 비율 44% → 100%(669 중 669 — 가계부 날마다 막대 4개는 `all: unset` 이 지워 따로 668 → 669) · `all` 180 → 0 · 레이아웃 속성 전환 2 → 0. 측정 · 실화면은 `checklists/FE-REQ-062.md`
  - 검증 계획: 화면마다 누를 수 있는 요소 중 전환 있는 비율(목표 100% · `transition: all` 0) · Performance 패널에서 호버 · 등장 때 Layout · Paint 0(transform/opacity 만) · 60fps · 줄인 모션에서 이동 · 크기 0 · 투명도만
- **2026-11-26**: 정정 — FR-1 · 2 · 3 은 화면마다 붙이지 않고 데스크톱 전역 `:where()` 한 곳(행을 그리는 자리 80곳 가까이 · 전환 없는 링크 372개 — 컴포넌트마다 붙이면 다음 화면에서 다시 빠진다). 휴대폰 `/m` 은 `MobileShell.css.ts` 그대로
- **2026-11-26**: 정정 — FR-7 길이는 기준 2000ms 가 아니라 `duration.scene` 0.9s(`motion.md` §4-1 "한 장면은 1초 안") · 곡선은 기준과 같은 `ease`(`easing.standard`)
- **2026-11-26**: 정정 — FR-6 "처음 보일 때" → **처음 그릴 때**(CSS 애니메이션 — 서버 HTML 도 끝 상태). 막대는 서버 컴포넌트 안이 많아 보임 관찰을 붙이면 잎마다 클라이언트가 된다 · 화면 밖 CSS 애니메이션은 칠하지 않는다
- **2026-11-26**: 정정 — **카드 · 패널 등장은 `enterReveal` 그대로**(8px 떠오름 · `slow` — 위 측정 표가 "같은 뜻"으로 대응시킨 값, 휴대폰 `mobile-motion.md` §3 과 한 벌). 투명도 + .96 · `base` 는 **목록 행**에(FR-3) — 행은 배경이라 더 짧고 작게
- **2026-11-26**: to-do → **done**(`feat/fe-req-062-interaction-motion`, 사용자 "다음 파이프라인" — §4-1 남은 칸 셋 중 고름). FR-1~10 위 결과 표. 측정 · 실화면은 `checklists/FE-REQ-062.md`
- **2026-11-04**: 결정 — 호버 토큰 `duration.hover` 0.2s 신설(사용자 "베스트 케이스"). 적용은 단계마다 그 화면에(D1~D4)
- **2026-11-04**: 신규(to-do) — 기준 공개 화면 전환 · 키프레임 실측, 우리 세 화면 전환 비율 실측
