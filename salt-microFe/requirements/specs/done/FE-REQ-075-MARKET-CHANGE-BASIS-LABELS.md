---
id: FE-REQ-075
feature: F008
area: frontend
kind: FIX
title: "투자 > 코인 등락 · 범위 이름표 기능 정의 — 전일 대비 · 당일 범위 · 24시간 거래대금"
priority: high
labels: [기능 정의, 투자]
created: 2026-11-20
revised: 2026-12-03
source: "FE-REQ-074 검증 2회차 · 사용자 2026-11-20 \"베스트 케이스로\" · 짝 SRV-REQ-061"
---

## Summary

코인 등락 · 범위 · 거래대금 이름표를 사실대로 바로잡는다.

코인 등락(업비트 `signed_change_rate`)은 전일 종가 대비, 고저는 당일(오전 9시부터)이고, 진짜 24시간은 거래대금뿐이다. 서버 · BFF 계약 변경은 없다(값 그대로).

---

## Feature Description

### 코인 상세 머리 (FR-1)

| 항목 | 표시 |
|---|---|
| 범위 막대 | `당일 범위` |
| 거래대금 | `24시간 거래대금`(옆 범위와 창이 달라 이름에 적는다) |

### 검색 설명 (FR-2)

| 항목 | 표시 |
|---|---|
| 상세 | `전일 대비 {등락}` |
| 시세 목록 | `전일 대비 변동률` |

### 시세 요약 기준 (FR-3)

| 항목 | 값 |
|---|---|
| 기준 이름 | `SummaryChangeBasis.CryptoDay("crypto_day")`(이전 `Last24h("24h")`) |
| 머리 설명 | `전일 대비` |
| 등락 제목 | `전일 대비 … — 코인 하루는 오전 9시에 넘어가요` |

### 그 밖의 이름표 (FR-4)

| 항목 | 표시 |
|---|---|
| `wide_move` 칩 설명 | `전일 대비` 기준 |
| 판단 관찰 항목 `change24h` | `전일 대비 변화` |

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 확인: `check-types` 14 · `lint` 14 · `test` 7 통과 · 투자 zone 운영 빌드 · 1280 실화면(공개) `/investments/BTC` 머리 `당일 범위 · 24시간 거래대금` · 검색 설명 `전일 대비 −0.19%` · `/investments` 요약 패널 `전일 대비` · 화면에 `24시간` 0 · 페이지 오류 0
  - 배경: 화면이 `24시간 등락 · 24시간 범위 · 24시간 변동률` 이라 불렀다
- **2026-11-20**: 신규 · done — 짝 `SRV-REQ-061`. 루트 `requirements/specs/done/MARKET-change-basis-slice.md`
- **2026-11-20**: 신규 · done — 짝 `SRV-REQ-061`. 루트 `requirements/specs/done/MARKET-change-basis-slice.md`
