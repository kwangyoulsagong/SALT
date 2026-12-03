---
id: FE-REQ-051
feature: F000
area: frontend
kind: UI
title: "공통 > SALT 로고 > 심볼과 글자 로고 UI 정의"
priority: medium
labels: [UI 정의, 공통, 브랜드]
created: 2026-10-30
revised: 2026-12-03
status: done
completed: 2026-11-04
---

## Summary

SALT 로고(소금 물방울 심볼과 `Salt` 글자 로고)의 UI를 정의한다.

단색 계열의 둥근 심볼 하나와 굵은 글자 로고로 구성하며, 심볼만으로도 알아볼 수 있어야 한다. 모양, 색, 글자는 SALT 고유의 것이다.

---

## Layout Explanation

### 심볼

| Property | Value |
|---|---|
| 모양 | 소금 물방울. 물방울 아래로 물결 세 겹이 퍼진다 |
| 접힌 면 | 하나. 빛을 받는 면과 그늘 면을 가른다 |
| 외곽선 | 없음. 빛과 그늘은 번지게 표현한다 |
| 색 | 은회색 |
| 물결 | 큰 자리에만 둔다 |

| 벌 | 쓰는 곳 |
|---|---|
| 입체(기본) | 머리, 파비콘, 앱 아이콘 |
| 단색 | 한 가지 색만 쓸 수 있는 곳(`depth={false}`) |

---

### 색 (`tokens.colors.brand.mark`)

| 이름 | 값 |
|---|---|
| `hi` | `#F7F9FC` |
| `light` | `#E6E8ED` |
| `mid` | `#CBCFD6` |
| `deep` | `#ABAFB8` |
| `shadow` | `#969AA3` |
| `flat` | `#83868F`(단색용, 흰 바탕 대비 3.64:1) |

- 컴포넌트와 생성 스크립트에 색 값을 직접 쓰지 않는다.

---

### 글자 로고

| Property | Value |
|---|---|
| Text | `Salt` |
| Font | Poppins ExtraBold 글자 모양을 경로로 저장(웹 글꼴을 싣지 않는다) |
| Color | 밝은 바탕 `text.primary`, 어두운 바탕 흰색 |
| 최소 높이 | 20px |

---

### Logo 컴포넌트

| Property | Value |
|---|---|
| variant | `full`(기본, 심볼과 글자), `symbol` |
| size(높이) | `xs` 16, `sm` 20(기본), `md` 24, `lg` 32 |
| theme | `light`(기본), `dark` |
| depth | 입체(기본) |
| ripples | 물결(심볼만) |
| 접근성 | `role="img"`, `SALT`. 이름 있는 링크 안에서는 `decorative` 로 숨긴다 |
| 움직임 | 없음 |

- 다른 서비스 로고의 모양과 색 배합은 따라 그리지 않는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-4, FR-5 → 이 파일, FR-2, FR-3 → FE-REQ-051-02, FR-6 은 해당 없음
  - 영문 `Salt` 만 쓴다. 상표 검색(같은 업종의 `SALT` 표장)은 자동 조회에 실패해 출시 전에 확인해야 한다
  - 쓰지 않는 초안: 소금 결정 정육면체와 `SALT` 선 글자. 앱(RN) 로고는 `ADR-012` 로 해당 없음
- **2026-11-20**: 휴대폰 zone PWA 아이콘 생성 추가(`FE-REQ-071`), RN 참조를 `ADR-012` 로 바꿈
- **2026-11-09**: 머리 링크 주석 정리(`FE-REQ-066`, `FE-REQ-067`)
- **2026-11-04**: 은회색 소금 물방울로 확정하고 구현. 파비콘도 입체로 변경, 머리 로고 20px → 24px
- **2026-11-03**: 공용 머리에 로고 자리 생김(`FE-REQ-054`)
- **2026-10-30**: 신규
