---
id: FE-REQ-264
split_from: FE-REQ-073
feature: F019
area: frontend
kind: UI
title: "휴대폰 > 홈 > 설치 안내 카드 UI 정의"
priority: medium
labels: [UI 정의, 휴대폰]
created: 2026-11-20
revised: 2026-12-03
source: "ADR-012"
---

## Summary

휴대폰 홈의 설치 안내 카드와 추가하는 법 시트의 UI를 정의한다.

홈 아래쪽에 흰 카드 한 장으로 제목, 설명, 버튼, 닫기를 보여 준다. iOS는 버튼을 누르면 그림과 세 단계가 담긴 시트가 열린다.

---

## Layout Explanation

### 위치

| Property | Value |
|---|---|
| 화면 | 홈 |
| 순서 | `다가오는 일` 아래, 알림 카드와 `홈 화면 설정` 알약 위 |

### 카드

| Property | Value |
|---|---|
| Direction | Vertical |
| Gap | 12px |
| Padding | 20px |
| Border Radius | 20px |
| Background | `background.white` |

#### 머리

| 요소 | 값 |
|---|---|
| 제목 | `홈 화면에 추가하기`, 휴대폰 body bold, `neutral[800]` |
| 닫기 | ✕ 아이콘 20px, 누르는 영역 44 × 44px, `neutral[500]`, 이름 `설치 안내 닫기` |

#### 설명

| Property | Value |
|---|---|
| Text | `앱처럼 바로 열고, 연결이 끊겨도 마지막으로 본 숫자를 볼 수 있어요` |
| Typography | 휴대폰 desc |
| Color | `neutral[700]` |

#### 버튼

| 대상 | 문구 | 모양 |
|---|---|---|
| Android | `홈 화면에 추가` | `Button` md, weak, 전체 폭 |
| iOS | `추가하는 법 보기` | `Button` md, weak, 전체 폭 |

---

### 추가하는 법 시트 (iOS)

| Property | Value |
|---|---|
| 제목 | `홈 화면에 추가하는 법` |
| 모양 | 떠 있는 시트. 좌우와 아래 10px 띄움, Border Radius 32px |
| Gap | 16px |
| 그림 | `Illustration` `addToHome`, md, 가운데. 이름 `공유 버튼과 홈 화면에 추가 메뉴` |
| 버튼 | `닫기`, md, 전체 폭 |

| 순서 | 단계 문구 |
|---|---|
| 1 | `아래쪽 공유 버튼을 눌러요` |
| 2 | `‘홈 화면에 추가’를 골라요` |
| 3 | `오른쪽 위 ‘추가’를 눌러요` |

- 단계는 번호 목록이고 휴대폰 body, `neutral[800]`, Gap 8px이다.

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-4 의 모양
