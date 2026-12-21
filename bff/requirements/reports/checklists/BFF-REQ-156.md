# BFF-REQ-156 체크리스트

- REQ: `bff/requirements/specs/done/BFF-REQ-156-kr-daily-close-feed.md` · 브랜치 `fix/collector-audit` · 2026-12-21

| 행 | 결과 | 근거 |
|---|---|---|
| 실데이터 | 충족 | 운영 BFF 응답 — 멈춘 5종목 `daily_close` · 거래대금 `null`, 005930 은 `realtime` · 값 있음 |
| 실패 | 해당 없음 | 오류 갈래를 바꾸지 않음 |
| 로그아웃(토큰 없음 · 게스트) | 충족 | 토큰 없음 401 · 게스트 200 |
| 화면 | 충족 | `FE-REQ-434` 상세 |
| main 대조 | 일부 | main BFF 를 나란히 띄우지는 않음. 코드로는 모르는 `feed` 라 서버와 같이 올려야 한다 |
| 버그 검증 | 결함 0 | 새 값 전용 시험은 없음 — 기존 시험과 실응답으로 확인 |
| 범위 밖 | 없음 | — |
| 기계 검사 | 통과 | `build` · `lint` · `test` 674 |
