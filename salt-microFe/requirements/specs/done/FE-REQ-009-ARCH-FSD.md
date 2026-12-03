---
id: FE-REQ-009
area: fe
kind: ARCH
title: "공통 > 프론트 구조 > 레이어 구조 정의"
priority: critical
labels: [구조 정의, 공통, architecture, fsd, refactoring, layer-check, migration]
created: 2026-09-09
revised: 2026-12-03
decision: requirements/decisions/ADR-001-microfrontend-replacement.md
reference: https://feature-sliced.design/kr/docs/guides/tech/with-nextjs
---

## Summary

프론트 코드의 레이어 구조를 정의한다.

코드는 `shared` → `entities` → `features` → `widgets` → `pages` → `app` 6개 레이어로 나눈다. 화면 하나를 고칠 때 같은 이름의 슬라이스 폴더를 열면 타입, 조회, 표시 코드가 그 안에 모여 있다.

---

## Requirements

### 레이어

| 순서 | 레이어 | 두는 것 |
|---|---|---|
| 0 | `shared` | 도메인과 상관없는 코드. `@repo/web-shared` 패키지 |
| 1 | `entities` | 타입, 조회, 표시 전용 컴포넌트 |
| 2 | `features` | 사용자가 하는 동작과 저장 요청 |
| 3 | `widgets` | 여러 조각의 조합 |
| 4 | `pages` | 위젯 배치와 주소 값 해석 |
| 5 | `app` | 앱 초기화(프로바이더, 전역 스타일, Route Handler 로직) |

- 의존은 아래 레이어로만 향한다.
- 같은 레이어의 다른 슬라이스는 가져오지 않는다. 둘이 같이 쓰는 것은 아래 레이어로 내린다.
- 도메인 패키지의 `mobile` 레이어는 `pages` 와 같은 높이다. `pages` 를 가져오지 않는다.

---

### 코드 위치

| 위치 | 두는 레이어 |
|---|---|
| `apps/web/src` | 셸의 6개 레이어 |
| `packages/domain-{invest, savings, household, tips}/src` | `entities`, `features`, `widgets`, `pages`, `mobile` |
| `packages/web-shared/src` | `shared` (`api`, `config`, `i18n`, `lib`, `model`, `ui`)와 공용 레이아웃 `layout` |
| 도메인 zone 앱(`apps/web-*`) | 라우팅과 설정만. `entities`, `features`, `widgets` 를 두지 않는다 |

- 도메인 패키지끼리는 가져오지 않는다. 도메인 사이는 URL 링크와 BFF 응답으로만 잇는다.
- 셸은 도메인 패키지를 가져오지 않는다.
- 휴대폰 zone(`apps/web-mobile`)은 도메인 패키지의 `mobile` 진입점만 가져온다.

---

### 슬라이스

| 항목 | 요구 |
|---|---|
| 세그먼트 | `model`(타입, enum, 상수, store, 문구), `api`(조회와 저장), `ui`, `lib` |
| 공개 입구 | 슬라이스마다 `index.ts`. 밖에서는 이 입구로만 가져온다 |
| `entities` 의 `ui` | 표시 전용. 이벤트는 prop 으로 받고 그 안에서 저장 요청을 부르지 않는다 |
| `entities` 의 `api` | 조회만. 저장 요청은 `features` 에 둔다 |
| `features` 이름 | 동사로 시작한다 (`record-transaction`, `add-goal`, `toggle-watchlist`) |
| `widgets` | 조합만. 비즈니스 로직이 생기면 `features` 로 내린다 |
| `pages` | 위젯 배치와 주소 값 해석까지만 |
| `app` | 화면을 두지 않는다 |

- `shared/ui` 에 컴포넌트를 만들기 전에 `@repo/ui` 를 먼저 확인한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~10, FR-17~19 이 파일. FR-11~16 FE-REQ-009-02. 슬라이스 목록 FE-REQ-009-03. FR-20~26 FE-REQ-009-04. FR-40~44 FE-REQ-009-05. FR-30~38(이관 순서와 화면 동일 확인)은 이관이 끝나 본문에서 뺐다
- **2026-11-26**: feature `browse-explanation-days` 등록 (`FE-REQ-079`)
- **2026-11-20**: 휴대폰 zone 과 `mobile` 레이어 규칙 추가, `apps/mobile` 규칙 삭제 (`FE-REQ-071`, `FE-REQ-072`, `FE-REQ-060`, `ADR-012`)
- **2026-11-19**: 페이지 `plan`, 위젯 `weekly-plan` 등록
- **2026-11-18**: 페이지 `portfolio-transactions`, `alerts`, `coach-chat` 등록
- **2026-11-13**: 슬라이스 `read-privacy`, `scenario-panel` 등록, `explain-symbol` 삭제 (`FE-REQ-064`)
- **2026-11-12**: feature `export-my-data`, `delete-account` 등록
- **2026-11-11**: feature `check-trade-odds` 등록
- **2026-11-10**: 페이지 `portfolio` 등록 (`FE-REQ-069`, `ADR-011`)
- **2026-11-06**: 셸 슬라이스 `choose-domains`, `arrange-home` 등록. 옛 3단계 온보딩은 은퇴 (`FE-REQ-055`)
- **2026-11-05**: 금융 팁과 가계부 슬라이스 등록, lint `no-client-enum-export` 추가
- **2026-11-04**: 가계부 슬라이스 등록, lint `no-render-read` 추가 (`DEV-001`)
- **2026-11-03**: 저축 슬라이스 등록 (`FE-REQ-054`)
- **2026-11-02**: 도메인 축 규칙 추가, `shared` 를 `@repo/web-shared` 로 옮김, `web-tax` 삭제 (`FE-REQ-052`, `FE-REQ-053`, `ADR-005`)
- **2026-10-30**: 위젯 `asset-search` 등록
- **2026-10-29**: 전수 조사 정정. `packages/mocks` 는 없다
- **2026-09-09**: 신설 (`ADR-001`, `FE-REQ-007`, `FE-REQ-008`, `SRV-REQ-006`)
