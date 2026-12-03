---
id: FE-REQ-005
title: 디자인 시스템 > 토큰 > 색 UI 정의
priority: high
labels: [UI 정의, 디자인 시스템, design-system, tokens, component, a11y, ui]
created: 2026-09-08
updated: 2026-09-09
revised: 2026-12-03
---

## Summary

`@repo/ui` 색 토큰의 UI를 정의한다.

값은 `@repo/tokens` 한 곳에 있고 `@repo/ui/tokens` 의 `vars.colors.*` 로 쓴다. 중립 10단계, 브랜드 보라, 상승 빨강 · 하락 파랑, 상태색, AI 전용 초록이 있다.

---

## Layout Explanation

### 중립 · 글자 · 테두리

| 토큰 | 값 |
|---|---|
| `neutral.50` ~ `neutral.400` | `#F9FAFB` `#F2F4F6` `#E5E8EB` `#D1D6DB` `#B0B8C1` |
| `neutral.500` ~ `neutral.900` | `#8B95A1` `#6B7684` `#4E5968` `#333D4B` `#191F28` |
| `text.primary` | `#191F28` |
| `text.secondary` | `#2A282F` |
| `text.tertiary` · `text.lightGray` | `#616871` |
| `text.disabled` | `#B0B8C1` |
| `border.light` / `default` / `dark` | `#E5E8EB` / `#D1D6DB` / `#B0B8C1` |
| `border.focus` | `#7949FF` |
| `text.base` · `nickname` · `email` · `H2` | 폐기 예정 표시. 남겨 둔다 |

---

### 브랜드 · 상승 하락 · AI

| 토큰 | 값 |
|---|---|
| `brand.primary` / `hover` / `active` | `#7949FF` / `#6339E6` / `#5329CC` |
| `brand.light` | `#9B7FFF` (비활성 강조) |
| `brand.lighter` | `#E5DBFF` (선택 배경) |
| `special.up` / `upLight` / `upDark` | `#FF2E55` / `#FFE9ED` / `#C9182F` |
| `special.down` / `downLight` / `downDark` | `#1677EE` / `#E8F2FE` / `#0B5BC4` |
| `ai.primary` / `light` / `lighter` | `#20C997` / `#63E6BE` / `#E6FCF5` (AI 생성물 전용) |

- 제품 화면은 앱 쪽 토큰의 브랜드 색 `#007AFF` 를 쓰고, 디자인 시스템 토큰은 `#7949FF` 다.

---

### 상태색

| 계열 | 기본 | 옅은 배경 | 그 위 글자 |
|---|---|---|---|
| success | `#51CF66` | `#D3F9D8` | `#2B8A3E` |
| error | `#FF6B6B` | `#FFE3E3` | `#C92A2A` |
| warning | `#FCC419` | `#FFF3BF` | `#7A6000` |
| info | `#339AF0` | `#D0EBFF` | `#1864AB` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3 이 파일 · FR-4,5,7 FE-REQ-005-02 · FR-6,8 FE-REQ-005-03 · FR-9,10 이 파일 · FR-11,12 FE-REQ-005-38 · FR-20 -04,05 · FR-21 -06 · FR-22 -07 · FR-23 -08 · FR-24 -09 · FR-25 -10 · FR-26 -11 · FR-27 -12 · FR-28 -13 · FR-30,61 -14 · FR-31 -15,16 · FR-40 -17 · FR-41 -18 · FR-42,62 -20 · FR-43 -21 · FR-44 -22 · FR-45 -23 · FR-46 -24 · FR-47 -25 · FR-60 -27 · FR-63 -28 · FR-64 -30 · FR-65 -32 · FR-66 -33 · FR-67 -34 · FR-29 -36 · D-8 -35 · FR-50 RadarChart 와 FR-51 은 본문에 없음
- **2026-11-10**: `AssetIcon` 머리글자 배경을 `warningDark` 로 바꾸고 대비 시험 추가 (`e00053f8`)
- **2026-11-04**: 파일만 수정: 로고 색 추가 (`FE-REQ-051`, `25f182f6`)
- **2026-11-03**: 파일만 수정: 도메인 색 추가 (`FE-REQ-054`, `1c4c3ee9`)
- **2026-09-21**: D-1 보강 — 제품 화면 브랜드 `#007AFF`
- **2026-09-09**: 토큰과 컴포넌트 구현, done. `SegmentedControl` 제외했다가 이후 추가. 생성기 도구 제거 (`86d73b9`). 번들 증가 9.08KB
- **2026-09-08**: 초안. 중립 스케일(D-2), 타입 스케일(D-3), 그림자와 곡률 결정(D-4~D-8)
