# KIS '인포스탁' 모음 원천 슬라이스 체크리스트

| REQ | 결과 | 근거 |
|---|---|---|
| `SRV-REQ-070` | FR-1~4 충족 · FR-5 범위 밖 | `salt-server/requirements/reports/checklists/SRV-REQ-070.md` — 경계 표 · 변이 · 서버 2065 · 고친 뒤 예상 149/166(90%) |
| `OPS-004` | 주입 시험 14/14 | `zsh ops/panel-cells.test.sh` — 새 `본문 덮임 모음 원천 분모 밖` |
| BFF · 프론트 계약 | 무변경 | 경로 · 응답 추가 0 |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 뉴스 워커 재기동 뒤 실측 | 이 작업은 재기동 · DB 쓰기 0 | 머지 뒤 `ops/salt.sh restart news` · 1시간 뒤 `status` 덮임 줄 |
| 공시 경로 셈 | 깨끗한 키 없음 | KIS 제목에 공시 키가 생기면 |
