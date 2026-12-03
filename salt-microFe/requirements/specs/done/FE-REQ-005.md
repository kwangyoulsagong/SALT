---
id: FE-REQ-005
title: "디자인 시스템 > @repo/ui 토큰 · 컴포넌트 구조 정의 — 증권 앱 수준 화면을 만들 수 있는 최소 셋"
priority: high
labels: [구조 정의, 디자인 시스템, design-system, tokens, component, a11y, ui]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`pm/storyboard/SALT-Storyboard.html` 에서 확정한 화면 27개(PC · 모바일 각각)를 구현하려면 필요한 `@repo/ui` 의 토큰 3종과 컴포넌트 20종을 정의한다. 범위는 `salt-microFe/packages/ui/**` 와 `salt-microFe/docs/design-system/**` 이다. `apps/**` 는 토큰 alias 가 유지되므로 바꾸지 않고, `bff/**` · `salt-server/**` 도 바꾸지 않는다.

핵심은 색을 바꾸는 것이 아니다. 브랜드 · 폰트 · 상승/하락 색은 그대로 유지하고(사용자 결정), 중립 스케일 값 정합 · 타입 스케일에 line-height 부여 · elevation · numeric 토큰 신설과, 화면 문법을 구성하는 레이아웃 프리미티브 컴포넌트를 더한다.

## Requirements

### 결정

#### 브랜드 색 유지 (D-1)

- 브랜드/액센트는 `#7949FF` 를 유지한다. 하락이 청색(`#1677EE`)이라 액센트를 청색으로 바꾸면 버튼 · 링크 · 선택 상태가 "하락"과 같은 색조가 되어 의미가 충돌한다. "같은 디자인"의 인상은 중립 스케일 · 타입 리듬 · 여백 · radius · 레이아웃 문법이 만든다.
- `brand.lighter`(`#E5DBFF`)는 선택 배경, `brand.light`(`#9B7FFF`)는 비활성 강조로 유지한다.
- AI/LLM 생성물(Gemini 해설 카드)은 브랜드 보라와 구분되도록 별도 accent(`special.purple` 이 아닌 신설 `ai` 그룹)를 쓴다.
- 제품 화면의 브랜드 색은 `#007AFF` 다(사용자 결정, `pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md` D10) — 앱 로컬 토큰(`apps/web/src/shared/ui/tokens.css.ts`). 이 REQ 의 디자인 시스템 토큰 `#7949FF` 는 바꾸지 않는다. 두 값의 공존은 의도된 상태다.

#### 중립 스케일 (D-2)

키 이름을 유지하고 값만 균등 명도로 바꾼다(비파괴). 앱 코드는 수정 없이 값만 바뀐다.

| 키 | 값 | 비고 |
|---|---|---|
| `neutral.50` | `#F9FAFB` | 거의 동일 |
| `neutral.100` | `#F2F4F6` | 배경과 통일 |
| `neutral.200` | `#E5E8EB` | 경계선 |
| `neutral.300` | `#D1D6DB` | 비활성 경계 |
| `neutral.400` | `#B0B8C1` | 회색 문자 |
| `neutral.500` | `#8B95A1` | 보조 문자 |
| `neutral.600` | `#6B7684` | 중간 단계 확보 |
| `neutral.700` | `#4E5968` | 중간 단계 확보 |
| `neutral.800` | `#333D4B` | 본문 강조 |
| `neutral.900` | `#191F28` | 동일 |

`text.tertiary` 는 `neutral.500`(`#8B95A1`)으로, `text.disabled` 는 `neutral.400`(`#B0B8C1`)으로 정렬한다.

#### 타입 스케일 (D-3)

`fontSizes` 는 유지하되(호환) size 와 line-height 를 짝지은 `typography` 토큰을 신설한다. 7단계 + 보조 1단계. `letterSpacings` 에 `-0.03em`(t1~t2용)을 추가한다.

| 토큰 | size | line-height | 용도 |
|---|---|---|---|
| `typography.t1` | `30px` | `40px` | 총자산 · 현재가 (화면당 1개) |
| `typography.t2` | `26px` | `35px` | 큰 금액 |
| `typography.t3` | `22px` | `31px` | 섹션 대표 숫자 |
| `typography.t4` | `20px` | `29px` | 화면 제목 |
| `typography.t5` | `17px` | `25.5px` | 그룹 제목 · 강조 본문 |
| `typography.t6` | `15px` | `22.5px` | 리스트 행 본문 |
| `typography.t7` | `13px` | `19.5px` | 보조 문자 |
| `typography.t8` | `11px` | `16.5px` | 배지 · 캡션 |

#### elevation · numeric (D-4)

```ts
elevation: {
  none: "none",
  sm: "0 1px 2px rgba(25,31,40,.04), 0 2px 8px rgba(25,31,40,.04)",
  md: "0 4px 16px rgba(25,31,40,.08)",
  lg: "0 18px 50px rgba(25,31,40,.18)",
  sheet: "0 -8px 30px rgba(25,31,40,.16)",
}
numeric: { tabular: "tabular-nums" }
```

`colors.shadow.*` 는 deprecated 로 표시하되 삭제하지 않는다.

#### space 20px (D-5)

리스트 행 · 그룹 헤더의 좌우 패딩이 20px 일 때 가장 안정적이다. `space.lg2: "20px"` 를 신규 키로 추가한다(기존 키 순서를 깨지 않기 위해).

#### 토큰 공개 경로 (D-6)

`package.json` exports 에 `"./tokens": "./src/styles/tokens.css.ts"` 를 추가한다. 앱에서 `@repo/ui/tokens` 로만 가져오고 `packages/ui/src/**` deep import 는 계속 금지한다.

#### radius 10 · 14 (D-7)

기존 평면 키(`base` / `medium` / `large` / `xl`)는 유지하고 `radius.button.*` 을 중첩 그룹으로 신설한다.

| 키 | 값 | 용도 |
|---|---|---|
| `radius.button.sm` | `8px` | 작은 버튼 · 칩 |
| `radius.button.md` | `10px` | 기본 버튼 |
| `radius.button.lg` | `14px` | 큰 버튼 |
| `radius.button.xl` | `16px` | 하단 CTA (height 56) |

#### 그림자 대신 밴드 (D-8)

- 섹션은 흰 배경 그룹 + 회색 밴드로 끊고, 그림자는 실제로 떠 있어야 하는 것(BottomSheet · Toast · 떠 있는 CTA)에만 쓴다.
- `Card` 에 `elevation` variant 를 추가하고 기본값을 `none` 으로 한다. 기존 호출부 호환을 위해 `elevation="sm"` 을 명시할 수 있고, 문서에 "카드를 남발하지 말고 `ListGroup` + `SectionBand` 를 우선한다"를 명시한다.

### A. 토큰

#### 중립 스케일 교체 (FR-1)

- `colors.neutral.50~900` 값을 D-2 표대로 교체한다. 키 이름 · 개수를 유지한다. (Must)

#### 텍스트 색 정렬 (FR-2)

- `colors.text.tertiary` → `#8B95A1`, `colors.text.disabled` → `#B0B8C1`, `colors.text.lightGray` → `#6B7684`. (Must)

#### 경계 색 (FR-3)

- `colors.border.light` → `#E5E8EB`, `border.default` → `#D1D6DB`, `border.dark` → `#B0B8C1`. (Must)

#### typography (FR-4)

- `typography.t1~t8` 을 신설한다(D-3). size · lineHeight 를 한 토큰으로 묶는다. (Must)

#### letterSpacing (FR-5)

- `letterSpacings.tightest: "-0.03em"` 을 추가한다. (Must)

#### elevation (FR-6)

- `elevation.none/sm/md/lg/sheet` 를 신설한다(D-4). `colors.shadow.*` 는 유지 + deprecated 주석. (Must)

#### numeric (FR-7)

- `numeric.tabular` 를 신설한다. (Must)

#### space (FR-8)

- `space.lg2: "20px"` 를 추가한다. (Should)

#### ai 색 (FR-9)

- `colors.ai.primary/light/lighter` 를 신설한다 — LLM 생성물 전용. 브랜드 보라와 구분되는 값. 값은 `ai.primary #20C997` / `ai.light #63E6BE` / `ai.lighter #E6FCF5`(잠정). `primary` 는 흰 글자 대비가 낮아 아이콘 · 강조선 전용이고, `Badge` 의 `ai` tone 은 `ai.lighter` 배경 + `neutral.800` 전경을 쓴다. (Should)

#### deprecated 표시 (FR-10)

- `colors.text` 의 deprecated 4개(`base` · `nickname` · `email` · `H2`)에 JSDoc `@deprecated` 주석을 추가한다. 삭제하지 않는다. (Should)

#### 토큰 subpath (FR-11)

- `package.json` exports 에 `"./tokens"` 를 추가한다(D-6). (Must)

#### 문서 (FR-12)

- `docs/design-system/style-tokens.md` 를 변경된 값 · 신규 그룹으로 갱신하고 토큰 subpath 없음 경고 문구를 제거한다. (Must)

### B. 컴포넌트 — 1차 (스토리보드 필수 12종)

#### NumberText (FR-20)

- 금액 · 수익률 · 수량 전용. props `value` · `unit?` · `signed?` · `tone?('auto'|'up'|'down'|'neutral')` · `size?(t1~t8)`. `numeric.tabular` 적용.
- `signed` 면 항상 `+/−` 문자를 출력한다(색만으로 부호를 전달하지 않는다). (Must)

#### ListRow (FR-21)

- `leading?`(아이콘) · `title` · `caption?` · `trailingTop?` · `trailingBottom?` · `onPress?` · `chevron?`. 최소 높이 56px, 좌우 패딩 `space.lg2`. (Must)

#### ListGroup (FR-22)

- `title?` · `count?` · `action?`(더보기) · children. 흰 배경, 그룹 사이는 `SectionBand` 로 끊는다. (Must)

#### SectionBand (FR-23)

- 높이 8px, `neutral.100` 배경. 카드 그림자 대신 위계를 만드는 기본 장치. (Must)

#### Badge (FR-24)

- `tone('neutral'|'brand'|'up'|'down'|'success'|'warning'|'ai')` · `size('sm'|'md')`. 앱 로컬 Badge 를 이걸로 대체한다.
- 7종 전부 틴트 배경 + 어두운 전경이고 솔리드 배경 + 흰 글자는 쓰지 않는다. 틴트 토큰 `special.upLight/upDark` · `special.downLight/downDark` · `status.successDark/errorDark/warningDark/infoDark`(`upDark #C9182F` on `upLight #FFE9ED` = 5.0:1, `downDark #0B5BC4` on `downLight #E8F2FE` = 5.6:1). (Must)

#### Chip (FR-25)

- `selected` · `onPress` · `disabled`. 단독/그룹 모두. `FilterTabs` 와 역할 분리를 명시한다. (Must)

#### ProgressBar (FR-26)

- `value(0~1)` · `tone` · `segments?`(자산군 비중용 다중 세그먼트) · `height?`. (Must)

#### Banner (FR-27)

- `tone('info'|'warning'|'error'|'success'|'neutral')` · `title?` · children. 면책 · 경고 전용. (Must)

#### KeyValueList (FR-28)

- `items: {label, value, tone?}[]` · `columns(1|2)`. 행 사이 `neutral.100` 구분선. (Must)

#### SegmentedControl (FR-29)

- `options` · `value` · `onChange` · `variant('underline'|'pill')`. `underline` 은 기존 `Tabs` 와 시각 일치, `pill` 은 세그먼트형. (Must — 구현은 제외, 겹치는 `FilterTabs`/`Tabs` 를 쓴다)

#### AppBar (FR-30)

- `title` · `leading?('back'|'logo')` · `actions?` · `sticky?`. 알림 배지 슬롯 포함. 아이콘 버튼은 공용 `IconButton` 을 쓴다. (Must)

#### AssetIcon (FR-31)

- `symbol` · `src?` · `size`. `src` 가 없으면 심볼 이니셜 + 결정적 배경색으로 폴백한다. 로고 없는 국내주식 · ETF 대응. (Must)

### C. 컴포넌트 — 2차 (상태 · 상세 화면용 8종)

#### BottomTabBar (FR-40)

- `items` · `value` · `onChange`. 최대 5개 제한을 타입(튜플 union)으로 강제. safe-area 하단 패딩. (Should)

#### BottomSheet (FR-41)

- `open` · `onClose` · `title?` · `grabber?`. portal + focus trap · ESC 닫기 · 스크롤 락 · 닫으면 포커스 복원. (Should)

#### EmptyState (FR-42)

- `icon?` · `title` · `description?` · `action?`. `@repo/ui/table` 이 이미 `EmptyState`(표 안 `<tr><td>`)를 export 하므로 `@repo/ui/emptyState` 로 별도 공개한다. (Should)

#### Skeleton (FR-43)

- `width` · `height` · `radius?` · `lines?`. `prefers-reduced-motion` 에서 애니메이션 정지. (Should)

#### Toggle (FR-44)

- `checked` · `onChange` · `disabled`. `role="switch"`. (Should)

#### Divider (FR-45)

- `inset?` · `tone?`. (Should)

#### Sparkline (FR-46)

- `points` · `tone` · `height`. 지수 칩용 소형. 의존성 없는 순수 SVG path 하나이며 `PreviewChart`(visx 기반 캔들 + 축 + 툴팁)와 별도 컴포넌트다. (Should)

#### Slider (FR-47)

- `min` · `max` · `value` · `onChange` · `format?`. 키보드 조작 + 숫자 직접 입력 대체 수단 필수(native `input[type=range]` + 숫자 입력 필드). (Should)

### C-2. 레퍼런스 인벤토리 누락 8종

#### BottomCTA (FR-60)

- `Single` / `Double` / `Fixed` 3형태. 종목 상세 하단 고정 3버튼이 `Fixed` + `Double` 조합이다. safe-area 하단 패딩 처리 포함. (Must)

#### Top = AppBar (FR-61)

- FR-30 과 동일 대상. 이름은 `Top` 이 아니라 `AppBar` — 레포에 이미 `Header` 가 있어 `Top` 은 의미가 겹친다. (Must)

#### Result = EmptyState (FR-62)

- FR-42 와 동일 대상. 빈 상태 + 완료/실패 결과 화면을 하나로. `tone('empty'|'success'|'error')`. (Should)

#### Toast (FR-63)

- `Toast` + `ToastProvider` + `useToast`(context 기반, 전역 store 아님). 저장 · 삭제 · 복사 피드백. (Should)

#### SearchField (FR-64)

- 종목 검색 화면 상단. `value` · `onChange` · `onClear` · `placeholder`. `role="search"`. `InputField` 와 역할 분리. (Should)

#### IconButton (FR-65)

- 앱바 액션(검색 · 알림 · 더보기), 관심 토글. accessible name(`label`) 필수. (Should)

#### Checkbox (FR-66)

- 체크리스트 · 동의 항목. indeterminate 포함. (Should)

#### TextField (FR-67)

- `box` / `line` 4 variant 중 최소 `box` · `line`. 바텀시트 3종의 입력 필드가 전부 이걸 쓴다. (Should)

### D. 3차 (선택)

#### RadarChart (FR-50)

- 리스크 레이더 5축. 앱 로컬로 두고 재사용되면 승격한다.

#### StatTile (FR-51)

- KPI 4칸. `ListGroup` + `NumberText` 조합으로 대체 가능하면 만들지 않는다.

### 비기능

| 구분 | 요구사항 |
|---|---|
| 성능 | Vanilla Extract 정적 추출 유지. 런타임 CSS-in-JS 도입 금지. 신규 컴포넌트로 `@repo/ui` 번들 증가분 gzip 12KB 이하 |
| 접근성 | `.claude/rules/a11y-policy.md` 준수. `Toggle` 은 `role="switch"`, `BottomSheet` 는 focus trap + ESC, `SegmentedControl` 은 `role="tablist"`, 아이콘 전용 버튼은 accessible name 필수. focus visible 제거 금지. 상승 · 하락은 색 + 부호 문자 동시 표기(FR-20) |
| 호환성 | 기존 토큰 키를 삭제하지 않는다. 값 변경은 D-2 / FR-1~3 범위로 한정하고 앱 코드 수정 없이 반영되어야 한다 |
| 반응형 | 신규 컴포넌트는 폭 320px 에서 깨지지 않아야 한다. 표 · 넓은 콘텐츠는 자체 `overflow-x` 컨테이너를 갖는다 |
| 문서 | 신규 컴포넌트 전부 Storybook story 작성(`packages/ui/.claude/rules/storybook.md`). `docs/design-system/component-index.md` 갱신 |
| 관측성 | 해당 없음 |

### 영향 범위

| Layer | 위치 | 영향 |
|---|---|---|
| UI 패키지 | `packages/ui/src/styles/tokens.css.ts` | FR-1~10 |
| UI 패키지 | `packages/ui/package.json` | FR-11 (`./tokens` + 신규 컴포넌트 subpath 20개) |
| UI 패키지 | `packages/ui/src/{NumberText,ListRow,ListGroup,SectionBand,Badge,Chip,ProgressBar,Banner,KeyValueList,SegmentedControl,AppBar,AssetIcon}/**` | FR-20~31 신규 |
| UI 패키지 | `packages/ui/src/{BottomTabBar,BottomSheet,EmptyState,Skeleton,Toggle,Divider,Sparkline,Slider}/**` | FR-40~47 신규 |
| 문서 | `docs/design-system/style-tokens.md` · `component-index.md` | FR-12 |
| 앱 | `apps/investments` · `apps/shell` | 변경하지 않는다. 토큰 키가 유지되어 값만 반영. 화면 적용은 별도 REQ |
| BFF · 서버 | — | 변경 없음 |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. Research Notes · Current Findings · 수용 기준 · 검증 계획 · Open Questions · Status 를 본문에서 Changelog 로 옮겼다
  - 상태(done): 루트 `pnpm lint` · `pnpm build`(3/3), `@repo/ui` `lint` / `check-types` / `test` / `build-storybook` 통과. 체크리스트 `requirements/reports/checklists/FE-REQ-005.md` · 회고 `requirements/reports/retrospects/FE-REQ-005.md`. 부분 미충족을 안고 done 으로 옮겼다 — FR-29 `SegmentedControl` 제외(대체 경로 문서화, 단 `FilterTabs` 접근성 부채 잔존), 320px 브라우저 확인 · 앱 시각 회귀 미실시, `colors.ai.primary` 잠정값, FR-50/51(3차 · 선택) 미착수. 후속 항목은 회고의 Action Items. 이 spec 은 `requirements/specs/done/` 에 위치
  - 배경 — 레퍼런스 디자인 시스템 실조사(공식 문서 확보분): Grey 10단계 `#f9fafb #f2f4f6 #e5e8eb #d1d6db #b0b8c1 #8b95a1 #6b7684 #4e5968 #333d4b #191f28` · Blue 10단계 `#e8f3ff #c9e2ff #90c2ff #64a8ff #4593fc #3182f6 #2272eb #1b64da #1957c2 #194aa6` · Red 10단계 `#ffeeee #ffd4d6 #feafb4 #fb8890 #f66570 #f04452 #e42939 #d22030 #bc1b2a #a51926` · Orange · Yellow · Green · Teal · Purple 각 50~900 · Grey opacity `greyOpacity50~900`(투명도 0.02~0.91) · Background 토큰 `background` / `greyBackground(=grey100)` / `layeredBackground` / `floatedBackground` · 타입 주 7단계 `30/40 · 26/35 · 22/31 · 20/29 · 17/25.5 · 15/22.5 · 13/19.5` · 보조 `subTypography 1~13`(29px → 11px) · Weight 5단계(Light · Regular · Medium · Semibold · Bold) · 숫자 표기는 금융 표 · 시세를 고정폭(tabular) 이중 모드. 컴포넌트 인벤토리 40종+(Badge · Border · Bubble · Button · Checkbox · IconButton · Paragraph · Switch · TextButton · NumericSpinner · Rating · SearchField · SegmentedControl · Slider · Stepper · BoardRow · GridList · ListHeader · ListFooter · TableRow · ListRow · Highlight · Loader · ProgressBar · ProgressStepper · Result · Skeleton · Toast · Tooltip · BottomInfo · BottomSheet · Menu · Modal · Dialog(Alert/Confirm) · Post · Tab · Top · Agreement · Asset · BottomCTA(Single/Double/Fixed) · Chart(BarChart) · Keypad · TextField(box/line/big/hero), 훅 `useDialog` · `useToast` · `useBottomSheet`) — 갭으로 뽑은 컴포넌트 20종 중 17종이 레퍼런스에도 독립 컴포넌트로 존재해 FR-20~47 이 검증되었고, 놓친 것은 FR-60~67 로 추가. 문서화 없음: Spacing(2차 출처 `4 / 6 / 8 / 16 / 24 / 32`, 우리 `space` 는 `4/8/12/16/24/32/48…` 상위 호환이라 유지 + `20px` 추가 D-5) · Radius(컴포넌트 스펙 역산 버튼 크기별 `8 / 10 / 14 / 16`, 소형 `4 / 6`, 우리는 `2/4/8/12/16/20` 이라 10 · 14 없음 → D-7) · Elevation(공식 토큰 없음, 우리가 정의, 레퍼런스는 8px 회색 밴드와 여백으로 위계 — FR-23) · Motion(기존 `transitions.fast/base/slow/slower` 유지) · Grid 해당 없음 · 폰트(전용 서체 외부 배포 안 됨 → 우리 `Inter` + `Noto Sans KR` 유지, `globalFontFace` 로 이미 로드). 컴포넌트 스펙: Button XLarge height `56px` · padding `0 20px` · font `17px/600` · radius `16px` / Badge `xsmall / small / medium / large` / TextField `box / line / big / hero`
  - 배경 — 작업 전 실측(`packages/ui/src/styles/tokens.css.ts`): `radius` `none/xs/small/base/medium/large/xl/full` = `0/2/4/8/12/16/20/9999`(충분) · `space` `none/xs/sm/md/lg/xl/2xl…6xl` = `0/4/8/12/16/24/32/48/64/80/96`(충분, 단 `20px` 없음) · `fontSizes` `xs/sm/base/md/lg/xl/2xl/3xl/4xl/5xl/6xl` = `10/12/14/14/16/18/20/24/32/40/48`(`base` 와 `md` 중복, line-height 가 토큰에 없어 `Heading` 1.3 · `Text` 1.5 하드코딩) · `fontWeights` `300~800` 6단계 · `fontFamily` `Inter`, `Noto Sans KR` · `lineHeights` `1.2/1.3/1.5/1.75/2`(배수, 어떤 컴포넌트도 미참조) · `letterSpacings` `-0.05/-0.02/0/0.02/0.05em` · `colors.brand` `#7949FF` / hover `#6339E6` / active `#5329CC` / light `#9B7FFF` / lighter `#E5DBFF` · `colors.special.up/down` `#FF2E55` / `#1677EE`(상승 적색 / 하락 청색 국내 관례) · 기존 `colors.neutral.50~900` `#F8F9FA #F0F1F3 #E1E3E6 #C8CCD1 #A8A6AC #868E96 #495057 #343A40 #212529 #191F28`(명도 간격 불균등 — 400 `#A8A6AC` 과 500 `#868E96` 차이 작고 500→600 `#495057` 급격) · `colors.text` primary/secondary/tertiary/disabled/white/inverse/lightGray + deprecated 4개 · `colors.shadow` `rgba(0,0,0,.05/.1/.15/.2)` 4단계(`0 1px 3px ${shadow.sm}` 식 조합 반복) · `zIndices` `base~tooltip` 8단계 · `transitions` `fast/base/slow/slower` · 등가폭 숫자 없음 · `package.json` 에 토큰 subpath 없음(`docs/design-system/style-tokens.md` 도 같은 지적). 컴포넌트 25종(button container radiobutton input card heading grid icon code styles styles/button styles/heading text serviceicon wrapper header flexBox padding section tabs margin filterTabs table servicewrapper starIcon image scrollContainer root previewChart useThrottle useDebounce). 없어서 앱 로컬 중복이 될 20종: `AppBar`(모든 모바일 화면 상단) · `BottomTabBar`(하단 탭 5개) · `SegmentedControl`(홈 `내 자산/오늘 볼 것` · 세금 4탭 · 청구서 기간 5탭, `Tabs` 는 밑줄형) · `ListRow`(가장 많이 쓰임) · `ListGroup` / `SectionBand`(흰 배경 그룹 + 8px 회색 밴드) · `BottomSheet` · `Badge`(Pill/Tag) · `Chip`(`FilterTabs` 는 그룹 전용) · `ProgressBar` · `Toggle`(`RadioButton` 만 있음) · `KeyValueList` · `Banner` / `Callout` · `EmptyState`(빈 상태 4종) · `Skeleton`(로딩 2종) · `Divider` · `AssetIcon`(로고 없는 자산) · `Sparkline`(지수 칩 5개, `PreviewChart` 는 큰 차트 전용) · `NumberText` · `Slider`(연말 시가 가정) · `RadarChart`(리스크 레이더 5축)
  - 값 교체 이전 값(D-2): `neutral.50` `#F8F9FA` · `100` `#F0F1F3` · `200` `#E1E3E6` · `300` `#C8CCD1` · `400` `#A8A6AC` · `500` `#868E96` · `600` `#495057` · `700` `#343A40` · `800` `#212529` · `900` `#191F28`(동일). 정렬 대상: `text.tertiary(#868E96)` → `neutral.500(#8B95A1)`, `text.disabled(#A8A6AC)` → `neutral.400(#B0B8C1)`. 이전 문제: 타입에 line-height 가 없어 컴포넌트마다 `1.3` / `1.5` 하드코딩, `Card` 가 무조건 `boxShadow: 0 1px 3px` 를 넣어 모든 블록이 같은 무게, 리스트 행 좌우 패딩에 `lg(16)` ↔ `xl(24)` 중 하나를 강제 선택, 앱마다 `<header>` 직접 작성, 로고 URL 만 가능한 `Image`, `brand.light(#9B7FFF)` · `brand.lighter(#E5DBFF)` 용도 유지, 기존 평면 radius 키 `base/medium/large/xl` 유지. FR-51 `StatTile` 은 3차(선택)
  - 확인(done 당시 수용 기준): `colors.neutral.50~900` 이 D-2 표와 일치 · `typography.t1~t8` 이 size · lineHeight 함께 제공 · `elevation.sm/md/lg/sheet` · `numeric.tabular` 존재 · `colors.brand.primary` 여전히 `#7949FF`(D-1) · `colors.special.up` `#FF2E55` / `down` `#1677EE` · `fontFamily` `Inter` / `Noto Sans KR` 그대로 · `globalFontFace` 선언 불변 · 기존 토큰 키 삭제 0 — `apps/**` 의 `vars.*` 참조 17종이 전부 해석(세 앱 모두 `next build` 타입 체크를 켜둔 상태로 `pnpm build` 통과) · `@repo/ui/tokens` import 가능, `apps/**` deep import 새로 만들지 않음 · FR-20~31 중 11종이 exports subpath 로 공개되고 Storybook story 있음(FR-29 제외) · FR-40~47 8종 공개 + story · FR-60~67 처리 완료(신규 6종 + `useToast`, 나머지 2종은 `AppBar` · `EmptyState` 로 충족) · `radius.button.sm/md/lg/xl` = `8/10/14/16` · `Card` `elevation` 기본값 `none`, `sm` 명시 시 그림자(`bordered` 도 추가) · `BottomCTA` · `BottomTabBar` · `BottomSheet` safe-area 하단 패딩 · `NumberText` `signed` 면 색과 무관하게 `+`/`−` · `AssetIcon` `src` 없이 이니셜 + 배경색 · `Toggle` `role="switch"` 키보드 조작 · `BottomSheet` focus 가둠 · ESC · 스크롤 잠금 · 포커스 복원 · `pnpm --filter @repo/ui lint` · `check-types` · `build-storybook` · 루트 `pnpm build`(3/3) 통과 · 번들 증가분 gzip 9.08KB(JS 5.85 + CSS 3.21, 12KB 이하) · `style-tokens.md` 의 "토큰 전용 subpath 가 없다" 경고 문구 제거. 미충족: `FilterTabs` 에 `role="tablist"` / `aria-selected` 넣는 작업(남음) · 폭 320px 신규 컴포넌트 가로 스크롤 없음(각 컴포넌트에 `Narrow` story 를 넣었으나 브라우저 확인 미실시)
  - 검증 계획(당시): ① 토큰 회귀 — 변경 전/후 `vars` JSON 덤프 diff, 삭제 키 0 ② 앱 시각 회귀 — `apps/investments` 실시간 테이블 · `apps/shell` 홈을 375 / 390 / 1440 에서 스크린샷 비교 ③ 대비 검사 — `text.tertiary` on `background.white`, `text.disabled` on `neutral.50`, `up` / `down` on `white` 를 WCAG AA(4.5:1, 큰 텍스트 3:1), 미달 시 해당 토큰만 한 단계 어둡게 ④ 컴포넌트 단위 — 12종 + 8종 Storybook variant 전수(`NumberText` 양수/0/음수/`signed`, `AssetIcon` `src` 유/무, `ProgressBar` 단일/다중 세그먼트) ⑤ 접근성 — Storybook a11y addon 위반 0, `BottomSheet` focus trap · ESC, `Toggle` 키보드, `SegmentedControl` 화살표 키 ⑥ 반응형 320 / 375 / 768 / 1440 ⑦ 번들 gzip 크기 비교
  - 열린 질문(당시): `fontSizes.base` 와 `md` 가 둘 다 14px(1차에서는 그대로 둔다 — 비파괴 우선) · `space.lg2` 이름이 어색(`space` 키를 숫자 기반 `s4/s8/s12/…` 로 재편할지는 별도 REQ) · `RadarChart`(FR-50)를 `@repo/ui` 에 올릴지 `apps/investments` 로컬에 둘지(재사용처 1곳이라 로컬 우선) · `Card` 기본 elevation 을 `none` 으로 바꾸면 카드 경계가 사라져 보이는 곳이 생길 수 있어 `bordered` variant(그림자 없이 1px 경계선)를 미리 추가, 앱 스크린샷 회귀는 미실행 · 레퍼런스 컴포넌트 이름을 그대로 쓸지(`Top`→`AppBar`, `Result`→`EmptyState`, `Switch`→`Toggle` — `component-index.md` 에 대응표) · `Paragraph` · `Highlight` · `Bubble` · `Post` · `BoardRow` · `GridList` · `Keypad` · `Rating` · `NumericSpinner` · `Stepper` · `ProgressStepper` · `Menu` · `Agreement` 는 스토리보드에 쓰이는 곳이 없어 제외(필요해지면 별도 REQ) · 다크 모드는 범위 밖(토큰은 라이트 단일, `background.dark` 만 존재). 닫힌 것: `colors.ai.*` 실제 값(2026-09-09 잠정 확정, 값은 여전히 잠정이라 토큰 파일에 주석) · 틴트 배지용 토큰(①안 채택 — ②안 전부 `neutral.800` 전경은 상승 · 하락이 배경 틴트로만 구분되어 의미가 약함) · `PreviewChart` 와 `Sparkline` 의 경계(별도 컴포넌트로 확정)
- **2026-11-10**: FR-31 `AssetIcon` 이니셜 판 색 — `status.successDark`(4.37:1)가 "흰 글자 4.5:1 이상만" 주석을 어겼다(검색 모달 곁 칸 axe). 같은 자리에 `warningDark` · 목록을 `fallbackPalette()` 로 떼고 대비 불변식 테스트(`e00053f8`)
- **2026-11-04**: 로고(`FE-REQ-051`) — 파일만 걸침(`25f182f6`): `packages/tokens/src/index.ts` 에 `colors.brand.mark` 6색 추가(로고 · 파비콘 전용). 이 REQ 가 정한 토큰 값 diff 0
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — 파일만 걸침 — `packages/tokens/src/index.ts` 에 도메인 색 `colors.domain` 5개 추가(`1c4c3ee9`). 이 REQ 가 정한 토큰(곡률 · 간격 등) 값 diff 0
- **2026-09-21**: **D-1 보강 — 제품 화면 브랜드 `#007AFF`(앱 로컬 토큰).** 디자인 시스템 토큰은 교체하지 않는다(사용자 결정, 감사 문서 D10)
- **2026-09-09**: **Figma 생성기를 제거하고 코드 구현으로 방향 전환.** 측정 기반 생성(토큰·Storybook 실측)은 정확했지만, 코드에 없는 컴포넌트를 새로 디자인하는 데는 맞지 않는 도구였다 — 구조와 명세 추적성은 나오지만 시각적 완성도가 나오지 않아 조립한 화면이 와이어프레임 수준에 머물렀다. `salt-microFe/tools/figma-plugin/`을 삭제하고, 본 REQ의 A(토큰 FR-1~12)와 B(1차 컴포넌트 12종 FR-20~31)를 `packages/ui`에 직접 구현하는 것으로 방향을 바꾼다. 생성기 코드는 커밋 `86d73b9`에 남아 있어 필요하면 되살릴 수 있다
- **2026-09-09**: **Figma 컴포넌트를 실측 기반으로 전면 교체.** CSS를 읽어 해석하던 방식을 버리고, 실행 중인 Storybook에서 실제 렌더 결과를 측정하는 방식으로 바꿨다. ① `?args=variant:ghost;size:lg`로 prop을 주입해 **238개 조합**을 렌더시켜 측정하고 Component Set 12개로 만들었다. variant 이름이 `variant=ghost, size=lg` 형태라 Figma 속성 패널에 실제 props가 드롭다운으로 뜬다. ② 스토리 174개도 측정해 Component Set 16개로 만들었다(조합형 스토리 대조용). ③ **CSS 해석으로 만든 신규 12종(FR-20~FR-31)은 Figma에서 제거했다** — 코드에 없어 측정할 수 없고 근사치라 서로 겹치는 문제가 있었다. 스펙은 본 REQ와 `pm/storyboard`에 남아 있고, 구현되면 Storybook 스토리가 생기므로 그때 실측으로 들어온다. 측정·검증 도구는 `salt-microFe/tools/figma-plugin/measure/`에 있다
- **2026-09-09**: **FR-29 `SegmentedControl` 제외.** `variant="pill"`은 `FilterTabs`(회색 트랙 + 흰 활성 알약)와, `variant="underline"`은 `Tabs`와 시각·역할이 겹친다. 이미 있는 것을 다시 만들지 않는다는 판단으로 신규 컴포넌트 대신 `component-index.md`에 "겹치는 컴포넌트 고르기" 표를 추가했다. `FilterTabs`에 `role="tablist"`/`aria-selected`가 없는 건 별도 과제로 남는다
- **2026-09-09**: **`EmptyState` 이름 충돌 기록.** `@repo/ui/table`이 이미 `EmptyState`(표 안 `<tr><td>`)를 export한다. 기존 공개 export를 깨지 않기 위해 이름을 바꾸지 않고 `@repo/ui/emptyState`로 별도 공개했다. 구분은 `component-index.md`의 "겹치는 컴포넌트 고르기" 표에 있다
- **2026-09-09**: **C 2차 8종(FR-40~47) 구현 완료** — `BottomTabBar` `BottomSheet` `EmptyState` `Skeleton` `Toggle` `Divider` `Sparkline` `Slider`. `BottomTabBar`는 5개 제한을 튜플 union 타입으로 강제하고 safe-area 하단 패딩을 넣었다. `BottomSheet`는 portal + focus trap + ESC + 스크롤 락 + 포커스 복원. `Skeleton`·`Toggle`·`BottomSheet`는 `prefers-reduced-motion`에서 애니메이션을 멈춘다. `Slider`는 native `input[type=range]` + 숫자 직접 입력 필드
- **2026-09-09**: **번들 실측.** 신규 25개 모듈을 하나로 번들해 gzip 측정 — JS 5.85KB + CSS 3.21KB = **9.08KB**. 비기능 요구사항의 12KB 예산 안
- **2026-09-09**: **`AppBar` 아이콘 버튼을 `IconButton`으로 합쳤다.** `AppBar/styles/appBar.css.ts`가 들고 있던 `iconButtonStyles`를 지우고 공용 `IconButton`을 쓴다
- **2026-09-09**: **C-2 누락 8종(FR-60~67) 처리 완료.** 신규 6종 + 훅 1개: `BottomCTA`(single/double/fixed, safe-area) · `Toast`+`ToastProvider`+`useToast`(context 기반, 전역 store 아님) · `SearchField`(`role="search"`) · `IconButton`(`label` 필수) · `Checkbox`(indeterminate 포함) · `TextField`(`box`/`line`). FR-61 `Top`은 `AppBar`(FR-30), FR-62 `Result`는 `EmptyState`(FR-42)로 이미 충족
- **2026-09-09**: **B 1차 중 11종 구현 완료** — `NumberText` `ListRow` `ListGroup` `SectionBand` `Badge` `Chip` `ProgressBar` `Banner` `KeyValueList` `AppBar` `AssetIcon`. 각 컴포넌트 + Vanilla Extract 스타일 + Storybook story + 공개 subpath. `Card`에 `elevation`/`bordered` variant 추가(D-8, 기본 `none`)
- **2026-09-09**: **A(FR-1~12) 구현 완료.** 중립 스케일 교체, `typography.t1~t8`, `elevation`, `numeric.tabular`, `space.lg2`, `radius.button.*`, `colors.ai.*`, `letterSpacings.tightest`, deprecated 주석, `exports["./tokens"]`, 문서 2종 갱신. 배지 대비 Open Question은 ①안으로 해결(`up/downLight`·`up/downDark`·`status.*Dark` 신설)
- **2026-09-08**: **Figma를 코드 실측값 기준으로 재정렬.** 생성물이 실제 구현과 다르다는 지적을 받아 Variable Collection을 Mode 2개(`Current`=tokens.css.ts 실측 / `Target`=본 REQ 적용 후)로 재구성했다. 누락 색 토큰(special 14 · status hover · overlay · shadow · background.gray · border.lightDark · text deprecated)을 모두 채워 123개가 되었고, 두 모드에서 값이 다른 것은 16개다. 또 이미 구현된 컴포넌트 10종(Button·Card·Heading·Text·InputField·Tab/Tabs·FilterTab/FilterTabs·Table)을 `packages/ui/src/**` 실측 스펙으로 미러링해 Figma가 "이미 있는 것 + 앞으로 만들 것"을 모두 들게 했다(총 22종/139 컴포넌트). **신규 발견** — `InputField`가 토큰이 아니라 하드코딩 hex(`#7949FF`·`#E5E8EB`·`#8B95A1`·`#F2F4F6`)와 `vw` 단위를 쓴다
- **2026-09-08**: **Figma 컴포넌트 1차 12종(FR-20~FR-31) 생성 추가.** `tools/figma-plugin`이 Component Set 11개 + 단독 1개(총 60 컴포넌트)를 만든다. fill·stroke는 Variable, 텍스트는 Text Style에 바인딩. `ListGroup`은 `ListRow` 인스턴스를 품는다. **신규 갭 발견** — 상승·하락의 라이트 틴트 토큰(`market.upLight`/`downLight`)이 없어 `Badge`의 up·down을 솔리드 배경 + 흰 글자로 처리했고, `status.success`를 `successLight` 위에 올리면 대비 2:1로 AA 미달이라 틴트 배지 전경색을 `neutral/800`으로 대체했다. 틴트 배지를 정식화하려면 토큰 추가 결정이 필요하다
- **2026-09-08**: **Figma 파운데이션 생성기 추가.** `tools/figma-plugin/`에 로컬 개발 플러그인을 작성해 D-2~D-8 목표값을 Figma Variables·Text Style·Effect Style·스펙시멘 페이지로 생성한다. 토큰 코드 반영(FR-1~FR-11)보다 Figma가 먼저 목표값을 들고 있는 상태이며, 값 변경 시 `code.js` 재실행으로 동기화한다. `colors.ai.*`는 Open Question 미결 상태이므로 후보값 `#20C997`을 잠정 적용
- **2026-09-08**: **레퍼런스 공식 문서 실조사 반영.** Research Notes 신설 — 색상 3계열 10단계·타입 7+13단계·컴포넌트 40종 인벤토리 확보, spacing·radius·elevation·motion은 공식 문서 없음을 명시. radius `10/14` 추가(D-7), 그림자 대신 밴드 원칙(D-8), 누락 컴포넌트 8종 추가(FR-60~67)
- **2026-09-08**: 초안 작성. 토큰 실측(12그룹), 컴포넌트 갭 20종 확정, 브랜드 색 유지 결정(D-1), 중립 스케일 정합(D-2), 타입 스케일 line-height 부여(D-3)
