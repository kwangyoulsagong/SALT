---
id: BFF-REQ-127
split_from: BFF-REQ-046
feature: F015
area: bff
kind: API
title: "공통 > 온보딩 > 도메인 선택 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 공통]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

처음 시작 설정 API를 정의한다.

관심 도메인을 고르고, 첫 기록 화면 주소를 받고, 설정을 끝낸다.

---

## API Specs

### GET /api/app/onboarding

#### Response — 200

```json
{ "nextStep": "choose_domains", "complete": false, "choices": [{ "domain": "savings", "selected": false }], "firstInput": null }
```

| 필드 | 설명 |
|---|---|
| `nextStep` | `choose_domains` · `first_input` · `null` |
| `choices[].domain` | `savings` · `household` · `invest` |
| `firstInput.href` | 저축 `/goals/new`, 가계부 `/household/new`, 투자 `/investments` |

### PUT /api/app/onboarding/domains

- Body `{ "domains": ["savings"] }`. 응답은 위와 같다.

### POST /api/app/onboarding/finish

- Body 없음. 응답은 위와 같다.

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 토큰이 없거나 거절 |

---

## API Integration

### 1. 요청 조건

- 서버 `/identity/shell`을 부른다.
- 옛 `GET /api/app/onboarding/status`는 410이다.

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
