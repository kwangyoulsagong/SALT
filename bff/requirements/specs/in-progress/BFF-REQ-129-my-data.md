---
id: BFF-REQ-129
split_from: BFF-REQ-046
feature: F015
area: bff
kind: API
title: "공통 > 내 정보 > 내보내기와 계정 삭제 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 공통]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

내 데이터 내보내기와 계정 삭제 API를 정의한다.

모든 서비스의 기록을 zip 하나로 내려주고, 비밀번호를 확인한 뒤 계정을 지운다.

---

## API Specs

### GET /api/app/me/data-scope

```json
{ "services": ["investment", "portfolio", "household", "savings", "content", "notification", "identity"] }
```

### GET /api/app/me/export

- 응답 `application/zip`, 파일 이름 `salt-my-data-{YYYY-MM-DD}.zip`.
- 안에는 `README.txt`, `all.json`, `{서비스}/{표}.csv`가 있다.

### DELETE /api/app/me

- Body `{ "password": "..." }`

```json
{ "deleted": { "savings": { "goals": 2 } }, "total": 2 }
```

#### Error

| 코드 | 경우 |
|---|---|
| 400 `PASSWORD_REQUIRED` | 비밀번호가 없다 |
| 401 | 토큰이 거절됨 |
| 서버의 4xx | 그대로 전달 |
| 502 `EXPORT_INCOMPLETE` | 서비스 하나라도 못 읽음. 일부만 담긴 파일은 주지 않는다 |
| 502 `ACCOUNT_DELETE_INCOMPLETE` | 삭제 중간에 실패. 다시 요청하면 남은 것을 지운다 |

---

## API Integration

### 1. 요청 조건

- 서비스 호출은 15초까지 기다린다. 파일은 서버에 저장하지 않는다.
- 삭제는 비밀번호로 삭제 허가를 받고, 서비스를 차례로 지우고, 계정을 마지막에 지운다.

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
