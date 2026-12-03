---
id: FE-REQ-079
feature: F017
area: frontend
kind: FEATURE
title: 투자 > AI 해설 > 지난 날 보기 UI 정의
priority: high
labels: [UI 정의, 투자]
created: 2026-11-26
revised: 2026-12-03
status: in-progress
source: "짝 `BFF-REQ-057` · `SRV-REQ-063`"
---

## Summary

AI 해설 지난 날 보기의 UI를 정의한다.

해설 상자 위에 `‹ 날짜 ›` 를 두고, 지난 날이면 쓴 시각, 칩 셋, 그날 원문, 돌아가기를 보인다.

---

## Layout Explanation

### 날짜 이동

| Property | Value |
|---|---|
| Gap | 4px |
| 버튼 | 최소 28 × 28px, 곡률 7, 13 / 20 semibold, `neutral.700` |
| 호버 | `neutral.100` |
| 비활성 | Opacity 40% |
| 날짜 | 최소 64px, 가운데, 12 / 16 semibold |
| 날짜 표기 | `오늘`, `11/25(수)` |
| 휴대폰 | 버튼 44 × 44px, 글자 13 |

---

### 지난 날

| 요소 | 값 |
|---|---|
| 머리 | `11/25(수) 15:40에 쓴 해설이에요 · 그 뒤 소식은 담지 않았어요` |
| 칩 | `그날 판단 {이름}`, `그날 종가 {등락률}`, `그 뒤 지금까지 {등락률}` |
| 판단 없음 | `그날 판단 기록 없음` |
| 칩 모양 | 흰 배경, 곡률 7, Padding 2px 8px, 12 / 18 semibold |
| 등락 색 | 오름 `special.up`, 내림 `special.down` |
| 본문 | 그날 원문 해설 상자 |
| 돌아가기 | `오늘 해설 보기`, 밑줄 글자 버튼 |

- 맞았던 날과 빗나간 날은 같은 모양이고 평가 문장이 없다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일, -02 · FR-2 이 파일 · FR-3,4 -02 · FR-5 이 파일, -02 · FR-6 -03 · FR-7 -02
- **2026-11-26**: 신규(`feat/ai-commentary-history`), FR-6 추가(움직임)하고 옛 FR-6 은 FR-7. 짝 `BFF-REQ-057` · `SRV-REQ-063`, `FEATURE-017`
