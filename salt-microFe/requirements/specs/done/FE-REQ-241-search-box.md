---
id: FE-REQ-241
split_from: FE-REQ-067
feature: F015
area: frontend
kind: UI
title: "머리 > 검색창 UI 정의"
priority: medium
labels: [UI 정의, 내비]
created: 2026-11-09
revised: 2026-12-03
source: "리서치 `requirements/reports/research/2026-11-09-search-modal-header-nav.md` §2 · §6"
---

## Summary

머리 검색창 UI를 정의한다.

투자 영역 머리 오른쪽, 알림 벨 앞에 `/ 를 눌러 검색해요` 가 적힌 200×32px 옅은 입력창이 보인다.

---

## Layout Explanation

### 검색창

#### Layout

| Property | Value |
|---|---|
| 위치 | 머리 오른쪽, 알림 · 프로필 앞(오른쪽 간격 8px) |
| Size | 200 × 32px |
| Padding Left · Right | 12px |
| Gap | 6px |
| Border Radius | 8px |
| Background | `desk.line` |
| Border | 1px `desk.line` |
| 1023px 이하 | 숨김 |
| 투자 외 영역 | 없음 |

#### 글자

| 요소 | 문구 | Typography | Color |
|---|---|---|---|
| 키 | `/` | 12 / 16 Bold | `neutral.700` |
| 안내 | `를 눌러 검색해요` | 14 / 20 Medium | `neutral.700` |

- 화면 낭독기 이름은 `종목 검색 — / 를 눌러 검색해요`.

#### 상태

| 상태 | 표시 |
|---|---|
| Hover | 바탕 `rgba(2, 32, 71, 0.08)` |
| 키보드 초점 | 2px `border.focus` 외곽선, 간격 2px |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-067 의 FR-2 모양이 이 파일
- **2026-11-19**: 면 색을 토큰으로(`FE-REQ-047`)
- **2026-11-10**: 검색칸은 투자 영역만(`FE-REQ-069` FR-3)
