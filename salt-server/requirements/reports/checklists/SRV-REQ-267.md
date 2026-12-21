# SRV-REQ-267 체크리스트

- REQ: `salt-server/requirements/specs/done/SRV-REQ-267-market-status-null-end.md` · 브랜치 `fix/collector-audit` · 2026-12-21
- 루트 슬라이스: `requirements/specs/in-progress/collector-audit-slice.md`

| 행 | 결과 | 근거 |
|---|---|---|
| 실데이터 | 충족 | 실 DB 에 발동 중 서킷브레이커 행 저장 성공(전에는 42846). **시험 실수** — 되돌림이 먹지 않아 가짜 행이 11:28:41 부터 약 1분 남았고 바로 지웠다. 내일 09:01 `42846` 로그 0 은 남음 |
| 실패 | 충족 | 같은 모양이 다시 생기면 `nullableDateArrays.test.ts` 가 깬다 |
| 화면 | 일부 | 서킷브레이커는 실제 발동이 없어 화면으로 못 봄 |
| main 대조 | 충족 | `array[null]::int[]::timestamptz[]` 거절 재현 |
| 버그 검증 | 결함 0 | `::timestamptz[]` 21곳 확인 — 빌 수 있는 열은 이 둘뿐 |
| 범위 밖 | 남음 | 장 시작에 뜬 VI 5 ~ 11건은 해제 시각이 끝내 안 온다(KIS 가 최근 30건만 줌) |
| 로그아웃(토큰 없음 · 게스트) | 해당 없음 | 워커 · 저장소 안쪽 — 사람 경로 0 |
| 기계 검사 | 통과 | `tsc` · `lint` · `test` 2,347 · `test:layer-check` |
