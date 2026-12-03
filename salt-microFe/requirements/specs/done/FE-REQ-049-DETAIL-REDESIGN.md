---
id: FE-REQ-049
feature: F004
area: frontend
kind: UI
title: "투자 > 종목 상세 > 본문 틀 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

코인과 국내 주식이 같이 쓰는 종목 상세 화면의 본문 틀 UI를 정의한다.

머리 아래에 알약 탭을 두고, 왼쪽에 흰 패널을 쌓고 오른쪽에 스크롤에 붙는 360px 열을 둔다. 1280px 미만에서는 한 열이 되고 오른쪽 열은 `내 거래` 탭이 된다.

---

## Layout Explanation

### 전체

| Property | Value |
|---|---|
| 순서 | 머리 (FE-REQ-049-02) → 알약 탭 → 본문 |
| 머리와 본문 Gap | 16px |
| 탭과 본문 Gap | 12px |

### 본문 열

| 폭 | 열 | Gap |
|---|---|---|
| 1280px 이상 | 왼쪽 남는 폭, 오른쪽 360px | 16px |
| 1280px 미만 | 1열 | 16px |

#### 오른쪽 열

| Property | Value |
|---|---|
| 위치 | sticky, 위 12px |
| Max Height | 화면 높이 − 24px, 넘치면 열 안에서 스크롤 |
| 1280px 미만 | `내 거래` 탭 안, 최대 폭 720px |

### 알약 탭

| Property | Value |
|---|---|
| Border Radius | 999px |
| Padding | 8px 12px |
| Typography | 14 / 600 |
| 글자색 | 선택 `desk.text1`, 나머지 `desk.text2` |
| 선택 바탕 | `desk.line`. 다른 탭을 고르면 바탕이 미끄러져 옮겨 간다 |
| 탭이 하나뿐 | 탭 줄 없음 |

### 패널

| Property | Value |
|---|---|
| Background | `background.white` |
| Border Radius | 16px |
| 테두리 | 안쪽 1px `desk.line` |
| Padding | 0 20px 20px (좁은 화면 0 16px 16px) |
| Gap | 12px |
| 머리 높이 | 최소 44px, 제목 왼쪽, 보조 정보 오른쪽 |
| 제목 | 13 / 600, `desk.text1` |
| 보조 정보 | 12 / 500, `desk.text2`, 고정폭 숫자 |

- 문장과 목록은 한 줄 최대 720px이다.
- 차트 색, 등락 색, 종목 아이콘은 바꾸지 않는다.

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 FE-REQ-049-02, -03 · FR-2 이 파일, FE-REQ-049-04 · FR-3, FR-4, FR-11 이 파일, FE-REQ-049-05, -07 · FR-5, FR-6 FE-REQ-049-05 · FR-7, FR-8 FE-REQ-049-06 · FR-9 FE-REQ-049-07 · FR-10 FE-REQ-049-05 · FR-12 FE-REQ-049-08
- **2026-11-26**: 한 장 패널 비교 막대 차오름과 해설 등장 방식 변경 (`FE-REQ-062`, `FE-REQ-079`)
- **2026-11-20**: 국내 호가와 투자자를 한 탭으로. 휴대폰 `/m` 대응과 코인 등락 기준 `당일` 표기 (`FE-REQ-072`, `FE-REQ-075`)
- **2026-11-19**: 알약 탭과 고정 열 구현, 완료 (`FE-REQ-047` 틀 반영). 첫 탭 `개요`에 차트와 한 장 패널을 합침
- **2026-11-17**: 4블록 화면 정리 (`FE-REQ-064` FR-12)
- **2026-11-10**: 판단은 숨기지 않고 늘 보임 (`FEATURE-017` v2, `ADR-010` v2, `ADR-011`)
- **2026-11-09**: 브라우저 탭 제목과 파비콘 구현
- **2026-10-30**: 신규
