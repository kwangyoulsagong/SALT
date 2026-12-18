# BFF-REQ-154 체크리스트 — 한 장 패널 회사 사정 원천 없음

- REQ: `bff/requirements/specs/done/BFF-REQ-154-company-no-source-tier.md` · 2026-12-18 · 짝 `SRV-REQ-261` · `FE-REQ-433`
- 상태: **완료**(머지 · `ops/salt.sh restart bff-rest` 뒤 확인 남음)

| 행 | 결과 | 근거 |
|---|---|---|
| 실데이터 | 충족 | BFF 4011(새 코드) → 서버 4020(새 코드 · 실 DB 읽기만): LPT `none` · `empty` · 칸 표 같은 값 · 내린 칸 0 / BTC `now` · `ok` / ZEC `defect` · `degraded` / 005930 `now` |
| 실패 · 거절 | 충족 | 시험: `none` 인데 칸 모양이 틀림 → 결함으로 내림 · 내린 칸 `company` / 모르는 단 → 결함 / 다른 칸의 `none` → 결함 |
| 로그아웃(토큰 없음 · 게스트) | 충족 | 4011 토큰 없음 401 |
| 화면 | 충족 | 데스크톱 1440 · 1280 · 1024 · 900 · 768 · 휴대폰 390 · 360 에서 이 응답으로 원천 없음 문구(FE-REQ-433 체크리스트) |
| main 대조 | 충족 | main 뷰모델은 `none` 을 모르는 단으로 `defect` 로 접는다(옛 `TIERS` 넷) — 새 코드 나란히 같은 서버 응답에서 `none` 유지. 다른 칸 처리는 같은 시험 21 그대로 통과 |
| 버그 검증 | 결함 0 | `PanelTier` · `PanelStatus` · `panelStatus` 소비처 grep — 이 파일 하나. 다른 칸 해석(`toTierValue`)은 넷 그대로. 프론트 계약 `@repo/core` 같이 바꿈 |
| 검증 명령 | 통과 | `npm run build` · `npm run lint`(경고 0) · `npm test` 671 통과(새 5) |

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 없음 | — | — |
