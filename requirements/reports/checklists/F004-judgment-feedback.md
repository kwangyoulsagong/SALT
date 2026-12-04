# F004 종목 판단 피드백 슬라이스 — 검증 체크리스트

- 슬라이스: `requirements/specs/done/F004-judgment-feedback-slice.md` · 2026-12-04 · 상태 **완료**

| 영역 | 체크리스트 | 결과 |
|---|---|---|
| 서버 | `salt-server/requirements/reports/checklists/SRV-REQ-250.md` | 충족 |
| BFF | `bff/requirements/reports/checklists/BFF-REQ-152.md` | 충족 |
| 프론트 | `salt-microFe/requirements/reports/checklists/FE-REQ-431.md` | 충족 |

- 세 영역을 새 코드로 한 줄에 이어(서버 4020 → BFF 4011 → dev 웹) 실데이터로 끝까지 봤다. 떠 있던 4000 · 4001 은 건드리지 않았고 끝나고 처음 상태로 되돌렸다.
- 머지 뒤 남은 것: `ops/salt.sh restart server` · `restart bff-rest`. 웹 zone 은 검증 전부터 꺼져 있어 다음에 띄울 때 새 코드가 뜬다.
