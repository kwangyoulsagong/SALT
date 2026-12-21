# BFF-REQ-155 체크리스트

- REQ: `bff/requirements/specs/done/BFF-REQ-155-upbit-dead-socket.md` · 브랜치 `fix/collector-audit` · 2026-12-21
- 루트 슬라이스: `requirements/specs/in-progress/collector-audit-slice.md`

| 행 | 결과 | 근거 |
|---|---|---|
| 실데이터 | 일부 | 새 코드로 붙어 반영 중. 실제 긴 수면 뒤 회복은 다음 수면 뒤 로그 `무응답 n초 — 끊고 다시 붙는다` |
| 실패 | 충족 | 답하지 않는 로컬 소켓 서버로 재현 — 끊고 한 벌만 다시 붙음 |
| 로그아웃(토큰 없음 · 게스트) | 해당 없음 | 업비트 공개 시세 |
| 화면 | 남음 | 브라우저가 받는 bff-ws 도 같은 클래스 — 얼어붙은 화면을 직접 보지는 못함 |
| main 대조 | 충족 | main 로그 `마지막 시세 154781초 전 · 반영 120` |
| 버그 검증 | 결함 0 | 변이 2(끊기 · 핑) 잡힘 · 소비처 넷 확인 |
| 범위 밖 | 남음 | bff-ws 의 시세 나이는 모니터 줄이 없다 |
| 기계 검사 | 통과 | `tsc` · `lint` · `test` 674 |
