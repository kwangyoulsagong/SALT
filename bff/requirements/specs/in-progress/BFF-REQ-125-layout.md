---
id: BFF-REQ-125
split_from: BFF-REQ-046
feature: F015
area: bff
kind: API
title: "공통 > 홈 > 카드 배치 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 공통]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

홈 카드의 순서와 숨김을 저장하는 API를 정의한다.

저장한 배치는 홈 응답의 `order`와 `hidden`이 된다.

---

## API Specs

### PUT /api/app/home/layout

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `order` | string[] | 예 | `savings` · `household` · `invest` · `tips` |
| `hidden` | string[] | 예 | 숨길 도메인 |

#### Response — 200

```json
{ "order": ["savings", "household", "invest", "tips"], "hidden": ["invest"] }
```

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 서버가 값을 거절 |
| 401 | 토큰이 없다 |

---

## API Integration

### 1. 요청 조건

- `order`에 빠진 도메인은 뒤에 붙여 보낸다.

### 2. Empty / Error

| 상태 | 홈의 결과 |
|---|---|
| 배치를 못 읽음 | 기본 순서 저축, 가계부, 투자 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 · 9 · 12 · 13 BFF-REQ-046 · FR-5 BFF-REQ-125 · FR-14 BFF-REQ-126 · FR-6 BFF-REQ-127 · FR-8 BFF-REQ-128 · FR-7 BFF-REQ-129 · FR-10 · 11 BFF-REQ-130
- **2026-11-26**: 홈 시장 영역 추가, 내 데이터 서비스에 `portfolio` 추가
- **2026-11-20**: 카드 미리보기, 빈 카드 첫 행동, 최근 기록, 다가오는 일 추가
- **2026-11-13**: 개인정보 화면과 사용 기록 API 추가
- **2026-11-12**: 내보내기와 계정 삭제 구현, 지워지는 범위를 BFF가 줌
- **2026-11-06**: 알림 설정, 홈 배치, 처음 시작 설정 구현. 옛 3단계 온보딩 410
- **2026-11-04**: 가계부 카드 추가
- **2026-11-02**: 홈을 카드 배열로 바꾸고 옛 홈 블록 응답 삭제
- 관련 문서: `FEATURE-015`, `ADR-005`, `FE-REQ-055`, `FE-REQ-048`, `SRV-REQ-045`, `SRV-REQ-048`, `BFF-REQ-027`, `BFF-REQ-045`
