# SRV-REQ-268 체크리스트

- REQ: `salt-server/requirements/specs/done/SRV-REQ-268-dart-doc-not-ready.md` · 브랜치 `fix/collector-audit` · 2026-12-21
- 루트 슬라이스: `requirements/specs/in-progress/collector-audit-slice.md`

| 행 | 결과 | 근거 |
|---|---|---|
| 실데이터 | 충족 | 되받기 228건 → 226 성공 · 2 진짜 없음 · 실패 0. IR 16건 다시 대기로. 새로 접수되는 공시가 다음 회차에 받아지는지는 오늘 공시로 — 남음 |
| 실패 | 충족 | 이틀 뒤 014 는 없음 · 020 과 응답 없음은 다시(시험) |
| 화면 | 일부 | 추출 대기 217건 — 추출 뒤 회사 사정 칸에 금액 · 상대방이 붙는다 |
| main 대조 | 충족 | main 은 첫 014 에 없음으로 — 같은 시험에서 실패 |
| 버그 검증 | 결함 0 | `isPermanentDartMiss` 소비처 둘(공시 · 실적) 모두 고침 · 변이 1 잡힘 |
| 범위 밖 | 남음 | 모니터 N4 가 본문 없음 행도 받은 것으로 센다 |
| 로그아웃(토큰 없음 · 게스트) | 해당 없음 | 워커 · 저장소 안쪽 — 사람 경로 0 |
| 기계 검사 | 통과 | `tsc` · `lint` · `test` 2,347 · `test:layer-check` |
