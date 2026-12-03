---
id: FE-REQ-279
split_from: FE-REQ-010
feature: F000
area: fe
kind: UI
title: "투자 > 관심 종목 탭 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (C절 FR-20~29, D-2절 FR-40~46), pm/requirements/reports/feature-audits/2026-09-21-storyboard-gap.md
---

## Summary

투자 화면 관심 종목 탭의 UI를 정의한다.

추적 수 아래에 관심 종목의 현재가, 변동률, 자산군을 표로 보여 준다.

---

## Layout Explanation

### 표

| 열 | 내용 |
|---|---|
| `종목` | `★`, 로고, 이름, 심볼, `지연` 배지 |
| `현재가` | 모르면 `—` |
| `변동률` | 상승 `#FF2E55`, 하락 `#1677EE`, 부호 함께 |
| `자산군` | 회색 배지 |

| 요소 | 값 |
|---|---|
| 추적 수 | 표 위 `추적 {n} / {m}` |
| `지연` | 실시간이 아닌 저장 시세. 설명 풍선 `실시간이 아닌 저장 시세다` |
| `★` 접근성 이름 | `{이름} 관심 종목 추가/제거` |
| 판단 · 점수 열 | 없다 |

---

### 상태

| 상태 | 표시 |
|---|---|
| 로그아웃 | `관심 종목` 로그인 안내 유리막 |
| 불러오는 중 | 높이 40px 뼈대 8줄 |
| 실패 | `관심 종목을 불러오지 못했습니다.` |
| 비어 있음 | 빈 상자 그림, `관심 종목이 없습니다`, `실시간 차트에서 별을 눌러 추가하세요`, `종목 검색` 링크 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-30 · FR-31 · FR-35~37 · FR-65 · FR-102
