---
id: OPS-005
title: 운영 > 예측 실행 트리 슬라이스
priority: high
labels: [슬라이스, 운영]
created: 2026-11-17
status: done (2026-11-17 — FR-1~7, PR #190 머지 뒤 실측)
revised: 2026-12-03
---

## Summary

예측 배치를 머지된 main 에 고정한 실행 트리에서 돌리는 동작을 정의한다.

launchd 예측 작업은 `~/.salt-run` 에서 돌고 매시 origin/main 을 따라간다. 개발 트리의 브랜치와 커밋하지 않은 수정은 예측에 닿지 않는다.

---

## 범위

| 항목 | 동작 |
|---|---|
| 실행 트리 | `~/.salt-run`(`git worktree --detach origin/main`). `.env` 는 개발 트리 것을 가리킨다. `ops/salt.sh up` 이 없으면 만든다 |
| 대상 | launchd 예측 4개(`forecast`, `-live`, `-intraday`, `-backfill`). 다른 서비스는 그대로 |
| plist 갱신 | `up` 은 만들 내용과 다르면 다시 올린다 |
| 맞춤 | 매시 live 작업 끝에 `salt-forecast/ops/sync-run.sh`. 리포트를 개발 트리로 복사하고 origin/main 을 따라간다 |
| 미루는 경우 | 일일 배치와 장중 배치가 도는 동안. 백필은 기다리지 않는다 |
| 예측 코드 변경 | 단타 시험을 바로 다시 적합한다 |
| 인증 | fetch 는 프롬프트 없이(`GIT_TERMINAL_PROMPT=0`) |
| 상태 | `ops/salt.sh status` 의 실행 트리 줄이 main 보다 뒤거나 손댄 소스가 있으면 ✗. `ops/salt.sh sync` 로 지금 맞춘다 |
| 서버 예측 실행기 | 끈다(`FORECAST_RUNNER_ENABLED=false`) |

- 적합 커밋과 HEAD 대조 가드는 FC-REQ-028 이 정한다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: OPS-005 FR-1~7, FC-REQ-028 은 이 파일
- **2026-11-17**: FR-1~7 구현, 완료(PR #190). 백필 대기, 첫 맞춤, fetch 인증 대기 결함 3건 수정. 11:02 자동 맞춤 확인
