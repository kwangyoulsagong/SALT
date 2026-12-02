# 라이브 원장 늦은 봉 슬라이스 — 수집이 늦어도 불변 원장이 멈추지 않는다 (2026-12-02)

| 영역 | REQ | 내용 |
|---|---|---|
| 예측 | `FC-REQ-030` | 원장 결과는 봉이 들어온 뒤에만 · `source_status` 는 전부 실패일 때만 실패 · 바이낸스 현물 일봉은 현물 거래 중 종목만 |
| 서버 · DB · BFF · 프론트 | — | 무변경(DDL 0 · 뷰 0) |

왜: 수집 모니터(`OPS-006`)의 첫 알림 예측 F1 · F2 · F3 을 따라가 보니 셋이 한 뿌리였다 — `target_weight_live` 가 12-01 부터 매일
`LedgerMismatch`(맥 수면으로 일봉이 40시간 늦어 "아직 안 온 봉"을 `missing_bar` 로 불변 원장에 박음), 원천 상태가 항목 하나 실패를
소스 전체 실패로 적어 `last_success_at` 이 영영 빔(바이낸스 · 데이터랩), 바이낸스 현물 일봉을 선물 전용 종목에 물어 매일 400 44건.
사용자 결정 "베스트케이스로"(2026-12-02). DB 정리(원장 5행 · `kis_hourly`)는 사용자 손 — SQL 은 체크리스트.

검증 `requirements/reports/checklists/F010-ledger-pending-bar.md` · 회고 `requirements/reports/retrospects/F010-ledger-pending-bar.md`.
