---
id: SLICE-MONEY-F1-INVEST-ZONE-HOME-CARDS
title: 루트 > 홈 > 투자 앱 분리·도메인 요약 카드 슬라이스
priority: high
labels: [슬라이스, 루트]
created: 2026-11-02
status: done
revised: 2026-12-03
---

## Summary

투자 화면의 앱 분리와 셸 홈의 도메인 요약 카드 슬라이스를 정의한다.

투자 화면은 `packages/domain-invest` 와 `apps/web-investment` 에 있고, 셸 홈은 투자 코드를 읽지 않고 BFF 가 주는 도메인 요약 카드를 그린다.

---

## 범위

### 영역

| 영역 | 내용 |
|---|---|
| 프론트 | 공용 코드를 `@repo/web-shared` 로 옮기고 앱 공용 레이아웃, 투자 앱 조립 (FE-REQ-053) |
| 프론트 | 카드 계약, 셸 홈 카드, 문구 (FE-REQ-055) |
| BFF | `HomeSummaryCard[]` 조립. 800ms 제한, 손익률, 401 (BFF-REQ-046) |

### 동작

| 항목 | 값 |
|---|---|
| 서비스가 없는 도메인 | 카드를 내지 않는다 |
| 401 | 카드를 낮추지 않고 홈 요청이 401 이다 |
| 매입가 숨김 | 확인된 사용자에게만 |
| 설정 경로 | 코치 설정은 `/coach/settings`. 셸 `/settings` 는 계정 설정 |
| 보유 목록 | 코치 리포트 맨 위 `내 보유` |
| `@/` alias | 패키지 안에 그대로 두고 앱 `tsconfig` 에서 푼다. 셸은 도메인을 import 하지 않는다 |
| 로그인 표지 | `salt_signed_in` 쿠키를 셸 미들웨어가 본다. 토큰은 httpOnly 쿠키다 (FE-REQ-013) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀. 토큰 보관을 현재 값으로 고침
  - 관련 번호: FE-REQ-053 FR-1~7 · FE-REQ-055 FR-1·2(일부)·8 · BFF-REQ-046 FR-1~4·9 이 파일
- **2026-11-02**: done
