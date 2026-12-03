---
id: SLICE-OPS-COLLECTOR-RUN
title: 운영 > 수집 실행 원장 슬라이스
priority: medium
labels: [슬라이스, 운영]
created: 2026-12-02
revised: 2026-12-03
---

## Summary

서버 수집 회차를 표에 남기는 슬라이스를 정의한다.

스케줄러와 뉴스 워커가 회차마다 `collector_run` 에 한 행을 남기고 진척을 보고한다. BFF 와 프론트는 바뀌지 않는다.

---

## 범위

| 항목 | 동작 |
|---|---|
| 기록 | 회차마다 한 행. 진척은 `reportRun` |
| 쓰기 | 30초 모아 쓰기 |
| 보존 | 30일 |
| 표 | `collector_run`(timestamptz, 상태 CHECK, 인덱스 2개) |
| 쓰임 | 전체 수집 모니터(OPS-006)가 읽는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: SRV-REQ-066, DB-REQ-047, OPS-006 은 이 파일
- **2026-12-02**: 슬라이스 작성. 로그가 재기동 때 지워져(11-20 ~ 12-02) 표 기록을 넣음
