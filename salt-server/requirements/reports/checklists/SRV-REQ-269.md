# SRV-REQ-269 체크리스트

- REQ: `salt-server/requirements/specs/done/SRV-REQ-269-coin-tag-generic-names.md` · 브랜치 `fix/collector-audit` · 2026-12-21
- 루트 슬라이스: `requirements/specs/in-progress/collector-audit-slice.md`

| 행 | 결과 | 근거 |
|---|---|---|
| 실데이터 | 일부 | 규칙은 11:30 뒤 새 기사부터. 이미 붙은 사실 598건(STABLE 541 · MEME2 57)과 태그는 지우지 않음 — 사용자 결정 대기 |
| 실패 | 해당 없음 | 순수 규칙 |
| 화면 | 남음 | 잘못 붙은 사실을 지우기 전까지 두 코인 칸에 남는다 |
| main 대조 | 충족 | 새 경계 표 7줄 중 5줄이 main 규칙에서 틀림(변이로 확인) |
| 버그 검증 | 결함 0 | 태그 규칙은 이 파일 한 곳 |
| 범위 밖 | 남음 | APT(기관명) 1건 |
| 로그아웃(토큰 없음 · 게스트) | 해당 없음 | 워커 · 저장소 안쪽 — 사람 경로 0 |
| 기계 검사 | 통과 | `tsc` · `lint` · `test` 2,347 · `test:layer-check` |
