---
id: SRV-REQ-048
feature: F015
area: server
kind: API
source: pm/requirements/specs/in-progress/FEATURE-015-shell-home-onboarding.md
title: "계정 > 셸 설정 · 온보딩 API 정의"
priority: high
labels: [API 정의, API 연동, 계정 · 알림]
created: 2026-10-30
revised: 2026-12-03
---

## Summary

고른 도메인, 온보딩 단계, 홈 카드 순서를 읽고 바꾸는 API를 정의한다.

사용자는 모으기, 쓰는 돈, 투자 중에서 고르고 고른 도메인의 첫 기록 하나를 하면 온보딩이 끝난다.

---

## API Specs

### GET /api/identity/shell

- 고른 도메인, 온보딩 단계, 홈 카드 배치를 준다.

#### Response — 200

```json
{
  "success": true,
  "message": "success",
  "data": {
    "chosenDomains": ["savings", "invest"],
    "choosableDomains": ["savings", "household", "invest"],
    "onboarding": { "nextStep": "first_input", "complete": false, "firstInputDomain": "savings" },
    "layout": { "order": ["savings", "household", "invest", "tips"], "hidden": ["household"], "saved": false }
  }
}
```

| 필드 | 설명 |
|---|---|
| `chosenDomains` | 고른 도메인. 고르기 전이면 `null` |
| `choosableDomains` | `savings`, `household`, `invest` |
| `onboarding.nextStep` | `choose_domains`, `first_input`. 끝났으면 `null` |
| `onboarding.firstInputDomain` | 고른 것 중 첫째 |
| `layout.order` | `savings`, `household`, `invest`, `tips` 네 카드의 순서 |
| `layout.hidden` | 숨긴 카드 |
| `layout.saved` | 저장한 배치인지 |

- 저장한 배치가 없으면 서버가 정한다. 순서는 위와 같고, 고르지 않은 도메인은 숨긴다. 아직 고르지 않았으면 숨김 없음.

### PUT /api/identity/shell/domains

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `domains` | string[] | O | `savings`, `household`, `invest` 중 하나 이상 |

#### Response — 200

- 셸 설정과 같은 모양.

#### Error

| 코드 | 경우 |
|---|---|
| `IDENTITY_DOMAIN_NOT_CHOOSABLE` | 고를 수 없는 값 |
| `IDENTITY_DOMAINS_EMPTY` | 하나도 없음 |

### POST /api/identity/shell/onboarding/finish

- 첫 입력으로 넘어갈 때나 나중에 하기를 누를 때. 두 번 불러도 처음 끝낸 시각이 남는다.

#### Response — 200

- 셸 설정과 같은 모양.

#### Error

| 코드 | 경우 |
|---|---|
| 409 `IDENTITY_ONBOARDING_NOT_READY` | 도메인을 고르기 전 |

### PUT /api/identity/shell/layout

#### Request Body

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `order` | string[] | O | 네 카드를 한 번씩 |
| `hidden` | string[] | O | 숨길 카드. 전부는 안 된다 |

#### Response — 200

- 셸 설정과 같은 모양.

#### Error

| 코드 | 경우 |
|---|---|
| `IDENTITY_HOME_LAYOUT_INVALID` | 모르는 카드, 순서에 빠짐이나 중복, 전부 숨김 |

---

## API Integration

### 1. 요청 조건

- 로그인한 사용자만 부른다.

### 2. 응답 → 화면 매핑

| 값 | 화면 |
|---|---|
| `onboarding` | 도메인 선택, 첫 기록 하나, 끝 |
| `layout` | 홈 카드 순서와 숨김(`FE-REQ-055`) |

### 3. 조회 동작

- 투자를 고르지 않으면 투자 질문은 한 번도 나오지 않는다.

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 처음 쓰는 사용자 | `chosenDomains: null`, 기본 배치 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| BFF | 셸 계약을 중계(`BFF-REQ-046`) |

### 6. 검증

- 고를 수 없는 값과 전부 숨김이 거절된다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 · 2 이 파일 · FR-3 · 4 SRV-REQ-048-02 · FR-5 SRV-REQ-048-03 · FR-6 · 7 SRV-REQ-048-04 · FR-8 · 9 SRV-REQ-048-05
- **2026-12-02**: `composition.ts` 파일만 걸침(`SRV-REQ-068` · `SRV-REQ-069` · `SRV-REQ-071` · `SRV-REQ-072`)
- **2026-11-14 ~ 11-26**: 다른 작업이 공용 파일만 걸침, 동작 변화 0(`SRV-REQ-028` · `SRV-REQ-053` · `SRV-REQ-057`~`059` · `SRV-REQ-062` · `SRV-REQ-063`, `DB-REQ-020` · `DB-REQ-022`, `BFF-REQ-052`, `FE-REQ-063` · `FE-REQ-064` · `FE-REQ-075`)
- **2026-11-13**: S3d: 분류 공개와 계측 완료. 분류 표 대신 표 주석(`MONEY-S3d-identity-classify-usage-slice`)
- **2026-11-12**: S3b · S3c: 계정, 토큰, JWKS, 내 데이터, 삭제. 24시간 만료 대신 저장 0, 이벤트 대신 BFF 순서(`MONEY-S3b-identity-accounts-slice`, `MONEY-S3c-identity-my-data-slice`). HS 코드와 비밀 삭제는 2026-11-27 예정
- **2026-11-06**: S2c · S3a: 알림과 셸 설정 완료, 옛 3단계 온보딩 은퇴(`MONEY-S2c-notification-slice`, `MONEY-S3a-identity-shell-slice`, `DB-REQ-040`)
- **2026-10-30**: 처음 씀(`FEATURE-015`). 휴대폰 소비처는 F019 `/m`(`ADR-012` · `ADR-003`)
- 참조: `RN-REQ-035`, `F010-coin-judgment-inputs-slice`, `MONEY-S4a-portfolio-plan-slice`, `SRV-REQ-061`, `F003-v2-s2-plan-server-slice`, `F006-alerts-screen-slice`, `F006-position-overview-slice`, `F006-coach-conversation-slice`, `SRV-REQ-059`, `F008-O3-agent-tools-slice`, `F008-slice24-kr-market-events-slice`, `F017-v4-stage5-ontology-slice`, `F017-v4-stage3-intraday-slice`, `SRV-REQ-058`, `F017-v2-stage4-tier-slice`
