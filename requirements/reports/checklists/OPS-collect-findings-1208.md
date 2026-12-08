# 2026-12-08 수집 점검 결함 슬라이스 체크리스트

- 슬라이스: `requirements/specs/done/OPS-collect-findings-1208-slice.md` · 브랜치 `fix/collect-findings-1208`
- 시작 상태(`ops/salt.sh status` 10:42): 중단 1(F3) · 지연 3(K13 · D2 · D5) · ? 1(W1) · 정상 46 │ 백필 진행 2 · 대기 3 · 끝 4

| REQ | 결과 | 체크리스트 |
|---|---|---|
| `FC-REQ-065` 목표 비중 매시 | 완료 · 머지 뒤 첫 월요일(12-14) 남음 | `salt-forecast/requirements/reports/checklists/FC-REQ-065.md` |
| `OPS-006` B9 바이낸스 경계 | 완료 · 실 DB `59 / 60` → `60 / 60` | `requirements/reports/checklists/OPS-006.md` 7절 |
| `SRV-REQ-255` 영문 뉴스 원천 | 완료 · 머지 뒤 뉴스 재기동 남음 | `salt-server/requirements/reports/checklists/SRV-REQ-255.md` |
| `SRV-REQ-254` 머지 뒤 | 닫음 | `salt-server/requirements/reports/checklists/SRV-REQ-254.md` |

| 검증 | 결과 |
|---|---|
| 예측 | `ruff` · `format` · `pyright` · `lint-imports` · `pytest` · 누수 · `zsh -n` 통과 |
| 서버 | `build` · `lint` · `npm test` 2212 · `test:layer-check` 통과 |
| 수집 모니터 | `npm test` 39/39 |
| 2회차 | 결함 1 고침(`live.sh` 블록 순서 — 단타 예측 뒤로) · 무효 회차 1(레이어 훅 입력이 깨져 0) → 다시 돌려 통과 · 예측 실제 실행 · 모니터 실화면 추가 |
| 떠 있는 프로세스 | 손대지 않음 — 시작 · 끝 `ops/salt.sh status` 같음. main worktree 는 scratchpad 에 열고 지움 |

## 머지 뒤

- `ops/salt.sh restart news`(SRV-REQ-255) · `restart collect-monitor`(B9) — 예측은 실행 트리 `~/.salt-run` 이 매시 main 을 따라간다

## 범위 밖 후속

- 업비트 429 줄 → `SRV-REQ-256`(브랜치 `fix/srv-upbit-daily-429`) — 원인 IP 한도 합(서버 8 + 예측 8) · 12-04 실패 79 는 DNS. 체크리스트 `salt-server/requirements/reports/checklists/SRV-REQ-256.md`
