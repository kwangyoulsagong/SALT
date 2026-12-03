# 국내 5분봉 다시 받기 슬라이스 체크리스트

| REQ | 결과 | 근거 |
|---|---|---|
| `SRV-REQ-073` | FR-1 ~ 4 충족 | `salt-server/requirements/reports/checklists/SRV-REQ-073.md` — 규칙 표 17 · 유스케이스 경계 6 · 원장 3 · 변이 7/7 · 서버 2,176 |
| `DB-REQ-049` | 파일 충족 · 적용 대기 | `salt-server/requirements/reports/checklists/DB-REQ-049.md` |
| BFF · 프론트 계약 | 무변경 | 경로 · 응답 추가 0 |
| 수집 모니터 | 설정 무변경 | B4 `ledgerRemaining` 이 이미 바깥 이름을 읽는다 — 이제 값이 생긴다 |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 실 서버 회차 감소 | 실행 중 서버는 main 코드다. 마이그레이션은 12-02 로컬 DB 에 적용됨 | 머지 뒤 `ops/salt.sh restart server` → 다음 개장일 16:20 회차 로그 `받음 표로 건너뜀` |
| 바깥 행 남은 양(모니터 B4) | 위와 같다 | 재기동 뒤 첫 `kr-minute-backfill-after-close` 행 |
