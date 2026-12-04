# F000 관심 종목 동시 추가 슬라이스 — 검증 체크리스트

- 슬라이스: `requirements/specs/done/F000-watchlist-add-race-slice.md` · 2026-12-04 · 상태 **완료**

| 영역 | 체크리스트 | 결과 |
|---|---|---|
| 서버 | `salt-server/requirements/reports/checklists/SRV-REQ-249.md` | 충족 |
| BFF · 프론트 | 코드 변경 없음 — 새 서버(4020) → BFF 4011 → dev 웹으로 실계정 두 탭 동시 ★ 를 끝까지 봄 | 충족 |

- 떠 있던 4000 · 4001 은 건드리지 않았고 끝나고 처음 상태로 되돌렸다.
- 머지 뒤(#270) 서버를 재기동하고 4001 경유 동시 추가에서 500 0 을 확인했다.
