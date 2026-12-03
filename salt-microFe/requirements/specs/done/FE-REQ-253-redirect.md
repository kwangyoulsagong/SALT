---
id: FE-REQ-253
split_from: FE-REQ-071
feature: F019
area: frontend
kind: ARCH
title: 휴대폰 > 데스크톱 주소에서 넘어오기 기능 정의
priority: high
labels: [기능 정의, 휴대폰]
created: 2026-11-20
revised: 2026-12-03
source: "ADR-012"
---

## Summary

휴대폰이 데스크톱 주소를 열 때의 이동 동작을 정의한다.

휴대폰의 문서 이동이면 짝이 되는 `/m` 화면으로 302 를 보낸다.

---

## Feature Description

### 판정

| 항목 | 조건 |
|---|---|
| 휴대폰 | `Sec-CH-UA-Mobile: ?1`. 헤더가 없으면 UA 의 `iPhone`/`Mobile`. 태블릿 제외 |
| 요청 | GET 이고 `Sec-Fetch-Mode: navigate` |
| 제외 | RSC, prefetch, prerender, API, 정적 파일, 봇, `/m` |
| 쿠키 | `view=desktop` 이 없다 |

---

### 대응표

| 데스크톱 | 휴대폰 |
|---|---|
| `/`, `/login` | `/m/login` |
| `/home` | `/m/home` |
| `/goals`, `/goals/{id}` | `/m/goals` 같은 뒤 경로 (`/goals/new`, `/goals/addgoals` 제외) |
| `/household` | `/m/household` |
| `/investments`, `/investments/{symbol}` | `/m/investments` 같은 뒤 경로 |
| `/coach/report` | `/m/coach/report` |

- 질의 문자열은 그대로 붙인다.
- 응답은 `Vary: User-Agent, Sec-CH-UA-Mobile` 과 `Cache-Control: private, no-store`.

---

### 데스크톱으로 보기

| 항목 | 동작 |
|---|---|
| `데스크톱 화면으로 보기` | `view=desktop` 쿠키를 30일 두고 데스크톱 주소로 보낸다 |
| `/m` 문서를 다시 열 때 | 쿠키를 지운다 |
| 짝 없는 데스크톱 경로 (768px 미만) | 안내 `데스크톱으로 이동해 주세요` (`FE-REQ-043`) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
