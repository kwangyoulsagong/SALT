# 라이브 원장 늦은 봉 슬라이스 체크리스트

| REQ | 결과 | 근거 |
|---|---|---|
| `FC-REQ-030` | FR-1~6 충족 · FR-7 사용자 대기 | `salt-forecast/requirements/reports/checklists/FC-REQ-030.md` — 원장 경계 7 · 판정 경계 9 · 실 DB 저장 1 · 현물 픽스처 1 · pytest 797 / 1 무관 실패 · leakage 53 · dry-run 둘 · 삭제 모의 |
| 서버 · BFF · 프론트 계약 | 무변경 | DDL · 뷰 · 경로 추가 0. `source_status.last_error` 뜻만 바뀜 — 서버 읽기 0, 수집 모니터 F2 는 `last_success_at` 만 |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 원장 5행 · `kis_hourly` 삭제 | 사용자 손(이 작업은 DB 를 쓰지 않는다) | 사용자 SQL 실행(영역 체크리스트) |
| 실회차 확인 | 예측 배치는 머지된 main 트리에서 돈다(`OPS-005`) | 머지 + 다음 매일 배치 |
| 에이전트 이웃 성능 시험 290ms | 무관한 데이터 성장 | `FC-REQ-023` 후속 |
