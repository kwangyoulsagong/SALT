---
id: FE-REQ-180
split_from: FE-REQ-041
feature: F011
area: fe
kind: UI
source: pm/requirements/specs/in-progress/FEATURE-011-kr-stock-kis-failure-safety.md §화면/프론트엔드 영향 · §슬라이스 순서 3
title: "투자 > 국내 주식 상세 > 투자자별 순매수 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-10-08
revised: 2026-12-03
---

## Summary

투자자별 순매수 표의 UI를 정의한다.

최근 10거래일의 개인, 외국인, 기관 순매수를 표로 보이고 맨 위에 합계 줄을 둔다. 장중에는 표 위에 오늘 프로그램 순매수 한 줄이 놓인다.

---

## Layout Explanation

### 표

| Property | Value |
|---|---|
| 제목 | `투자자별 순매수` |
| 설명 | `최근 10거래일 · 순매수 금액 = 매수 − 매도` |
| 열 | `날짜` `개인` `외국인` `기관` |
| 합계 줄 | `10거래일 합계` — 맨 위, 굵게, `background.secondary` |
| 날짜 | `10/23` |
| 금액 | 부호 + 억 · 조 줄임 |
| 주식 수 | 셀 title `{n}주` |
| 색 | 순매수 `special.upDark`, 순매도 `special.downDark` |
| 셀 Padding | 6px 12px |
| 넘침 | 표만 가로 스크롤 |
| 아래 | `{날짜 시각} 수집 · 개장일 저녁에 하루 한 번 모아요` |

### 오늘 프로그램 순매수

| Property | Value |
|---|---|
| 문구 | `오늘 프로그램 순매수 · {시각} 기준` + 금액 |
| title | `매수 {금액} · 매도 {금액} · 순매수 {n}주` |
| 값 없음 | 줄 없음 |

### 상태

| 상태 | 표시 |
|---|---|
| 불러오는 중 · 꺼짐 · 없는 종목 | 섹션 없음 |
| 아직 안 모임 | `아직 모인 기록이 없어요. 개장일 저녁 6시 뒤에 채워져요.` |
| 못 받음 | `투자자별 순매수를 잠시 볼 수 없습니다.` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-041 에서 나눔
