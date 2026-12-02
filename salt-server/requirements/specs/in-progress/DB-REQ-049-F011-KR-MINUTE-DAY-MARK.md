---
id: DB-REQ-049
feature: F011
area: db
kind: MIGRATION
title: "국내 5분봉 종목·일 원천 받음 표 kr_minute_day_mark"
priority: high
created: 2026-12-02
status: in-progress
source: salt-server/requirements/specs/in-progress/SRV-REQ-073-F011-KR-MINUTE-REFETCH.md
---

## Summary

`SRV-REQ-073` 의 표 몫. 국내 5분봉 보정이 원천을 마감 뒤 끝까지 받은 종목 · 날을 적어, 원천이 원래 덜 주는 날과 이미 받은 오늘을 회차마다 다시 받지 않게 한다.
기존 `price_fill_mark`(`DB-REQ-044` FR-2)는 종목마다 "이 시각 전은 물어봤다" 한 점(앞으로만)이라 1년 창 곳곳의 날 단위 구멍을 적을 수 없어 쓰지 않았다.

## FR

| FR | 내용 | 상태 |
|---|---|---|
| FR-1 | `20261202190000_kr_minute_day_mark` — `code` · `trade_date`(date) · `bars` int · `has_close` bool · `fetched_at` timestamptz(3), 기본 키 `(code, trade_date)`. 다른 인덱스 없음(읽기 = 종목 목록 + 날 범위 = 기본 키) | done(파일) · **미적용** |

## Acceptance Criteria

- [x] 새 표 하나 · 기존 표 무변경 — 원장 3종 행 손실 0(건드리지 않음)
- [x] 마이그레이션 SQL = `prisma migrate diff`(main 스키마 → 새 스키마) 출력
- [x] 사람 행 아님(user_id 없음) — 내 데이터 목록 · 등급 주석 대상 아님
- [x] 크기 — 유니버스 약 60 × 1년 개장일 약 250 ≈ 1.5만 행 · 1년 창 밖은 회차가 지움
- [ ] `npx prisma migrate deploy` 적용 — 작업 조건(DB 쓰기 금지)으로 미적용. 서버 재기동 **전에** 적용한다
- [x] 되돌리기 — `DROP TABLE "kr_minute_day_mark";` + `SRV-REQ-073` 코드 커밋 revert. 데이터 손실 없음(표는 다시 받기 판단만 담는다)

## Changelog

| 날짜 | 변경 |
|---|---|
| 2026-12-02 | 신규 in-progress(`fix/srv-req-073-minute-refetch`) — 마이그레이션 파일 · 모델. 적용 대기 |
