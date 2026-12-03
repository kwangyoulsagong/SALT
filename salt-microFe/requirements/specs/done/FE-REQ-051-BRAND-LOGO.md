---
id: FE-REQ-051
feature: F000
area: frontend
kind: UI
title: "공통 > SALT 로고 UI 정의 — 심볼 · 글자 로고 · 헤더 · 파비콘 · 앱 아이콘"
priority: medium
labels: [UI 정의, 공통, 브랜드]
created: 2026-10-30
revised: 2026-12-03
status: done
completed: 2026-11-04
source: 사용자 "로고도 … 참고해서 svg로 우리만의 로고도 만들어줘 req 작성"
---

## Summary

SALT 로고(소금 물방울 심볼 + `Salt` 글자 로고)와 놓이는 자리(전역 헤더 첫 칸 · 파비콘 · 앱 아이콘)의 UI를 정의한다.

기준 증권 앱 로고에서 가져온 것은 구성 원칙뿐이다 — 단색 계열의 둥근 심볼 하나 + 굵은 글자 로고, 헤더에서 높이 약 24px, 심볼만으로도 알아본다. 모양 · 색 · 글자는 우리 것이다.

---

## Layout Explanation

### 심볼

| Property | Value |
|---|---|
| 모양 | 소금 물방울 — 물방울 + 아래로 퍼지는 물결 세 겹. 접힌 면 하나(결정의 날)가 빛 받는 면 · 그늘 면을 가른다 |
| 뜻 | 흘러가는 돈(물)이 남는 돈(소금)으로 맺히고, 작은 한 방울이 넓게 퍼진다 |
| 외곽선 | 없음. 빛 · 그늘은 블러로 번진다 |
| 색 | 은회색(흰 소금 결정) |
| 입체 | 어둡게 칠하지 않고 한 계열 안에서 옮긴다. 아주 살짝 푸른 기(hue 220~224) |

#### 색 토큰 `tokens.colors.brand.mark`

| 이름 | 값 |
|---|---|
| `hi` | `#F7F9FC` |
| `light` | `#E6E8ED` |
| `mid` | `#CBCFD6` |
| `deep` | `#ABAFB8` |
| `shadow` | `#969AA3` |
| `flat` | `#83868F` — 한 색 자리용(흰 바탕 3.64:1. `mid` 는 1.56:1 이라 작은 단색 자리에 못 쓴다) |

#### 두 벌

| 벌 | 쓰는 곳 |
|---|---|
| 입체(기본) | 머리 24 부터 앱 아이콘 · 파비콘까지 |
| 단색 | 한 색 자리(`Logo depth={false}` · 한 색 인쇄) |

- 물결은 큰 자리에만 둔다.

### 글자 로고

| Property | Value |
|---|---|
| Text | `Salt` |
| Font | Poppins ExtraBold(SIL OFL 1.1) 글자 모양을 경로로 굳힘 — 웹 글꼴을 싣지 않는다 |
| Color | 1단 글자색 / 어두운 바탕에서는 흰색 |
| 최소 높이 | 20px |

### `Logo` 컴포넌트 (FR-1 · FR-5)

| Property | Value |
|---|---|
| 변형 | `full`(심볼 + 글자) · `symbol` |
| 크기 | `xs` 16 · `sm` 20 · `md` 24 · `lg` 32 |
| 테마 | `light` · `dark` |
| 옵션 | `depth` 입체(기본) · `ripples` 물결 |
| 접근성 | `aria-label="SALT"`. 링크로 감쌀 때 링크 이름은 `SALT 홈` |
| 검사 크기 | 16(단색) · 20 · 24 · 32 · 128(입체 + 물결) |

### 전역 헤더 첫 칸 (FR-2)

| Property | Value |
|---|---|
| 글자 로고 | 높이 24px, 1024 이상 |
| 심볼 | 24px, 그 아래 폭 |
| 누르면 | `/home` 으로 이동(zone 을 넘으면 문서 이동) |

### 파비콘 · 앱 아이콘 (FR-3)

| 파일 | 내용 |
|---|---|
| `app/icon.svg` | 입체 심볼(zone 5 모두) |
| `apple-icon.png` | 180px, 흰 바탕, 입체 + 물결, 여백 20% |
| `favicon.ico` | 16 · 32 모두 입체 물방울(로고와 같은 아이콘) |

### 하지 않는 것

| 대상 | 사유 |
|---|---|
| 다른 서비스 로고의 모양 · 색 배합 | 구성 원칙만 가져온다 |
| 로고 움직임(반짝임 반복 등) | 반복 모션은 진행 중에만(`motion.md`) |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. 본문은 최종 디자인만 적고 초안 · 시안 · 정정은 아래 항목으로 옮겼다
  - 구현: 모양 `@repo/tokens` `BRAND_MARK` · 컴포넌트 `@repo/ui/logo`(Storybook 포함) · 머리 `AppNavigation` `brand` ← `@repo/web-shared/layout` `HeaderBrand` · 정적 파일은 `pnpm brand:icons` 가 토큰에서 생성(`--check` 검사, 컴포넌트 · 스크립트에 hex 0, FR-4) · 사람용 사본 `docs/design-system/brand/*.svg` · 셸 `public/favicon.ico`(기본 아이콘) 삭제
  - 미해결: 상표 검색(같은 업종 `SALT` 표장) — KIPRIS 자동 조회 실패, 출시 전 사용자 확인(Q2)
  - 닫힘: 글자 로고는 영문 `Salt`만(사용자 2026-11-04)
  - FR-6(앱 RN 같은 경로)은 앱 폐기(`ADR-012`)로 해당 없음. 경로 데이터 한 곳은 `BRAND_MARK`
  - 초안(2026-10-30, 쓰지 않음): 소금 결정(정육면체) 등각 세 면 `#C9B8FF` · `#7949FF` · `#5A2FE0` + `SALT` 선 글자 3종(`salt-symbol.svg` · `salt-logo.svg` · `salt-logo-dark.svg`)
  - 시안 거절(사용자 2026-11-04 "큐브야 더 이쁜거 없나" · "기준 앱 느낌으로"): 큐브 · 알갱이 셋 · 평면 7종 · 평면 5종. 기준 금융 앱 심볼 원본(.ai · PNG)과 실제 로고 SVG 19개를 잰 뒤 다섯째 후보에서 골랐다(구조 실측: 그라데이션 0/19 · 색 1~2 · 덩어리 하나 · 은행 곡선 30~43% vs 생활 앱 57~100%, 3D 심볼 원본은 1920×1784 이미지 + 마스크 · 단색 두 벌 실루엣 겹침 0.993 · 상자 가로세로 1.08 · 채움 62% · 여백 10~13% · 원본 색상 207°→229° · 채도 .69~.90 · 명도 .90~.97). 후보 페이지 `https://claude.ai/artifact/KfsoUSLM9t4DmxDgs4fVpf`(비공개)
- **2026-11-20**: `FE-REQ-071` 짝(휴대폰 PWA zone) — `pnpm brand:icons` 가 휴대폰 zone PWA 아이콘 넷(`public/m/icons/`)도 굽는다 — 휴대폰 zone 은 Next 파일 규칙 아이콘을 두지 않는다
- **2026-11-20**: 파일만 걸침 — `ADR-012`(RN 폐기 → 휴대폰 PWA `/m`): 이 REQ 파일의 주석 · 문서에서 지운 RN REQ 참조를 `ADR-012` 로 바꿨다(`apps/mobile` 레이어 규칙 · 훅 시험 케이스는 뺐다). 동작 변경 0. 루트 `requirements/specs/done/F019-s0-decision-slice.md`
- **2026-11-09**: FE-066 · 067(검색 모달 · 머리 내비 — 커밋 `334084aa`, 루트 `requirements/specs/in-progress/FE-066-067-search-header-slice.md`) — `AppTabLink` 주석 — 머리 글자 링크 · 하단 탭 · 로고가 같은 링크 한 벌. 로고 자리 그대로(머리 첫 칸)
- **2026-11-04**: 사용자 "파비콘도 똑같은 아이콘으로" — 브라우저 탭 아이콘(`icon.svg` · `favicon.ico` 16 · 32)을 로고와 같은 **입체** 물방울로. FR-5 의 "16 은 단색"을 이 결정으로 대체(단색은 `Logo` `depth={false}` · 한 색 인쇄 자리에만)
- **2026-11-04**: 결함 수정 — 로고 → 홈 링크를 홈 탭과 같은 `AppTabLink`(prerender · 계측 · 대기 문구 끔) · `icon.svg` 단색(브라우저 탭은 SVG 를 고른다, FR-5) · 머리 로고 숨김을 CSS 순서와 무관하게
- **2026-11-04**: 남은 확인 — 번들 main 대조 닫음(공용 그대로 · 머리 페이지 +1~3 kB) · 홈 아이콘 파일 점검(불투명 · iOS 마스크). 상표(Q2) KIPRIS 자동 조회 실패 → 사용자 · 실기기 `QA-001` · `ui-native` `RN-REQ-001` 남음
- **2026-11-04**: **done** — 최종 디자인(소금 물방울 · 은회색 · "Salt") · FR-1~5 구현(`25f182f6`) · FR-6 경로 데이터 한 곳까지(컴포넌트는 `RN-REQ-001`). 초안 큐브 폐기. 루트 `requirements/specs/done/F000-brand-logo-slice.md`
- **2026-11-03**: MONEY-F2(`FE-REQ-054`) — FR-2 자리 — 공용 머리(`@repo/ui` `AppNavigation` `brand` 칸, 2026-11-03 `FE-REQ-054`)가 생겼다. 로고가 생기면 그 칸에 넣는다(~~지금 비어 있다~~ **정정 2026-11-04: 채웠다 — `HeaderBrand`**)
- **2026-10-30**: 신규(to-do) · SVG 초안 3종
