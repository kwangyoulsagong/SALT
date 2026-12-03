---
id: FE-REQ-118
split_from: FE-REQ-006
title: "공통 > @repo/ui > 대화 화면 컴포넌트 UI 정의"
priority: high
labels: [UI 정의, 공통, design-system, component, a11y, ui, layout]
created: 2026-09-09
revised: 2026-12-03
updated: 2026-09-09
---

## Summary

코치와 대화하는 화면에서 쓰는 `@repo/ui` 컴포넌트의 UI를 정의한다.

대화 화면은 `ChatBubble`, 자동으로 늘어나는 `TextArea`, 추천 질문 `Chip`, `Spinner` 로 조립한다.

---

## Layout Explanation

### ChatBubble

| Property | Value |
|---|---|
| 최대 너비 | 85%와 520px 중 작은 값 |
| Padding | `space.md` `space.lg` |
| Typography | `t6` |
| 부가 정보 | `t8`, `text.tertiary` |
| 아바타 | 28px 원. 코치 말풍선에만 |
| 아래 영역 | `footer` 에 넘긴 내용 |

| role | 배경 | 글자색 | 작은 모서리 |
|---|---|---|---|
| `user` | `brand.primary` | 흰색 | 오른쪽 위 |
| `assistant` | `neutral.100` | `neutral.800` | 왼쪽 위 |

#### 작성 중

| Property | Value |
|---|---|
| 표시 조건 | `streaming` 이고 내용이 비었을 때 |
| 모양 | 6px 점 3개가 1.2초 주기로 깜빡인다(0.2초씩 늦게) |
| 접근성 | `role="status"`, `답변 작성 중` |
| 움직임 줄이기 설정 | 깜빡이지 않는다 |

- 말풍선을 감싸는 쪽에 `role="log"` 를 둔다.

---

### TextArea

| Property | Value |
|---|---|
| variant | `box`(기본, 1px 테두리), `line`(아래 1.5px 선) |
| 기본 줄 수 | 3 |
| Typography | `t6` |
| 자동 높이 | `autoResize` 를 켜면 내용에 맞춰 늘고 줄어든다. 최대 160px |
| 글자 수 | `maxLength` 가 있으면 표시한다 |
| 글자 수 초과 | 빨간색(`errorDark`)으로 표시만 하고 입력은 막지 않는다 |
| 오류 | 테두리 `errorDark`, 아래에 오류 문구 |

---

### Highlight

| tone | 배경 | 글자색 |
|---|---|---|
| `brand`(기본) | `brand.lighter` | `brand.active` |
| `ai` | `ai.lighter` | `neutral.800` |
| `up` | `special.upLight` | `special.upDark` |
| `down` | `special.downLight` | `special.downDark` |
| `neutral` | `neutral.100` | `neutral.800` |

- 근거 문장의 수치 강조와 검색어 일치에 쓴다.

---

### Rating

| Property | Value |
|---|---|
| 별 크기 | `sm` 16px, `md` 20px(기본) |
| 최대 점수 | 5 |
| 색 | 채움 `status.warning`, 빈 별 `neutral.200` |
| 숫자 | `showValue` 를 켜면 함께 보여 준다 |
| 읽기 전용 | `role="img"`, `별점 5점 중 {value}점` |
| 입력 가능(`onChange` 있음) | `radiogroup`, 별마다 `{n}점` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-006 에서 나눔. 대응은 그 파일의 Changelog
