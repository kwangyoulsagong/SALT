---
id: FE-REQ-119
split_from: FE-REQ-006
title: "공통 > @repo/ui > 겹쳐 뜨는 컴포넌트 UI 정의"
priority: high
labels: [UI 정의, 공통, design-system, component, a11y, ui, layout]
created: 2026-09-09
revised: 2026-12-03
updated: 2026-09-09
---

## Summary

화면 위에 겹쳐 뜨는 `@repo/ui` 컴포넌트(`Dialog`, `Modal`, `Tooltip`, `Menu`)의 UI를 정의한다.

`BottomSheet`, `Modal`, `Dialog` 는 포커스 가두기와 스크롤 잠금을 같은 방식으로 처리한다.

---

## Layout Explanation

### Dialog

| 호출 | 결과 |
|---|---|
| `useDialog().alert` | `Promise<void>` |
| `useDialog().confirm` | `Promise<boolean>`. 취소하거나 ESC 를 누르면 `false` |

| Property | Value |
|---|---|
| 감싸는 곳 | `DialogProvider` |
| 확인 버튼 | `확인`(기본 문구) |
| tone | `default`(`primary` 버튼), `danger`(`danger` 버튼) |
| 설명 | `t6`, `neutral.700` |
| 배경 누르기 | confirm 은 닫히지 않는다 |

---

### Modal

#### Layout

| Property | Value |
|---|---|
| 위치 | 화면 가운데 |
| 배경 | `overlay.dark` |
| 최대 높이 | 85vh |
| Border Radius | `radius.xl` |
| 제목 | `t4` Bold |
| 닫기 버튼 | X 아이콘, `닫기`. `hideCloseButton` 으로 숨긴다 |
| 움직임 줄이기 설정 | 등장 애니메이션 없음 |

| size | 최대 너비 |
|---|---|
| `sm` | 320px |
| `md`(기본) | 480px |
| `lg` | 720px |
| `article` | 680px(최대 높이 100vh - 80px) |
| `search` | 640px(최대 높이 600px, 화면 위쪽에 붙는다) |

#### 동작

| 항목 | 값 |
|---|---|
| 닫기 | 닫기 버튼, ESC, 배경 누르기(`disableBackdropClose` 면 막음) |
| 포커스 | 안에 가두고, 닫으면 원래 자리로 돌린다 |
| 뒤 화면 | 스크롤 잠금 |

---

### Tooltip

| Property | Value |
|---|---|
| 열기 | 마우스를 올리거나 키보드 포커스 |
| 닫기 | ESC |
| 방향 | `top`(기본), `bottom`, `left`, `right` |
| 최대 너비 | 240px |
| 색 | 배경 `neutral.800`, 글자 흰색, `t7` |
| 접근성 | `role="tooltip"`, `aria-describedby` 연결 |

- 좁은 스크롤 영역 안에서는 잘릴 수 있다.

---

### Menu

| Property | Value |
|---|---|
| 너비 | 최소 180px, 최대 320px(화면 너비 - 32px 이하) |
| 항목 높이 | 최소 40px |
| 위험 항목 | `errorDark` 글자 |
| 정렬 | `end`(기본), `start` |
| 아래 공간이 모자람 | 위로 연다 |
| 접근성 | `role="menu"`, 기본 이름 `더보기 메뉴` |

| 키 | 동작 |
|---|---|
| 위, 아래 | 항목 이동(비활성 항목은 건너뜀) |
| Home, End | 처음, 마지막 항목 |
| ESC, 바깥 누르기 | 닫기 |

- 여는 버튼은 `trigger` 함수로 받아 접근성 속성이 실제 버튼에 붙게 한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-006 에서 나눔. 대응은 그 파일의 Changelog
