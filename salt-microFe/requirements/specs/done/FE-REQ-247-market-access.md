---
id: FE-REQ-247
split_from: FE-REQ-070
feature: F018
area: frontend
kind: FUNC
title: "투자 > 로그인 없이 보기 > 열리는 화면 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-11-10
revised: 2026-12-03
source: "`FEATURE-018` · `ADR-011` · 짝 `BFF-REQ-055` · `SRV-REQ-056`"
---

## Summary

로그인 없이 열리는 화면과 보이는 데이터의 범위를 정의한다.

---

## Feature Description

### 경로

| 구분 | 경로(아래 경로 포함) | 앱 메뉴 |
|---|---|---|
| 공개 화면 | `/`(그 자리만), `/login`, `/onboarding`, `/tips` | 숨김 |
| 게스트 화면 | `/investments`, `/search`, `/portfolio`, `/coach` | 그대로 |

- 두 구분 모두 세션이 끝나도 로그인 화면으로 보내지 않는다.

### 데이터

| 데이터 | 로그인 없이 |
|---|---|
| 시세, 국내 종목, 검색, 업종, 뉴스, 기사 본문, 변동 원인, 차트, 요약 | 조회한다 |
| 관심 종목, 보유, 코치 판단, 해설, 성적, 거래 | 조회하지 않는다 |

### 국내 주식

- 게스트에게도 국내 탭, 머리 메뉴, 표, 거래대금 상위가 보인다.
- 국내 실시간 시세도 받는다.

### 검색 로봇

| 경로 | 설정 |
|---|---|
| `/`, `/investments` | 허용 |
| `/search`, `/coach` | 차단 |

- 공개 화면에는 제목과 설명을 둔다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FE-REQ-070 에서 나눔. 대응은 그 파일의 Changelog
