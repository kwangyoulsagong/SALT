---
id: FC-REQ-060
split_from: FC-REQ-030
title: 예측 > 수집 > 원천 상태와 바이낸스 현물 대상 기능 정의
feature: F010
area: forecast
kind: FIX
priority: high
created: 2026-12-02
source: requirements/specs/in-progress/OPS-006-collect-monitor-app.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

수집 원천의 성공·실패 기록 규칙과 바이낸스 현물 대상을 정의한다.

부분 실패는 성공으로 적고 메모를 남긴다. 바이낸스 현물 일봉은 현물에서 거래 중인 종목만 묻는다.

---

## Feature Description

### 원천 상태

| 상황 | 기록 |
|---|---|
| 전부 실패 | 실패 |
| 일부 실패 | 성공, `last_error` = "부분 실패 n/m: …" |
| 시도 없이 실패(키 없음) | 전체 실패 |
| 데이터랩 401, 403 | 전체 실패 |
| 성공 | `last_error` 는 이번 회차 메모(깨끗하면 NULL), `last_failure_at` 은 마지막 전체 실패 시각 |

- 대상 작업: `ingest_market`, `ingest_search`, `ingest_prices`, `events`, `backfill_whale`.
- 수집 모니터는 `last_success_at` 만 읽는다.

---

### 바이낸스 현물 대상

| 항목 | 값 |
|---|---|
| 목록 | 현물 `exchangeInfo?symbolStatus=TRADING` 의 USDT, 거래 중, 현물 허용 |
| 일봉 대상 | 업비트, 선물, 현물에 모두 있는 종목 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~2 이 파일 · FR-3~6 FC-REQ-060 · FR-7(잘못 기록된 원장 5행 삭제)은 수동 SQL 대기
