---
id: FE-REQ-038
feature: F008
area: fe
kind: UI
title: "투자 > 종목 상세 > 주요 사건 카드 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md
---

## Summary

종목 상세의 주요 사건 카드 UI를 정의한다.

코인 상세 `일정` 탭과 국내 상세에 `주요 사건` 카드가 보이고, 다가오는 일정 줄을 펼치면 과거 같은 일정 뒤의 움직임을 `평소` 와 같은 축의 두 막대로 보여 준다. 소유자에게만 보인다.

---

## Layout Explanation

### 카드

| Property | Value |
|---|---|
| Direction | Vertical |
| Gap | 12px |

#### 제목 줄

| 요소 | 문구 | Typography | Color |
|---|---|---|---|
| 제목 | `주요 사건` | 17 / 25.5 Bold | `text.primary` |
| 배지 | `호재 · 악재 판정 아님` | 11 SemiBold | `text.lightGray` |

| Property | Value |
|---|---|
| 제목 ↔ 배지 Gap | 8px |
| 배지 Padding | 2px 8px |
| 배지 Radius | full |
| 배지 Background | `background.tertiary` |

#### 안내 글

| 대상 | 문구 |
|---|---|
| 미국 일정만 | `앞으로 5주 안의 미국 거시 일정이에요. 과거 같은 일정 뒤 움직인 폭을 평소와 비교해요.` |
| 국내 · 미국이 섞임 | `앞으로 5주 안의 국내 · 미국 주요 일정이에요. 과거 같은 일정 뒤 이 종목이 움직인 폭을 평소 거래일과 비교해요.` |

| Property | Value |
|---|---|
| Typography | 13 / 19.5 |
| Color | `text.tertiary` |

---

### 일정 줄

#### Layout

| Property | Value |
|---|---|
| 열 | D-day 44px · 이름(남는 폭) · 일시 · 꺾쇠 12px |
| Gap | 8px |
| Padding | 12px 0 |
| 줄 사이 | 1px `border.light` |

#### 요소

| 요소 | 표시 | Typography | Color |
|---|---|---|---|
| D-day | `D-3` · 당일 `오늘` | 11 Bold, 고정폭 숫자, 바탕 `background.tertiary` | `text.secondary` |
| 지역 칩 | `국내` · `미국`(섞일 때만) | 11 SemiBold, 바탕 `background.tertiary` | `text.tertiary` |
| 이름 | 일정 종류. 지역 칩이 있으면 짧은 이름. 넘치면 말줄임 | 15 SemiBold | `text.primary` |
| 일시 | 서울 시각 `월 일 (요일) HH:mm` | 11, 고정폭 숫자 | `text.tertiary` |
| 꺾쇠 | `›`, 펼치면 90도 회전 | 16px | `text.lightGray` |

#### 묶음 제목

| Property | Value |
|---|---|
| Text | `이 종목 일정` · `시장 일정` |
| 보이는 조건 | 두 묶음이 다 있을 때 |
| Typography | 13 SemiBold |
| Color | `text.tertiary` |

---

### 반응 상세

| Property | Value |
|---|---|
| Direction | Vertical |
| Gap | 12px |

#### 기간 선택

| Property | Value |
|---|---|
| 항목 | `하루` · `5일` · `20일` 형식 |
| 바탕 | `background.tertiary`, Padding 3px, 칩 사이 2px |
| 칩 | 폭 균등, 13 SemiBold, `text.tertiary` |
| 고른 칩 | 바탕 `background.white`, 글자 `text.primary`, 옅은 그림자 |

#### 요약

| 요소 | 문구 | Typography |
|---|---|---|
| 배수 | `평소보다 움직임 1.4배` | 15 Bold `text.primary` |

#### 막대 두 줄

| Property | Value |
|---|---|
| 열 | 라벨 56px · 막대 · 중앙값 56px |
| 줄 라벨 | `이 일정 뒤` · `평소` |
| 막대 영역 Height | 18px |
| 막대 Height | 8px, Radius full |
| 90% 범위 | `text.primary` 불투명도 .16(평소는 `neutral.500` .32) |
| 50% 범위 | `이 일정 뒤` 줄에만, `text.primary` .4 |
| 중앙값 | 폭 3px 세로 막대 |
| 기준선 | 0% 에 점선 `border.dark`, 두 줄이 같은 축 |

#### 사실 목록

| 항목 | 문구 |
|---|---|
| 범위 | `90% 범위 {하위} ~ {상위}` |
| 오른 비율 | `오른 적 62% · 표본 34회` |
| 선반영 | `발표 전 5일 중앙값 {값}`(값이 있을 때) |
| 성적 줄 | 기간 · 표본 · 기준 · 빗나간 수 |

| Property | Value |
|---|---|
| 배치 | 가로 줄 바꿈, Gap 4px 12px |
| Typography | 11, 고정폭 숫자 |
| Color | `text.secondary` |

#### 빗나간 때

| Property | Value |
|---|---|
| 소제목 | `빗나간 때`, 13 Bold |
| 줄 | `{날짜} — 실제 {값} (그때 범위 {하위} ~ {상위})`, 11 `text.secondary` |

---

### 실적 공시 줄

| 요소 | 문구 |
|---|---|
| 이름 | `실적 공시` |
| D-day 자리 | 회사가 알린 날이면 `D-n`, 아니면 `예상` |
| 일시 자리 | 알린 날짜, 아니면 `1.23 ~ 2.5 · 확정 아님` 형식 |

- 펼친 내용의 항목은 FE-REQ-046 이 정의한다.

---

### 상태

| 대상 | 표시 |
|---|---|
| 일정 없음 | `앞으로 5주 안에 예정된 일정이 없어요.` |
| 불러오기 실패 | `주요 사건을 지금 불러올 수 없어요.` |
| 기간이 꺼짐 | `표본이 쌓이는 중` · `빗나간 사례 정보가 없어 꺼 둠` · `통계 정보가 모자라 꺼 둠` · `아직 계산 전` · 그 밖 `지금은 보여 드릴 수 없어요` |
| 국내 상세 불러오는 중 | 제목 자리 120×20 + 줄 5개(높이 18) 스켈레톤 |
| 비소유자 · 로그아웃 | 카드와 코인 `일정` 탭이 없다 |

---

### 움직임

| 대상 | 값 |
|---|---|
| 일정 줄 | 아래 4px 에서 나타남 320ms, 줄마다 80ms 늦게 |
| 상세 | 아래 4px 에서 나타남 280ms |
| 막대 | 0% 기준에서 양쪽으로 펼쳐짐 520ms |
| 줄인 모션 | 움직임 없음 |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-13 이 파일(UI) · FE-REQ-038-02(동작) · FR-12 FE-REQ-038-03 · FR-1~6 · 7~11 · 14 는 화면에서 없어짐(아래)
  - 없어진 것: FR-1~6 · FR-8~11 가격 변동 범위 카드(부채꼴 차트 · 기간 하이라이트 · `이 주에 판다면` · 성적)는 2026-11-11 시나리오 카드로 대체(`a048e9db`, `FE-REQ-064` FR-4) · FR-14 쏠림 신호 카드는 2026-11-17 삭제(`be959e5f`) · FR-7 해설 SSE 카드는 2026-11-11 은퇴(`FE-REQ-064` FR-2)
- **2026-11-17**: F008 슬라이스 24 2단계 — 실적 공시 줄(`FE-REQ-046` FR-3)
- **2026-11-10**: F017 v2 단계 1 — 해설 카드 막힌 모드 분기 삭제
- **2026-11-05**: 쿠키 세션 전환(`FE-REQ-013` FR-80) — 동작 변경 없음
- **2026-11-02**: 국내 증시 일정 추가(`FE-REQ-046` FR-1 · 2) · 해설 출처 링크(`FE-REQ-059`) · 투자 zone 이전(`FE-REQ-053`)
- **2026-10-28**: API 오류 정규화(`F000-api-error-normalize`) — 연결 실패 · 429 는 다시 부르지 않는다
- **2026-10-23**: 국내 주식이 범위 카드를 같이 씀(`FE-REQ-041` FR-23) · 막힘 문구 추가(`FC-REQ-020`)
- **2026-09-27**: 쏠림 신호 카드 추가 · 해설 카드 자리 유지 수정
