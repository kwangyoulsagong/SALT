# 실행 원장 슬라이스 — 서버 회차가 표에 남는다 (2026-12-02)

| 영역 | REQ | 내용 |
|---|---|---|
| 서버 | `SRV-REQ-066` | 스케줄러 락 · 뉴스 워커가 회차마다 한 행 · 진척 보고(`reportRun`) · 30초 모아 쓰기 · 30일 정리 |
| DB | `DB-REQ-047` | `collector_run` 표(timestamptz · 상태 CHECK · 인덱스 둘) |
| BFF · 프론트 | — | 무변경 |

왜: 수집이 도는지를 로그로만 알았고 로그가 재기동 때 지워졌다(11-20 ~ 12-02). 전체 수집 모니터(문서 PR #241)가 이 표를 바닥으로 읽는다.
사용자 결정 "베스트케이스로"(2026-12-02 — 서버 변경 허락).

검증 `requirements/reports/checklists/OPS-collector-run.md` · 회고 `requirements/reports/retrospects/OPS-collector-run.md`.
