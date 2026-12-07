---
id: FE-REQ-364
split_from: FE-REQ-046
feature: F008
area: frontend
kind: UI
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
title: "투자 > 시세 > 국내 요약 띠 > 다가오는 일정 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

국내 요약 띠의 다가오는 일정 UI를 정의한다.

`오늘의 시장` 상자에서 뉴스 자리에 가까운 국내 일정 3건을 보여 준다.

---

## Layout Explanation

### 목록

| Property | Value |
|---|---|
| 위치 | `오늘의 시장` 상자 안, 상승 · 보합 · 하락 막대 아래 |
| 개수 | 서버가 준 최대 3건 |
| 줄 | 일정 이름, 날짜 (`11.03(화)`), 남은 날 |
| 남은 날 | 서버 값. `오늘` 또는 `D-{n}` |
| 일정 없음 | 목록을 숨긴다 |

- 일정만 보여 준다. 과거 움직임 분포는 두지 않는다.
- 별도 일정 띠는 두지 않는다. 홈에도 두지 않는다.

---

## Changelog

- **2026-12-07**: 이 모양(`11.03(화)`)이 주요 사건 카드 날짜의 기준이 됨 — 포맷을 `@repo/web-shared/lib` `formatMonthDay` 로 옮겨 카드와 같이 씀(글자 그대로)
- **2026-12-07**: done — 2026-11-02 구현(`FE-REQ-050` 요약 띠 상자) 그대로(코드 변경 없음). 게스트 실데이터로 일정 3건 · 날짜 · 남은 날, 응답에서 일정을 비우면 목록 숨김을 실화면에서 닫음
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5 (FE-REQ-046 에서 나눔)
- **2026-11-02**: 지수 아래 일정 줄을 지우고 요약 띠 상자로 옮김(FE-REQ-050)
