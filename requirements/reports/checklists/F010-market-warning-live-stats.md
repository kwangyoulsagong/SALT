# F010 거래 유의 · 주의 라이브 통계 슬라이스 — 검증 체크리스트

- 슬라이스: `requirements/specs/done/F010-market-warning-live-stats-slice.md` · 2026-12-07 · 상태 **완료**

| 영역 | 체크리스트 | 결과 |
|---|---|---|
| 예측 | `salt-forecast/requirements/reports/checklists/FC-REQ-062.md` | 충족 |
| 예측 | `salt-forecast/requirements/reports/checklists/FC-REQ-064.md` | 충족 |
| 서버 · BFF · 프론트 | 코드 변경 없음 — DDL · 뷰 0, 서버가 읽는 `v_market_warning` 그대로 | 해당 없음 |

- 실 DB 로 한 실제 실행 결과(개발 트리 — 리포트 · `job_run` · 사전등록 행)는 지웠다. 운영 결과는 머지 뒤 `~/.salt-run` 의 매일 회차가 쓴다.
- 업비트 일봉 수집이 1시간봉과 같은 락에 막혀 12-03 봉에서 멈춘 결함은 `FC-REQ-064` 로 고쳤고, 일봉을 12-07 봉까지 채웠다.
