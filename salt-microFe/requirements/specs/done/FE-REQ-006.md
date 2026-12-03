---
id: FE-REQ-006
title: "공통 > @repo/ui > 주문 입력 컴포넌트 UI 정의"
priority: high
labels: [UI 정의, 공통, design-system, component, a11y, ui, layout]
created: 2026-09-09
revised: 2026-12-03
updated: 2026-09-09
---

## Summary

주문 화면에서 쓰는 `@repo/ui` 컴포넌트의 UI를 정의한다.

수량은 `Stepper` 로 올리고 내리며, 금액은 `Keypad` 나 큰 입력칸으로 넣는다. 처리 중에는 `Spinner` 를, 확인이 필요할 때는 `Dialog` (`FE-REQ-006-03`)를 쓴다.

---

## Layout Explanation

### Spinner

| Property | Value |
|---|---|
| size | `sm` 16px(테두리 2px), `md` 24px(2.5px), `lg` 36px(3px) |
| 기본값 | `md`, `brand` |
| tone | `brand`, `neutral`, `white` |
| 회전 | 0.7초에 한 바퀴 |
| 움직임 줄이기 설정 | 멈추지 않고 2초로 느려진다 |
| label 있음 | `role="status"` 로 읽힌다 |
| label 없음 | 화면 읽기 프로그램에서 숨긴다 |

---

### Button 의 처리 중 상태

| Property | Value |
|---|---|
| 누르기 | 막는다 |
| 접근성 | `aria-busy` |
| 흐림 | 없음(비활성 투명도를 쓰지 않는다) |
| Cursor | `progress` |
| 기본값 | 처리 중 아님 |

---

### Stepper

#### Layout

| Property | Value |
|---|---|
| 구성 | 이름, 줄이기 버튼, 직접 입력, 단위, 늘리기 버튼, 도움말 |
| 높이 | `sm` 36px, `md` 48px(기본) |
| Border | 1px `border.light`, 포커스하면 `border.focus` |
| 숫자 | SemiBold, 고정폭 숫자 |
| 이름 | `t7`, `text.tertiary` |
| 도움말 | `t8`, `text.tertiary` |

#### 동작

| 항목 | 값 |
|---|---|
| 기본 범위 | 최소 0, 한 번에 1 |
| 최소값에 닿음 | 줄이기 버튼만 비활성 |
| 최대값에 닿음 | 늘리기 버튼만 비활성 |
| 버튼 접근성 이름 | `{이름} 줄이기`, `{이름} 늘리기` |

---

### Keypad

| Property | Value |
|---|---|
| 키 높이 | 56px |
| 키 사이 | 1px |
| 글자 | `t4` SemiBold, 고정폭 숫자 |
| 아래 여백 | 기기 안전 영역 |
| 왼쪽 아래 키 | `00`(기본), `.`, 없음 중 하나 |
| 오른쪽 아래 키 | 한 글자 지우기. 값이 비면 비활성 |
| 최대 자릿수 | 12 |

| 입력 | 결과 |
|---|---|
| 값이 `0` 일 때 숫자 | `0` 을 그 숫자로 바꾼다 |
| 값이 `0` 일 때 `.` | `0.` |
| 소수점이 이미 있을 때 `.` | 무시 |

---

### 큰 입력칸 (`TextField`)

| 속성 | `big` | `hero` |
|---|---|---|
| 최소 높이 | 60px | 72px |
| Border | 아래 2px 선 | 없음 |
| Typography | `t3` Bold | `t1`(30px) Bold |
| 숫자 | 고정폭 | 고정폭 |

- `hero` 는 화면 전체가 입력 하나일 때 쓴다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~6 → 이 파일(FR-6 은 FE-REQ-006-03), FR-10~13 → 02, FR-20~22 → 03, FR-23~27 → 04, FR-28~29 → 05, FR-40~44 → 06(FR-44 단위 테스트 포함), 비기능 → 07
  - 배경: 주문 화면과 대화 화면을 조립할 컴포넌트가 없었다. 탭을 줄이고 PC 는 이동식 격자로 보며, 대화를 제품 중심에 두는 방향이었다
  - 남은 것: 320px 브라우저 확인을 하지 않았다. `Tooltip` 은 좁은 스크롤 영역에서 잘린다. 번들 예산 기준(FE-REQ-005 의 gzip 12KB, 신규 44종 합 18.18KB)을 다시 정해야 한다
  - 닫힘: `MovableGrid` 패널 옮기기의 키보드 수단은 투자 앱의 옮기기 메뉴로 생겼다(`FE-REQ-030` FR-54). 하단 5탭 축소는 `ADR-002` 로 정리됐다
- **2026-10-29**: 전수 조사로 지금과 다른 서술을 바로잡음
- **2026-09-09**: 사용하지 않는 export `./styles` 제거(공개 경로 84 → 83)
- **2026-09-09**: 신규, 구현 완료(컴포넌트 19종, 훅 5종, `Button`·`TextField` 확장, `layoutTree` 테스트 17개)
