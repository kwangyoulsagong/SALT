---
id: FE-REQ-260
split_from: FE-REQ-073
feature: F019
area: frontend
kind: UI
title: "휴대폰 > 마지막 화면 한 벌 > 오프라인 화면 UI 정의"
priority: medium
labels: [UI 정의, 휴대폰]
created: 2026-11-20
revised: 2026-12-03
source: "ADR-012"
---

## Summary

휴대폰에서 연결이 없거나 받기에 실패했을 때 보이는 마지막 화면의 UI를 정의한다.

맨 위에 기준 시각 띠를 두고, 그 아래에 구역별 흰 카드를 쌓는다. 연결이 끊긴 채 문서를 열면 다른 화면으로 가는 링크와 다시 시도 버튼이 함께 보인다.

---

## Layout Explanation

### 화면 안 배치

| Property | Value |
|---|---|
| Direction | Vertical |
| Gap | 14px |
| 순서 | 띠 → 구역 카드 → 안내 글 |

### 기준 시각 띠

| Property | Value |
|---|---|
| Padding | 10px 16px |
| Border Radius | 12px |
| Background | `neutral[200]` |
| Typography | 휴대폰 caption, semibold, 고정폭 숫자, 가운데 정렬 |
| Color | `neutral[800]` |

| 상태 | 문구 |
|---|---|
| 연결 끊김 | `오프라인 · {시각} 기준` |
| 연결은 됐는데 받기 실패 | `불러오지 못했어요 · {시각} 기준` |
| 시각을 계산하기 전 | `마지막으로 본 숫자예요. 연결되면 새로 받아요` |

| 시각 형식 | 예 |
|---|---|
| 오늘(서울) | `14:05` |
| 다른 날 | `11. 20. 14:05` |

### 구역 카드

| Property | Value |
|---|---|
| 제목 | 저장한 구역 이름 |
| 행 | 왼쪽 이름과 보조 줄(Gap 2px), 오른쪽 값 |
| 행 Padding | 12px 0 |
| 행 사이 | 1px solid `neutral[100]` |
| 이름 | 휴대폰 body, `neutral[800]` |
| 보조 줄 | 휴대폰 caption, `text.tertiary` |
| 값 | 휴대폰 body bold, `neutral[900]`, 오른쪽 정렬, 최대 폭 55%, 고정폭 숫자 |

### 안내 글

| Property | Value |
|---|---|
| Text | `마지막으로 본 숫자예요. 연결되면 새로 받아요` |
| Typography | 휴대폰 caption, 가운데 정렬 |
| Color | `text.tertiary` |
| 좌우 Margin | 20px |

---

### 연결이 끊긴 채 문서를 연 화면

화면 전체를 이 한 장이 차지한다.

| Property | Value |
|---|---|
| 바탕 | `neutral[100]` |
| Padding | 24px 15px, 아래는 안전 영역을 더한다 |
| Gap | 14px |
| 순서 | 화면 제목 → 띠 → 구역 카드 → 안내 글 → 화면 링크 → 다시 시도 |
| 카드 | 흰 면, Border Radius 20px, Padding 20px |

#### 화면 링크

| Property | Value |
|---|---|
| 문구 | `홈`, `저축`, `가계부` |
| 이름(화면 읽기) | `마지막으로 본 화면` |
| 모양 | 알약, 최소 높이 44px, 좌우 16px, Gap 8px |
| 지금 화면 | 바탕 `neutral[200]`, 글자 `neutral[900]` |
| 나머지 | 흰 바탕, 글자 `neutral[700]` |

#### 다시 시도 버튼

| Property | Value |
|---|---|
| Text | `다시 시도` |
| Height | 최소 52px |
| Border Radius | 12px |
| Background | `brand.primary` |

### 저장한 화면이 없을 때

| 요소 | 문구 |
|---|---|
| 제목 | `연결이 끊겼어요` |
| 설명 | `다시 연결되면 이어서 볼 수 있어요` |
| 버튼 | `다시 시도` |

- 내용은 화면 세로 가운데에 둔다.
- 흰 바탕, Padding 24px.

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2 의 모양
