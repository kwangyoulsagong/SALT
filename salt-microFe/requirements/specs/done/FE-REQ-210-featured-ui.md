---
id: FE-REQ-210
split_from: FE-REQ-050
feature: F011
area: frontend
kind: UI
title: "투자 > 시장 요약 띠 > 대표 항목 UI 정의"
priority: high
labels: [UI 정의, 투자]
created: 2026-10-30
revised: 2026-12-03
status: done (2026-11-02)
---

## Summary

시장 요약 띠 왼쪽 대표 항목의 UI를 정의한다.

이름, 가격과 등락, 넓은 영역 차트, 고가, 저가, 거래대금을 위에서 아래로 보여 준다.

---

## Layout Explanation

### 항목

| Property | Value |
|---|---|
| Direction | Vertical |
| Padding | 8px 12px |
| Border Radius | `radius.base` |
| Hover(링크일 때만) | 바탕 `neutral[100]` |
| Focus | 2px solid `border.focus` |

#### 이름

| Property | Value |
|---|---|
| 로고 | 원형 18px. 로고가 없으면 두지 않는다 |
| Typography | 13 / 20 semibold, 한 줄 말줄임 |
| 태그 | `변동 큼`, 11 / 16, 바탕 `neutral[100]`, 글자 `neutral[700]`. 설명 `전일 대비 변동률이 기준보다 크다` |

#### 가격과 등락

| Property | Value |
|---|---|
| 가격 | `fontSizes.base` / 20 semibold, 고정폭 숫자 |
| 등락 | `+31,000 (+2.04%)` 형식, regular |
| 금액 없음 | `+2.04%` |
| 색 | 오름 `special.up`, 내림 `special.down`, 보합 `text.tertiary` |
| 폭이 모자람 | 금액만 말줄임. 변동률은 늘 보인다. 금액에 마우스를 올리면 전체 금액 |

| 시장 | 등락 설명(마우스 올림) |
|---|---|
| 코인 | `전일 대비 등락 금액과 변동률 — 코인 하루는 오전 9시에 넘어가요` |
| 국내 | `전일 종가 대비 등락과 변동률` |

#### 차트

| Property | Value |
|---|---|
| 종류 | 영역 스파크라인, 첫 값 점선 |
| Height | 77px |
| Width | 항목 폭 |
| 선 두께 | 1.6px |
| 값 없음 | 차트 없음 |

#### 아래 줄

| Property | Value |
|---|---|
| 항목 | `고가`, `저가`, `거래대금` |
| Gap | 10px |
| 라벨 | `fontSizes.sm` / 16, `text.tertiary` |
| 값 | `fontSizes.sm` / 16 semibold, `text.primary` |
| 거래대금 | 단위로 줄여 쓴다 |
| 값 없음 | 그 항목만 뺀다(0으로 쓰지 않는다) |

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-3 의 대표 항목
