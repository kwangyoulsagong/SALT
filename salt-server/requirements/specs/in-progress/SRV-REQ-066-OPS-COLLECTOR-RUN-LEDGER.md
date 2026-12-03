---
id: SRV-REQ-066
feature: OPS
area: backend
kind: FEATURE
title: "플랫폼 > 실행 원장 스키마 정의 — 스케줄 회차마다 한 행(성공 · 실패 · 건너뜀 · 진척), 로그가 사라져도 수집이 돌았는지 남는다"
priority: high
labels: [스키마 정의, 플랫폼]
created: 2026-12-02
revised: 2026-12-03
status: in-progress
source: "OPS-006 딥리서치(서버 실행 원장은 서버 변경이라 사용자 결정) → 사용자 \"네 베스트케이스로\" (2026-12-02)"
---

## Summary

스케줄 회차마다 한 행을 남기는 실행 원장 `collector_run`(`DB-REQ-047`)의 데이터와 쓰기 규칙을 정의한다. 수집이 도는지를 로그로만 알았고 로그는 재기동 때 지워졌다(11-20 ~ 12-02, `OPS-007`). 로그로는 "안 돌았다"를 볼 수 없다 — 줄이 없을 뿐이다.

스케줄러 락(`shared/infrastructure/scheduler.ts` `guarded`)이 회차마다 시작 · 끝 · 상태(ok · failed · skipped) · 걸린 시간 · 유스케이스가 얹은 진척(새 행 · 백필 위치 전/후 · 남은 양 · 메모) · 오류를 남긴다. 뉴스 워커(`setInterval`)도 같은 표에 `process = news` 로 남긴다. 수집 모니터(`OPS-006`)가 이 표를 읽는다 — 예측의 `forecast.job_run` 과 같은 자리다.

## Data Definition

### 서비스 · 단계 · 테이블 · BFF (msa §1)

| 질문 | 답 |
|---|---|
| ① 서비스 | 횡단 인프라(`shared/infrastructure` 스케줄러, 이전 시 `market-ingest` 와 함께) |
| ② 단계 | Express |
| ③ 테이블 | 새 표 `collector_run` — 주인은 이 서버(사람 행 아님) |
| ④ BFF | 무변경 |

### 회차 기록 (FR-1)

| 상태 | 남기는 것 |
|---|---|
| ok | 스케줄러 락이 회차마다 `recordRun` — 성공 |
| failed | 오류 이름 · 메시지 300자. 다시 던져 기존 로그 그대로 |
| skipped | 락에 막힘 |

### 진척 보고 (FR-2)

- `shared/lib/runReport` `reportRun` — 유스케이스는 원장을 모르고 지금 회차 칸에 값만 얹는다.
- AsyncLocalStorage 를 쓴다. 회차 밖이면 무시한다. 겹친 회차는 섞이지 않는다.

### 쓰기 방식 (FR-3)

| 항목 | 내용 |
|---|---|
| 원칙 | **회차마다 쓰지 않는다** — 버퍼에 모아 30초마다 `createMany` 한 문장(배치 풀) |
| 쓰기 실패 | 버퍼에 남겨 다음에 쓴다 |
| 상한 | 5,000(오래된 것부터 버리고 셈) |
| 박동 | 느린 쓰기 위에 겹침 0 |

### 보존 (FR-4)

- 30일 보존. 기동 10분 뒤 처음, 그 뒤 하루마다 `deleteMany(finished_at < now − 30일)`.

### 진척을 얹는 곳 (FR-5)

| 곳 | 진척 |
|---|---|
| 국내 제목 1년 백필 | 위치 전/후 · 새 건수 |
| 국내 전 종목 일봉 | 남음 · 봉 |
| 국내 5분봉 보정/큰 백필 | 남음 · 시세 창 |
| 코인 5분봉 따라잡기 | 남음 · 봉 |
| 뉴스 수집 | 새 기사 |

### 뉴스 워커 회차 (FR-6)

- 회차 이름: `news-crawl` · `news-gap-refill` · `news-dart` · `news-dart-earnings` · `news-dart-refetch` · `news-ai-body`.
- 종료 때 남은 행을 2초 안에 쓰고 나간다.

## Changelog

- **2026-12-03**: 스펙 형식 개편(`requirements/SPEC-TEMPLATE.md`) — 내용 변경 없음
  - 확인: FR-1~6 done · 구현 · 실측(2026-12-02)
  - 확인(수용 기준): `runLedger.test.ts` 12 — 성공 · 실패 · 회차 밖 · 겹친 회차 · 건너뜀 · 락 경유 · 모아 쓰기 · 실패 보존 · 상한 · 박동 겹침 · 정리 주기 · 마이그레이션 모양 [x]
  - 확인(수용 기준): 서버 `npm test` 2046 · `lint` · `build` · `test:layer-check` · Bash 로 쓴 파일 레이어 훅 사후 실행 [x]
  - 확인(수용 기준): 실측 — 마이그레이션 적용 · 서버 · 뉴스 재기동 뒤 `collector_run` 에 server · news 행. `kr-news-backfill` 회차 위치 `10-27 00:36:51Z → 00:32:00Z` · 새 33 · "2쪽" · 부팅 회차와 겹친 cron 회차는 skipped [x]
  - 확인(수용 기준): 수집 모니터가 이 표로 판정 — `OPS-006` 구현 [ ]
- **2026-12-02**: 신규 · FR-1~6 구현 · 실측
