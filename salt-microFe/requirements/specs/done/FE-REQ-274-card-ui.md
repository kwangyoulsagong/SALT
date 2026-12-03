---
id: FE-REQ-274
split_from: FE-REQ-078
feature: F019
area: frontend
kind: UI
title: "휴대폰 > 홈 > 알림 설정 UI 정의"
priority: high
labels: [UI 정의, 휴대폰]
created: 2026-11-21
revised: 2026-12-03
status: done
source: "`FEATURE-019` FR-12"
---

## Summary

휴대폰 홈 알림 카드 UI를 정의한다.

홈 아래쪽 설치 안내 다음에 흰 둥근 카드가 있고, 제목 `알림`, 설명, 도메인별 이름 · 설명과 오른쪽 토글 줄이 세로로 놓인다.

---

## Layout Explanation

### 카드

| Property | Value |
|---|---|
| 위치 | `/m/home` 설치 안내 아래, `홈 화면 설정` 위 |
| Padding | 20px |
| Gap | 12px |
| Border Radius | 20px |
| Background | `background.white` |

| 요소 | 문구 | Typography | Color |
|---|---|---|---|
| 제목 | `알림` | 17 / 25.5 Bold | `neutral.800` |
| 설명 | `켠 알림은 이 휴대폰으로도 와요. 잠금 화면엔 금액 · 이름을 보이지 않아요` | 15 / 22.5 | `neutral.700` |

---

### 도메인 줄

| Property | Value |
|---|---|
| Min Height | 56px |
| Padding | 6px 0 |
| 이름 ↔ 토글 Gap | 12px |
| 이름 ↔ 설명 Gap | 2px |
| 줄 사이 | 1px `neutral.100` |

| 도메인 | 이름 | 설명 |
|---|---|---|
| 투자 | `투자` | `코치 판단이 바뀌면` |
| 저축 | `저축` | `목표에 닿으면` |
| 가계부 | `가계부` | `고정비가 지난번보다 오르면` |

| 요소 | Typography | Color |
|---|---|---|
| 이름 | 17 / 25.5 SemiBold | `neutral.800` |
| 설명 | 13 / 19.5 | `neutral.700` |

---

### 토글

| Property | Value |
|---|---|
| 그림 | 52 × 32px |
| 누르는 자리 | 56 × 44px |
| 화면 낭독기 이름 | `{도메인} 알림` |

---

### 안내 줄

| Property | Value |
|---|---|
| 내용 | 토글을 대신하는 이유, 또는 실패 문구 |
| Typography | 15 / 22.5 |
| Color | `neutral.700` |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-078 의 FR-1 모양이 이 파일
- **2026-11-21**: 측정 — 390 · 360 · 글자 2배에서 넘침 0, 13px 미만 글자 0
