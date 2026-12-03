---
id: DB-REQ-049
feature: F011
area: db
kind: MIGRATION
title: "시장 > 국내 주식 > 5분봉 받음 표 스키마 정의"
priority: high
labels: [스키마 정의, 국내 주식]
created: 2026-12-02
revised: 2026-12-03
source: salt-server/requirements/specs/in-progress/SRV-REQ-073-kr-minute-refetch.md
---

## Summary

국내 5분봉 받음 표 `kr_minute_day_mark` 를 정의한다.

종목과 날마다 한 행이고, 원천을 마감 뒤 끝까지 받았을 때 받은 봉 수와 마감 분 봉 유무를 담는다. 보정이 이 표를 보고 다시 받을 날을 고른다 (SRV-REQ-073).

---

## Data Definition

### kr_minute_day_mark

| 컬럼 | 타입 | 설명 |
|---|---|---|
| `code` | text | 종목 코드 |
| `trade_date` | date | 거래일 |
| `bars` | int | 원천이 준 5분봉 수 |
| `has_close` | boolean | 마감 분(15:30, 수능일 16:30) 봉이 있었는가 |
| `fetched_at` | timestamptz(3) | 받은 시각 |

- PK 는 `(code, trade_date)` 이다. 다른 인덱스는 없다. 읽기는 종목 목록과 날 범위라 PK 로 충분하다.
- 사람 행이 아니다. `user_id` 가 없다.
- 크기는 유니버스 약 60종목 × 1년 개장일 약 250일, 1.5만 행 안팎이다. 1년 창 밖의 행은 보정 회차가 지운다.
- 되돌리기는 `DROP TABLE "kr_minute_day_mark";` 와 SRV-REQ-073 코드 되돌리기다. 표는 다시 받을지 판단만 담아 데이터 손실이 없다.

---

## Changelog

- **2026-12-03**: 새 형식으로 다시 씀
- **2026-12-02**: 새로 씀. 종목마다 시각 한 점만 적는 `price_fill_mark` (DB-REQ-044)로는 1년 창 곳곳의 날 단위 구멍을 적을 수 없어 표를 따로 둠
  - 구현: 마이그레이션 `20261202190000_kr_minute_day_mark`(새 표 하나, `prisma migrate diff` 출력과 같음), 모델 `KrMinuteDayMark`. 로컬 DB 는 12-02 에 적용함
