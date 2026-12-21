# SRV-REQ-270 체크리스트

- REQ: `salt-server/requirements/specs/done/SRV-REQ-270-five-minute-catchup-open-bar.md` · 브랜치 `fix/collector-audit` · 2026-12-21
- 루트 슬라이스: `requirements/specs/in-progress/collector-audit-slice.md`

| 행 | 결과 | 근거 |
|---|---|---|
| 실데이터 | 남음 | 다음에 17시간 넘게 잔 뒤 예측 쪽 봉과 대조. 이미 남은 약 116개는 30일 보관이 지나며 지워진다 |
| 실패 | 해당 없음 | 시작 위치 계산만 |
| 화면 | 해당 없음 | 값이 조금 어긋난 봉 — 화면 모양 변화 0 |
| main 대조 | 충족 | main 은 물은 시각 그대로 시작(시험 기대값이 다름) |
| 버그 검증 | 결함 0 | `catchUpStart` 소비처 = 따라잡기 하나 |
| 범위 밖 | 남음 | 지난 봉 고쳐 쓰기 |
| 로그아웃(토큰 없음 · 게스트) | 해당 없음 | 워커 · 저장소 안쪽 — 사람 경로 0 |
| 기계 검사 | 통과 | `tsc` · `lint` · `test` 2,347 · `test:layer-check` |
