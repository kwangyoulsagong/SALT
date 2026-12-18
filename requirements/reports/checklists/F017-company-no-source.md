# F017 회사 사정 원천 없음 슬라이스 체크리스트

- 슬라이스: `requirements/specs/done/F017-company-no-source-slice.md` · 2026-12-18

| 행 | 결과 | 근거 |
|---|---|---|
| 서버 | 완료 | `salt-server/requirements/reports/checklists/SRV-REQ-261.md` |
| BFF | 완료 | `bff/requirements/reports/checklists/BFF-REQ-154.md` |
| 프론트 | 완료 | `salt-microFe/requirements/reports/checklists/FE-REQ-433.md` |
| 운영 점검 | 완료 | `zsh ops/panel-cells.test.sh` 23 통과 |
| 머지 뒤 | 남음 | 서버 · BFF 재기동 · 웹 운영 빌드 → 다음 실측에서 D2 결함이 ETC 류만 |

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 코인 새 원천 | 사용자 결정 — 따로 | 별도 REQ |
| ETC 결함 | 추출 길 쪽 | 사실 추출 점검 때 |
