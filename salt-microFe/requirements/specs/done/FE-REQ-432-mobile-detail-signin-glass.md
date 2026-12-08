---
id: FE-REQ-432
feature: F017
area: frontend
kind: FIX
title: "투자 > 휴대폰 종목 상세 > 로그인 유리막 정의"
priority: low
labels: [UI 정의, 투자, 휴대폰, 결함]
created: 2026-12-08
---

## Summary

휴대폰 종목 상세에서 로그인하지 않은 사람에게 보이는 한 장 패널 자리를 정의한다.

로그인하지 않았으면 패널 자리에 로그인 유리막(`로그인한 사람만 볼 수 있는 칸이에요` · `로그인하고 다음 시나리오 보기`)을 둔다. 데스크톱 상세(코인 · 국내)와 같다.
휴대폰 투자 화면도 게스트 토큰을 먼저 받고, 유리막은 칸 높이를 채우며, 휴대폰 단추는 누름 칸 44 다.

---

## Background

- 2026-12-08 `SRV-REQ-256` 화면 검증 중 발견 — 게스트로 `/m/investments/BTC` 를 열면 머리 아래에 빈 흰 칸(높이 48 = 위아래 안쪽 24)만 있었다
- 원인: 한 장 패널(`ScenarioPanel`)은 로그아웃이면 `null` 을 그린다. 데스크톱은 패널을 `SignInRequired` 로 감싸 유리막을 그리는데(`SymbolAnalysis` · `KrScenario`) 휴대폰 본문(`DetailMobileBody`)에는 그 감싸기가 없었다
- 같은 화면에서 셋을 더 찾았다(main 에서도 같음)
  - 게스트 국내 상세 머리가 빔(이름 자리에 코드 · 가격 `—`) — 게스트 토큰을 먼저 받는 경로 목록(`GUEST_READABLE_PATHS`)에 휴대폰 경로가 없어 `/api/app/market/kr/:code` 가 401 로 끝났다
  - 유리막이 칸 높이를 못 채움 — 막이 내용 높이(140)로 위에 붙고 `minHeight`(480 · 320 · 360) 나머지가 빈 칸. 데스크톱 상세 · 코치 리포트 · 적립 · 휴대폰 코치 리포트 전부
  - 휴대폰 유리막 단추 높이 32 — 휴대폰 누름 칸 44 미만(`mobile-design.md` 점검)

---

## Layout Explanation

### 한 장 패널 자리

| 상태 | 표시 |
|---|---|
| 로그인함 | 한 장 패널 그대로(변경 없음) |
| 세션 확인 전(수화 중) | 한 장 패널 자신의 대기 모양 — 로그인한 사람에게 유리막이 비치지 않는다(`SignInRequired` 규칙) |
| 로그인 안 함 | 흰 섹션 안에 로그인 유리막, 높이 480 · 단추 `로그인하고 다음 시나리오 보기` → 휴대폰 로그인(돌아올 주소 포함) |
| 패널 청크 실패 | 패널 칸만 실패 한 줄(기존 `BlockBoundary` 그대로) — 머리는 남는다 |

---

## Requirements

- FR-1: 휴대폰 상세의 한 장 패널은 `SignInRequired`(what `다음 시나리오`, 높이 480)로 감싼다 — 데스크톱 상세와 같은 말 · 같은 높이
- FR-2: 코인 · 국내 상세 둘 다 같다(같은 본문)
- FR-3: 게스트 화면 경로(`GUEST_READABLE_PATHS`)에 휴대폰 투자 화면 `/m/investments` · `/m/coach` 를 넣는다 — 첫 호출 전 게스트 토큰 · 죽은 세션에 로그인으로 안 보냄이 데스크톱과 같다
- FR-4: 유리막(`SignInGlass`)은 홀로일 때 `minHeight` 를 채우고 내용은 가운데 — 모든 소비처
- FR-5: 휴대폰(`/m`) 유리막 단추 높이 44, 데스크톱 32 그대로

## Acceptance Criteria

- 게스트 `/m/investments/BTC` · `/m/investments/005930` 390 · 360 에서 유리막과 로그인 단추가 보이고 빈 흰 칸이 없다
- 단추를 누르면 휴대폰 로그인으로 가고 로그인 뒤 그 상세로 돌아온다
- 로그인한 사람은 패널이 그대로다
- 게스트 휴대폰 국내 상세 머리에 종목 이름 · 가격이 나오고 401 이 없다
- 유리막 막 높이 = 칸 높이(데스크톱 · 휴대폰 소비처 전부)

## Out of Scope

- 유리막 아래 흐린 모양(`placeholder`) — 데스크톱도 두지 않는다

---

## Changelog

- **2026-12-08**: 새로 씀 · 구현 · done
- 구현: 웹 `salt-microFe/packages/domain-invest/src/mobile/investment-detail/ui/DetailMobileBody.tsx` · `salt-microFe/packages/domain-invest/src/mobile/investment-detail/model/messages.ts` · `salt-microFe/packages/core/src/auth/keys.ts` · `salt-microFe/packages/core/src/auth/publicPath.test.ts` · `salt-microFe/packages/ui/src/SignInGlass/SignInGlass.tsx` · `salt-microFe/packages/ui/src/SignInGlass/styles/signInGlass.css.ts` · `salt-microFe/packages/web-shared/src/ui/SignInRequired/SignInRequired.tsx` · `salt-microFe/packages/web-shared/src/ui/SignInRequired/signInRequired.css.ts`
  - 검증: `salt-microFe/requirements/reports/checklists/FE-REQ-432.md`
