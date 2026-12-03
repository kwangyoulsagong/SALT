---
id: FE-REQ-066
feature: F000
area: frontend
kind: UI
title: "검색 > 검색 모달 UI 정의 — 최근 검색 · 거래대금 상위 · 입력 중 결과 · 키보드(코인 · 국내)"
priority: medium
labels: [UI 정의, 검색]
created: 2026-11-09
revised: 2026-12-03
source: 사용자 2026-11-09 — "우리도 검색 국내 코인 둘 다 이 방식으로 바꾸고" · "이건 새 REQ 로". 리서치 `requirements/reports/research/2026-11-09-search-modal-header-nav.md`
---

## Summary

종목 검색 모달의 UI를 정의한다. 코인과 국내 종목을 한 검색창에서 찾고, 결과 · 추적(★) · 소유자 판정은 서버 · BFF 값을 그대로 보여 준다.

첫 화면에는 최근 검색과 거래대금 상위를, 입력하면 결과 탭과 옆 칸을 보여 준다. 키보드만으로 열고 · 고르고 · 이동하고 · 닫을 수 있다.

---

## Layout Explanation

### 여는 법 (FR-1)

| 방법 | 동작 |
|---|---|
| 머리 검색칸(200×32) 누름 | 모달을 열고 입력칸에 포커스 |
| `/` 키 | 입력칸 · 편집 중이 아닐 때만 열림 |
| `/search` 주소 | 모달이 열린 상태로 그린다 |

- 검색칸 · `/` 는 투자 zone 에서만 동작한다. 다른 zone 에는 검색칸이 없다.

### 틀 (FR-2)

#### Layout

| Property | Value |
|---|---|
| Width | 640px |
| Max Height | 600px |
| Top | 8px |
| Border Radius | 16px |
| Shadow | 두 겹 |
| Background | 흰색 |
| 배경 막 | 없음 |
| 스크롤 | 본문만 |

#### 검색칸

| Property | Value |
|---|---|
| Size | 616 × 40px |
| Border Radius | 10px |
| Typography | 15 / SemiBold |

#### 안내 바

| Property | Value |
|---|---|
| Height | 52px |
| 내용 | `↵ 이동` · `ESC 지우기` · `↑↓ 탐색` |
| 키 칩 | 28 × 24px |
| 표시 | 768 미만에서는 숨김 |

---

### 첫 화면 (FR-3)

#### 최근 검색 칩

| Property | Value |
|---|---|
| Height | 28px |
| Border Radius | 999px |
| Typography | 13 / SemiBold |
| 칩마다 | `×` 버튼 |
| 저장 | 이 기기에 저장 |

#### 거래대금 상위

| Property | Value |
|---|---|
| 제목 | `거래대금 상위` |
| 구성 | 코인 5 · 국내 5(소유자만) |
| 행 높이 | 44px |
| 행 구성 | 순번 → 종목 로고(32px) → 이름 → 등락률 |
| 이름 | 14 / SemiBold |
| 등락률 | 13 / SemiBold |
| 기준 시각 | `{시각} 기준` — 행 시세 시각 중 가장 늦은 것 |

#### 지금 뜨는 업종 (FR-8)

| Property | Value |
|---|---|
| 표시 대상 | 국내 소유자만 |
| 순서 | 업종 지수 등락률 순 |

---

### 입력 중 (FR-4)

#### 결과 행

| Property | Value |
|---|---|
| Height | 54px |
| 구성 | 종목 로고(30px) → 이름(일치 부분 강조) → 코드 → 현재가 → 등락률 → ★ |
| 코드 | 12 / Medium |
| 현재가 | 14 / SemiBold |
| ★ | 추적 카운터는 지금 그대로 |
| 등락 | 색 + 부호 글자. 작은 글자는 짙은 등락색 |

#### 묶음

| 묶음 | 표시 |
|---|---|
| 종목 | 코인 · 국내(소유자만). 자산군 칩 유지 |

#### 빈 결과

| 대상 | 표시 |
|---|---|
| 문구 | 해요체 한 줄 |

---

### 결과 탭 · 옆 칸 (FR-8)

#### 결과 탭

| Property | Value |
|---|---|
| 탭 | 전체 · 종목 · 업종 · 뉴스 · 지수 |
| 표시 | 결과가 있는 탭만 |
| 전체 탭 | 종목 5개 + `종목 더 보기` |

#### 옆 칸

| Property | Value |
|---|---|
| Width | 232px |
| 표시 | 768 미만에서는 숨김 |
| 나타나는 때 | 한 줄에 150ms 머문 뒤 |

| 고른 줄 | 옆 칸 내용 |
|---|---|
| 국내 종목 | 같은 업종 종목 |
| 코인 | 같은 기사에 함께 태그된 코인 |
| 업종 | 구성 종목 |

#### 줄을 고르면

| 줄 | 동작 |
|---|---|
| 종목 | 상세 화면으로 이동 |
| 뉴스 | 검색 모달을 닫고 뉴스 모달을 연다 |
| 업종 · 지수 | 국내 시세 표(`/investments?asset=kr_stock`)로 이동 |

---

### 키보드 (FR-5)

| 키 | 동작 |
|---|---|
| `↑` `↓` | 고른 행 이동. 끝에서 반대 끝으로 |
| `Enter` | 고른 행의 상세로 이동 |
| `Esc` | 1단계 입력 지우기 → 2단계 닫기 |
| `Home` `End` | 글자가 있으면 커서 이동 |

- 포커스는 항상 검색칸에 있다.
- 닫으면 연 자리로 포커스가 돌아간다.
- `/search` 에서 닫으면 투자 화면으로 간다.

### 접근성 (FR-6)

| 대상 | 표시 |
|---|---|
| 결과 수 | 화면 읽기 프로그램에 한 줄로 알림 |
| 등락 | 색 + 부호 글자 |
| 포커스 | 모달 안에 가둔다 |

### 휴대폰 (FR-7)

| 대상 | 표시 |
|---|---|
| 390 웹뷰 | 같은 내용 한 열 시트 |
| 안내 바 | 숨김(키보드 없음) |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음. Acceptance Criteria · 계약 영향 · 결정 기록은 아래 항목으로 옮겼다
  - 구현: 모달 `Modal size="search"`(640×600) · 런처 `SearchLauncher`(투자 zone 레이아웃, 모달은 하나) · 하이라이트 `@repo/core/search` `splitHighlight` · 키 `useSearchListKeys` + `moveActiveIndex` · `escapeStep` · 결과 줄은 ★ 칸이 있어 `role=grid` · `role=dialog` `aria-modal` `aria-live` · 키 `aria-activedescendant` · `role=option` · `aria-selected`(코드 12/500) · `initialFocusRef` 로 첫 포커스 · 390 웹뷰 358 폭 · 서버 `SRV-REQ-055` `dd0bbdcc` · BFF `BFF-REQ-054` `1110aa9b` · 이전 규칙 `FE-REQ-010` FR-76 · FR-77(자산군 칩) · `FE-REQ-011` FR-83(최근 검색 저장) · 판 면 흰색(`#FBFCFD` 토큰은 `FE-REQ-047` FR-14) · 로고 `AssetIcon` md 32
  - 확인(done 당시): 1024 · 1280 · 1440 · 1600 넘침 0 · 390 웹뷰 · axe 0 · 비소유자 국내 결과 0 · 투자 zone 번들 증가분 기록(`FE-REQ-029`). 검증 `reports/checklists/FE-REQ-066.md`
  - 결정(2026-11-09, 사용자): D2 배경 막 없음 · D3 `거래대금 상위` 정직한 라벨 · D4 2단계 포함(BFF · 서버 짝 REQ) · D5 `/search` 유지(모달을 연다)
  - 계약: 1단계 없음(기존 `/api/app/search` · 시장 개요 · 국내 표 정렬). 2단계 새 경로 `/api/app/search/{groups,rising-sectors,related}`(`BFF-REQ-054` ← `SRV-REQ-055`). 머리 검색칸 자리는 `FE-REQ-067` 결정을 따른다
- **2026-11-26**: 걸침 — `FE-REQ-062`(`feat/fe-req-062-interaction-motion`): 모달 · 시트 등장 길이를 옛 `transitions`(0.2 · 0.3s ease) → `motion` 토큰(`base` · `slow` · `easing.enter`)
- **2026-11-19**: `FE-REQ-047` 데스크톱 틀(`feat/fe-req-047-desktop-shell`)이 이 REQ 파일을 걸침 — 검색 모달 · 옆 칸 · 행 면 하드코딩을 토큰으로 — 값 같음. 교체 중 옆 칸 테두리가 따옴표 안 `${…}` 로 남아 CSS 가 깨졌던 것을 dev 화면에서 찾아 고침(머지 전)
- **2026-11-10**: in-progress → done — FR-8 `19539c95`(곁 칸 근거 정정 · 업종 이동 결정 — 사용자). 실화면에서 고친 것: 새 탭 줄 미선택 글자 대비(2단) · 뉴스 · 지수 줄 고를 때 곁 칸 안내 문구가 사실과 어긋남 · 이니셜 판 색 대비(공용 `e00053f8`, 주인 `FE-REQ-005`)
- **2026-11-10**: FR-1 정정 — 검색칸 · `/` 는 투자 zone 만(`FE-REQ-069` `f193c6aa`). 업종 · 지수 줄의 `?asset=kr_stock` 은 이제 머리 메뉴 "주식"과 같은 주소
- **2026-11-10**: F018 로그인 없이 시세 보기(`ADR-011` · 루트 `requirements/specs/done/F018-public-market-guest-slice.md`)가 이 REQ 의 파일을 걸침 — 이 REQ 의 FR 은 그대로, 바뀐 몫:
  - `salt-microFe/packages/domain-invest/src/entities/market/api/useSearchExtras.ts` — 시장 조회의 로그인 조건 제거(게스트 토큰으로 이어 봄)
  - `salt-microFe/packages/domain-invest/src/widgets/asset-search/ui/AssetSearchDialog.tsx` — 게스트 검색 결과 대기 결함(꺼진 관심 조회 `isPending`) 고침 · 주석 정정
- **2026-11-09**: 신규(to-do) — 실측 리서치와 함께
- **2026-11-09**: D2~D5 결정 기록 · to-do → in-progress — 1단계 FR-1~7: `f91a5061`(`Modal` `search` · 두 단계 ESC · 첫 포커스 · 가둠 안정화) · `fae4cf7b`(1원 밑 시세 "0" 표시 — 실화면에서 발견, 공용 `formatPrice`) · `b37bf890`(모달 · 런처 · 순위 · 키보드). 실화면 결함 셋 고침(최근 검색 저장 유실 · 결과 줄 단추 axe · 작은 등락 글자 대비)
- **2026-11-09**: 확인 2회차 `6a062b24` — 결함 넷 고침: `보유` 배지 퇴행(FR-4) · ★ · 칩에 포커스가 있으면 Esc 한 번에 닫힘(FR-5 — 모달 Esc 한 곳으로) · 다른 모달 위 `/` 로 겹쳐 열림(FR-1) · 비소유자 열 때마다 국내 404(FR-3)
