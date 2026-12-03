---
id: FE-REQ-022
feature: F003
area: fe
kind: UI
title: "투자 > 적립 > 화면 배치 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

투자 `/plan`(머리 메뉴 `적립`) 화면의 배치 UI를 정의한다.

이번 주 총액과 기록 폼 패널을 맨 위에 두고, 자산(비트코인, 코스피)마다 패널 하나, 맨 아래에 이번 달 합계와 월 적립액 패널을 나란히 놓는다. 오른쪽에는 투자 사이드가 붙는다.

---

## Layout Explanation

### 화면

| Property | Value |
|---|---|
| 화면 제목 | `적립` |
| 오른쪽 | 투자 사이드 |
| 블록 Direction | Vertical |
| 블록 Gap | 16px |
| 아래 Margin | 16px |

### 블록 순서

| 순서 | 패널 | 내용 |
|---|---|---|
| 1 | `이번 주 적립` | 총액 (FE-REQ-022-02), 연속 줄, 기록 폼 (FE-REQ-022-03) |
| 2 | 비트코인, 코스피 | 자산마다 하나 (FE-REQ-022-04) |
| 3 | 왼쪽 | 이번 달 적립 (FE-REQ-022-08), 원화 매수 비용 (FE-REQ-022-07) |
| 3 | 오른쪽 | 월 적립액 (FE-REQ-022-09) |

- 3번 두 패널은 같은 폭 2열이고 900px 이하에서는 1열이다.

### 패널

| Property | Value |
|---|---|
| Padding | 20px 24px 24px (640px 이하 16px 16px 20px) |
| Gap | 16px |
| Border Radius | 16px |
| Background | `background.white` |
| 테두리 | 안쪽 1px `desk.line` |
| 제목 | 18 / 24 bold, `text.primary` |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4, 70 FE-REQ-022-02 · FR-10~15 FE-REQ-022-04 · FR-20, 24~27, 30~34, 71, 73 FE-REQ-022-05 · FR-22, 23, 72 FE-REQ-022-06 · FR-40~45 FE-REQ-022-07 · FR-50~55 FE-REQ-022-02, -03 · FR-60~65 FE-REQ-022-09 · FR-74 FE-REQ-022-05, -07 · FR-75 FE-REQ-022-10 · FR-80~86 FE-REQ-022-08, -10 (화면 동작은 FE-REQ-023)
- **2026-11-20**: 설정 전 상태를 한 패널로 바꿈 (`feat/fe-req-048-home-card-preview`)
- **2026-11-19**: F003 v2 순서 3 구현. 화면을 `/plan` 하나로, 자산을 BTC와 코스피로 바꿈. 홈은 투자 카드 한 줄. 온보딩 3단계(FR-62), 국내주식 제외 안내(FR-63), Puell과 지표 지연 배지(FR-25~27), LLM 문장(FR-21), 실패 이력 링크와 접기(FR-12, 33, 73), 고정 사례(FR-31), 자동 매칭(FR-51)은 만들지 않음. 완료 판정 (`WEB-perf-req-close-slice.md`, 관측은 `FE-REQ-023` FR-16과 `OPS-001`, 성능은 `FE-REQ-025`)
- **2026-10-29**: 전수 조사
- **2026-09-21**: 수동 체크만 허용(`ADR-002`), 월 적립액만 편집, 이번 달 적립 합계 추가 (FR-51, 60~65, 80~86)
- **2026-09-09**: 신규
