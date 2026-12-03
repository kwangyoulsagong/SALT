---
id: OPS-002
title: "운영 > 로컬 기동 · 상태 명령 슬라이스"
priority: high
labels: [슬라이스, 운영]
created: 2026-11-02
revised: 2026-12-03
---

## Summary

로컬 맥의 전체 기동과 상태 명령의 슬라이스를 정의한다.

`ops/salt.sh` 하나로 켜고(`up`), 보고(`status`), 내리고(`down`), 다시 띄우고(`restart`), 로그를 본다. 데이터를 모으는 프로세스는 launchd 에 상시 등록한다.

---

## 범위

### 상시 프로세스

| 이름 | 포트 |
|---|---|
| `server` | 4000 |
| `platform` | 4010 |
| `news` | - |
| `bff-rest` · `bff-ws` | 4001 · 4002 |
| `bff-worker` | - |
| `collect-monitor` | 4090 |
| `forecast` · `forecast-live` · `forecast-intraday` · `forecast-backfill` | - |

- watch 없이 돌고 로그는 20MB × 5 로 돌려 쓴다. 로그 파일은 날짜 파일과 링크로 둔다.
- 예측 4개는 머지된 main 실행 트리 `~/.salt-run` 에서 돈다 (OPS-005).

### 웹 zone

| 이름 | 포트 |
|---|---|
| `web` | 3100 |
| `web-investment` · `web-savings` · `web-household` · `web-tips` | 3002 · 3003 · 3004 · 3005 |
| `web-mobile` | 3006 |

- 기본은 운영 모드(빌드 후 `next start`). 고치는 zone 만 `web dev <이름>`, 되돌리기는 `web prod [이름]`.
- dev 로 띄우면 주요 화면을 미리 데운다. 목록은 `~/.salt-web-dev` 에 둔다.

### 명령

| 명령 | 동작 |
|---|---|
| `up` | 상시 서버를 올린다. plist 가 바뀌면 다시 올린다. 수동 프로세스는 두고 `up --replace` 일 때만 바꾼다 |
| `status` | 이름, 방식(launchd · 수동 · 남의 것, 웹은 운영 · dev), PID, 포트, 헬스, postgres, 수집 모니터 판정, 패널 칸 |
| `down` | 상시 서버까지 모두 내린다 |
| `restart` | 이름을 여럿 받는다. 틀린 이름이 하나라도 있으면 아무것도 하지 않는다 |
| `sync` · `monitor` · `usage` | 실행 트리 맞추기, 수집 모니터 줄, 최근 8주 도메인 사용 |
| `plist` | plist 확인. 파일은 스크립트가 만든다 |

### 프로세스 규칙

| 항목 | 동작 |
|---|---|
| 종료 | 서버 종료 처리 5초 상한. 종료 신호는 프로세스 그룹 전체에 보낸다 |
| 시작 | 같은 폴더의 옛 프로세스를 정리하고, 포트가 빌 때까지 최대 15초 기다린다 |
| 재시작 | 내리고 비었는지 확인한 뒤 올린다 |
| 포트 충돌 | 다른 프로젝트가 쓰면 건너뛰고 알린다 |
| PATH | `~/.local/bin` 포함 (서버가 로컬 CLI 를 찾는다) |
| node | 루트 `.node-version`, 실제 경로로 plist 에 적는다 (OPS-002 새 맥) |
| platform | jar 는 `~/Library/Application Support/SALT` 에서 실행, RabbitMQ 가 있으면 compose 생략 |

### 백필

| 항목 | 동작 |
|---|---|
| `forecast-backfill` | 매시 과거 빈 구간을 메운다 |
| 업비트 증분 | 종목별 마지막 봉부터, 상한 30일 |
| 국내 백테스트 | 판단 과거 검산 행(`kr_stock.long_term`)이 없으면 한 번 |
| 판단 과거 검산 | 가장 최근 쓰기가 7일 넘으면 다시 |

### 범위 밖

- 배포 환경의 프로세스 감독 (OPS-001)
- 상태 이상 알림(푸시)
- `web-tax` (ADR-002)

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FR-1~8 이 파일
- **2026-12-02**: 수집 모니터(OPS-006)로 신선도와 로그 줄 대체, 로그 회전(OPS-007), 파일만 걸침(FC-REQ-030)
- **2026-11-26**: 판단 과거 검산 7일 주기, S4a 파일만 걸침
- **2026-11-25**: 국내 백테스트 조건 수정
- **2026-11-20**: 셸 3000 에서 3100, 웹 zone 운영 모드 기본, `web-mobile` (FE-REQ-071)
- **2026-11-18**: `restart` 여러 이름
- **2026-11-17**: 예측 실행 트리 (OPS-005)
- **2026-11-16**: 새 맥 이전, `forecast-backfill`, 깬 뒤 이어 받기, FRED 날짜
- **2026-11-14**: AI 본문 · DART 상태 줄
- **2026-11-13**: `usage`, `web-tips` (SRV-REQ-048)
- **2026-11-09**: 국내 지수 · 등락 분해 신선도 줄 (SRV-REQ-051)
- **2026-11-02~06**: 상시 등록, PATH(SRV-REQ-050), platform · savings · household · content · identity 이름 표와 DB 비밀번호 (`b00b0cea` · `8d05a006` · `9265c0b4` · `2d4db66c` · `63146ddf` · `fc0207cb`), FE-REQ-053 · 054
