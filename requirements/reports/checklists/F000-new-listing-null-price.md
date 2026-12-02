# 신규 상장 null 가격 슬라이스 체크리스트

| REQ | 결과 | 근거 |
|---|---|---|
| `BFF-REQ-058` | FR-1~3 충족 | `bff/requirements/reports/checklists/BFF-REQ-058.md` — 경계 12 · 변이 4/4 · 640 |
| `SRV-REQ-067` | 별도 PR | 서버 체크리스트 |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 운영 500 0 | 두 PR 머지 · 재기동 전 | 머지 뒤 `ops/salt.sh restart server bff-worker` · 수집 모니터 W1 |
