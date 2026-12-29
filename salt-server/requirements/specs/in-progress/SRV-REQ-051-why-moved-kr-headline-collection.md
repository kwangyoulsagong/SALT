---
id: SRV-REQ-051
feature: F016
area: server
kind: FUNC
title: "투자 > 왜 움직였나 > 국내 시황 · 공시 제목 수집 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

국내 시황과 공시 제목을 모으는 동작을 정의한다.

시장 전체를 한 번 호출해 관련 종목이 있는 제목만 저장한다. 본문은 저장하지 않는다.

---

## Feature Description

### 수집 주기

| 시간(한국) | 주기 |
|---|---|
| 07:00~20:00 | 2분 |
| 그 밖 | 30분 |

### 수집

| 항목 | 동작 |
|---|---|
| 호출 | KIS 종합 시황/공시(제목) `FHKST01011800`, 종목 칸을 비워 시장 전체 |
| 쪽 | 최신부터 받고, 받은 마지막 게시 시각에 닿을 때까지 최대 5쪽(한 쪽 40건) |
| 첫 수집 | 한 쪽만 |
| 저장 | 일련번호(유일), 제공처, 게시 시각, 제목, 대분류 코드, 관련 종목 |
| 버림 | 관련 종목이 없는 제목 |
| 공시 | 제공처 이름에 `공시`가 있음 |
| 광고성 | `KR_NEWS_PROMO_PATTERNS`에 맞으면 표시만 해 두고 화면에서 뺀다 |
| 글자 정리 | `0x1A`는 가운뎃점, 나머지 제어 문자는 띄어쓰기 |
| 보관 | 400일 |

### 놓친 구간

- 5쪽 안에 닿지 못하면 그 구간을 적어 두고 따로 메운다.
- 자정 입력은 전날 `235959`로 보낸다.

---

## Changelog

- **2026-12-29**: 지수 → 서킷브레이커 추정 → VI 가 현재가 회차에서 나와 매분 작업 `kr-market-status` 로 — 받는 값 · 순서 무변경(`SRV-REQ-265`)
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1 이 파일 · FR-2, FR-3, FR-6 `SRV-REQ-215` · FR-4, FR-5 `SRV-REQ-216` · FR-7, FR-8 `SRV-REQ-217` · FR-9~11 `SRV-REQ-218` · 읽기 `SRV-REQ-219` · FR-12 신선도는 `ops/salt.sh status`(`OPS-002`) · 남은 것: 시장 조치 실시간 수신, 사이드카, 외국인 · 기관 장중 추정
  - 관련: `ADR-009`, `ADR-011`, `BFF-REQ-040`, `BFF-REQ-051`, `BFF-REQ-052`, `BFF-REQ-053`, `DB-REQ-041`, `FC-REQ-027`, `FE-REQ-063`, `FE-REQ-065`, `FE-REQ-068`, `FE-REQ-075`, `FEATURE-011`, `SRV-REQ-040`, `SRV-REQ-052`, `SRV-REQ-054`, `SRV-REQ-055`, `SRV-REQ-058`, `SRV-REQ-061`, `SRV-REQ-064`, `SRV-REQ-065`, `SRV-REQ-066`, `SRV-REQ-071`
- **2026-12-02**: KIS 한도 짝 / 실행 원장 짝 / 1년 제목 백필 헛돌기
- **2026-12-01**: 국내 제목 구멍
- **2026-11-20**: 시세 등락 기준 바로잡기
- **2026-11-18**: `SRV-REQ-057` FR-9 짝
- **2026-11-16**: F017 v4 순서 5b-3 짝 / F017 v4 순서 3a 짝
- **2026-11-14**: `KrMoveSourceStore.newsTitlesForAiBody` 포트 · `MarketApi.krNewsTitlesForAiBody`
- **2026-11-13**: F017 v4 순서 1b 짝
- **2026-11-12**: F016 단계 D, 측정 태그 추가(`SRV-REQ-053` FR-6)
- **2026-11-11**: (1c): `feat/f017-s1c-collection`: `KisClient`
- **2026-11-10**: F018 로그인 없이 시세 보기, 검색 모달 2단계, 제목 글자 정리
- **2026-11-09**: 업종 지수 종가 회차 15:40 → 15:55 / 기사 본문 / 확인 2회차 / FR-1 읽기 / 단계 C done
- **2026-11-06**: in-progress / 단계 B done / 단계 B 확인 2회차 / FR-10 거래소 공지 뺌(공식 마켓 플래그만) / 결정 / 신규(to-do)
