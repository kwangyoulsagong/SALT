---
id: FE-REQ-410
split_from: FE-REQ-063
feature: F016
area: frontend
kind: UI
title: "투자 > 국내 종목 > 투자자별 순매수 > 오늘 프로그램 순매수 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

투자자별 순매수의 오늘 프로그램 순매수 줄 UI를 정의한다.

투자자별 순매수 제목 아래, 일별 표 위에 장중 누적 값 한 줄을 보여 준다. 장중 외국인과 기관 값은 보여 주지 않는다.

---

## Layout Explanation

### 줄

| Property | Value |
|---|---|
| 배치 | 라벨 왼쪽, 값 오른쪽, 좁으면 줄바꿈 |
| 여백 | 10px 12px |
| 모서리 | 8px |
| 배경 | 보조 배경색 |
| 라벨 | `오늘 프로그램 순매수 · HH:MM 기준` |
| 값 | `+` 또는 `−`와 줄인 원 단위, 굵기 600, 상승·하락 색 |
| 툴팁 | `매수 {금액} · 매도 {금액} · 순매수 {±수량}주` |

### 상태

| 상태 | 표시 |
|---|---|
| 장 전, 휴장, 조회 실패 | 줄 없음. 0으로 그리지 않는다 |
| 갱신 | 5분마다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-5 이 파일
- **2026-11-19**: 투자자 수급이 상세의 탭 안으로 이동(`FE-REQ-049`)
- **2026-11-06**: 구현
