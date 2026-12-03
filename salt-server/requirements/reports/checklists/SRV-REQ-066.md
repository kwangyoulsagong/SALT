# SRV-REQ-066 체크리스트 — 실행 원장

| 항목 | 결과 | 근거 |
|---|---|---|
| 시험 | 12/12 | `src/shared/infrastructure/__tests__/runLedger.test.ts` |
| 서버 전체 | 통과 | `npm test` 2046 · `lint` · `build` · `test:layer-check` · Bash 로 쓴 파일 9개 레이어 훅 사후 실행 |
| 마이그레이션 | 충족 | `20261202150000_collector_run` — `migrate deploy` 적용 · 기존 표 변경 0 |
| 실측 | 충족 | 서버 · 뉴스 재기동(15:12) 뒤 server · news 행 · `kr-news-backfill` 위치 `10-27T00:36:51Z → 00:32:00Z` · 새 33 · skipped 1(부팅 회차와 겹친 cron) |
| 쓰기 비용 | 충족 | 30초마다 한 문장(`createMany`) · 배치 풀 · 정리는 하루 한 번 인덱스로 |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 수집 모니터가 이 표로 판정 | 모니터 앱이 아직 없다 | `OPS-006` 구현 |
| 30일 정리 실측 | 표가 오늘 생겼다 | 2027-01-01 뒤 `min(finished_at)` 확인 |
| 서버 밖 `forecast-runner` · BFF 워커 회차 | 다른 프로세스(예측은 `forecast.job_run` 이 이미 있다 · BFF 는 `bff/**`) | BFF 정상 신호 REQ |

## 2026-12-02 회차 안의 회차(`SRV-REQ-073` FR-4)

- [x] 빌린 락 안쪽 진척이 바깥 행에도 — `runLedger.test.ts` 3(얹기 · 실패 · 건너뜀 · 바깥 없음) · 변이 3/3
- [ ] 실 원장에서 `kr-minute-backfill-after-close` 행 `remaining` 이 차는지 — 서버 재기동 금지(작업 조건) → 재기동 뒤 다음 16:20 회차
- 근거: `salt-server/requirements/reports/checklists/SRV-REQ-073.md`
