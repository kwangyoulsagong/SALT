---
id: FC-REQ-051
split_from: FC-REQ-021
title: 예측 > 국내 증시 일정 > 실적 공시 반응과 예상 창 기능 정의
feature: F008
area: forecast
kind: DATA
priority: high
created: 2026-10-30
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

종목 실적 공시의 반응 통계와 다음 공시 예상 창을 정의한다.

서버가 모은 실적 공시를 뷰 `v_dart_earnings_export` 로 읽어, 그 종목의 반응과 공시 예상 기간을 낸다. 예측은 DART 를 직접 부르지 않는다.

---

## Feature Description

### 공시 종류

| 종류 | 정의 |
|---|---|
| `kr_earnings` | 결산(분기 끝)마다 실적 숫자가 처음 공개된 공시 하나. 손익구조 변경, 정기보고서 포함. 자회사, 전망, 정정, 월간 공시 제외 |
| `kr_ir` | 확정 실적 발표 일정(실적 발표가 목적인 IR, 결산실적공시 예고) |

- 반응은 `kr_earnings` 만 잰다.

---

### 시각

| 항목 | 값 |
|---|---|
| `kr_earnings` `event_at` | 접수일 00:00 KST(기준가는 공시일 전 거래일 종가) |
| `announced_at` | 처음 본 시각과 접수일 23:59:59 KST 중 이른 쪽 |
| `kr_ir` `event_at` | 본문 일시(모르면 09:00 KST) |

---

### 예상 창

| 항목 | 정의 |
|---|---|
| 대상 결산 | `as_of` 전 마지막 분기 끝(이미 공시했으면 다음 분기) |
| 표본 | 같은 유형(사업연도 결산, 분기)의 지연 일수만, 2016 부터 |
| 값 | 최소, 중앙, 최대 지연, 워크포워드 적중, 빗나간 결산 최근 3건, 법정 기한(+45일, +90일) |
| 표시 | 확정 일정이 없으면 "과거 공시일 기준 예상 창(확정 아님)". 한 날짜로 찍지 않는다 |

| 막힘 | 조건 |
|---|---|
| `insufficient_sample` | 표본 5 미만 |
| `not_judged` | 판정 3 미만 |
| `window_passed` | 창이 지남 |

- 대상은 국내 반응 대상 종목 중 서버 유니버스에 있는 종목이다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~10 이 파일 · FR-11~15 FC-REQ-051 · 데이터 계약 FC-REQ-052 (DB-REQ-034) · FEATURE-008 FR-69, FR-70
