---
id: SLICE-FE-MOBILE-GUEST-GLASS-1208
title: "루트 > 투자 > 휴대폰 게스트 상세 결함 슬라이스"
priority: low
labels: [슬라이스, 투자, 휴대폰, 결함]
created: 2026-12-08
status: done
---

## Summary

휴대폰 종목 상세를 로그인 없이 볼 때의 결함 넷을 고치는 슬라이스를 정의한다.

`SRV-REQ-256` 화면 검증에서 찾았다. 프론트만 바뀌고 BFF · 서버 계약은 그대로다.

---

## 범위

| 결함 | 증상 | 고침 | REQ |
|---|---|---|---|
| 패널 자리 빈 칸 | 게스트 휴대폰 상세에 흰 칸 48 만 | 데스크톱처럼 `SignInRequired` 유리막 | `FE-REQ-432` FR-1 · 2 |
| 국내 머리 빔 | 게스트 `/m/investments/005930` 이름 자리 코드 · 가격 `—` · 401 | 게스트 경로 목록에 `/m/investments` · `/m/coach` | `FE-REQ-432` FR-3 |
| 유리막 높이 | 막 140 이 위에 붙고 칸(480 · 320 · 360) 나머지가 빈 칸 — 데스크톱 포함 | 막이 칸을 채움 | `FE-REQ-432` FR-4 |
| 휴대폰 단추 32 | 누름 칸 44 미만 | 휴대폰만 44 | `FE-REQ-432` FR-5 |

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 휴대폰 유리막 높이 480 | 데스크톱 · 휴대폰 코치 리포트와 같은 값 | 휴대폰 상세 디자인을 다시 볼 때 |

---

## Changelog

- **2026-12-08**: 새로 씀 · done. 검증 `requirements/reports/checklists/FE-mobile-guest-glass-1208.md`
