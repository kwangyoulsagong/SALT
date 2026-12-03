---
id: BFF-REQ-130
split_from: BFF-REQ-046
feature: F015
area: bff
kind: API
title: "공통 > 내 정보 > 개인정보와 사용 기록 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 공통]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

저장하는 정보와 AI에 보내는 정보를 보여주는 API, 사용 기록 API를 정의한다.

서비스마다 저장하는 항목을 등급으로 묶어 내려준다.

---

## API Specs

### GET /api/app/me/privacy

```json
{ "services": [{ "service": "household", "unavailable": false, "groups": [{ "grade": "financial", "items": ["..."] }] }], "ai": { "personal": false, "jobs": [{ "about": "...", "inputs": ["..."] }] } }
```

| 필드 | 설명 |
|---|---|
| `groups[].grade` | `sensitive` · `financial` · `record` · `unknown` 순서 |
| `groups[].items` | 설명 문구. `unknown`은 표 이름 |
| `ai` | 투자 서비스를 못 읽으면 `null` |

### POST /api/app/me/usage

- Body `{ "domain": "...", "kind": "..." }`. 응답 204.

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 서버가 값을 거절 |
| 401 | 토큰이 없다 |

---

## API Integration

### 1. 요청 조건

| 호출 | 대기 시간 |
|---|---|
| 서비스별 항목 | 10초 |
| 사용 기록 | 3초 |

### 2. Empty / Error

| 상태 | 결과 |
|---|---|
| 서비스 하나 실패 | 그 서비스만 `unavailable: true` |
| 401 | 전체 401 |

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
