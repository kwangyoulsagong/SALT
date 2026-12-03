---
id: SLICE-FE-069-INVEST-HEADER-PORTFOLIO
title: "투자 zone 머리 메뉴 · 왼쪽 레일 복원 · 포트폴리오 분리"
priority: high
labels: [F015, F004, frontend, slice, invest]
created: 2026-11-10
status: done
---

## Summary

.
리서치 `salt-microFe/requirements/reports/research/2026-11-10-invest-header-portfolio.md`(참고 증권 웹 둘 실측 · 공개 자료). FE 만 — BFF · 서버 무변경.

> **done 2026-11-10** — `FE-REQ-069`. `FE-REQ-067` D1 되돌림 · `FE-REQ-066` FR-1 정정 · `FE-REQ-054` FR-1 복원.

## 판단

1. **도메인은 레일, 머리는 그 도메인의 메뉴** — 참고 웹은 앱 하나가 투자뿐이라 머리 = 투자 메뉴다. 우리는 도메인이 넷이라 그 구조를 도메인 안 메뉴로 옮긴다
2. **보유는 따로** — 참고 웹 둘 다 최상위 메뉴. 이름은 "포트폴리오"(계좌 연동 없음 — "내 계좌" 아님)
3. **자산 종류 = 탭, 주소가 상태** — 코인 · 주식은 `?asset=` 하나로(머리 · 검색 모달 · 뒤로가기 같은 값)
4. **번들 원인은 커밋별 대조로** — +12 kB 가 이 작업이 아니라 아침 결함 수정이었다 → 늦게 싣기(`c914fe2e`)

## 커밋

| 커밋 | 몫 |
|---|---|
| `f193c6aa` | 레일 복원 · 머리 메뉴 · 검색칸 자리(zone 이 꽂음) · 투자 메뉴 판정(core) · 레지스트리 |
| `29b9a212` | 투자 머리 메뉴 · `/portfolio` · 자산군은 주소 · 리포트 정리 |
| `c914fe2e` | 뉴스 모달 늦게 싣기(`/investments` 166 → 156 kB) |

## Changelog

| 날짜 | 변경 |
|---|---|
| 2026-11-10 | 신규 · done |
