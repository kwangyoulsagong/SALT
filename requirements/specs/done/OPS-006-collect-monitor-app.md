---
id: OPS-006
title: "운영 > 수집 모니터 > 실행·읽기·이력 기능 정의"
priority: high
labels: [기능 정의, 운영]
created: 2026-12-02
revised: 2026-12-07
status: done
research: requirements/reports/research/reports/SALT 수집 모니터링 대시보드 설계.md (근거 노트 research_notes/SALT 수집 모니터링 대시보드 설계/)
---

## Summary

수집 모니터 로컬 웹 앱의 실행, DB 읽기, 이력 저장 동작을 정의한다.

`http://127.0.0.1:4090` 에서 launchd 로 늘 돌며 매분 모든 수집기를 판정하고, DB 는 읽기만 하며, 판정 이력은 자기 폴더에 30일 남긴다. 판정은 서버에서 하고 화면은 표시만 한다.

---

## Feature Description

### 경계와 기동

| 항목 | 동작 |
|---|---|
| 자리 | `ops/collect-monitor/`. 서비스 코드와 서로 import 하지 않고 pnpm 워크스페이스 밖이다 |
| 실행 환경 | Node 22, `pg` 하나 |
| 주소 | `127.0.0.1:4090` 만 |
| 기동 | `ops/salt.sh up`. 이름은 `collect-monitor` |
| 회차 | 매분. 앞 회차가 돌고 있으면 건너뛴다 |
| 경로 | `/`, `/api/snapshot`, `/api/groups`, `/api/collector/{id}`, `/health` |
| `GET` 이 아닌 요청 | 405 |
| `/health` | 마지막 회차가 180초 안이면 200, 아니면 503 |

### salt.sh status

| 상태 | 줄 |
|---|---|
| 켜짐 | `수집 모니터 http://127.0.0.1:4090 · 중단 n · 멈춤 n · 지연 n · ? n` |
| 마지막 회차가 3분 넘음 | `✗` 와 `· 마지막 회차 {시각}(멈춤)` |
| 꺼짐 | `✗ 수집 모니터 http://127.0.0.1:4090 — 꺼짐` |

### DB 읽기

| 항목 | 값 |
|---|---|
| 역할 | `collect_monitor_ro`. SELECT 만 |
| 트랜잭션 | 기본 읽기 전용 |
| 제한 | `statement_timeout` 5s, 유휴 트랜잭션 10s, 연결 2 |
| 시간대 | UTC. 화면 표시만 KST |
| 비밀 열 | KIS 토큰 원문은 읽지 못한다 |
| 큰 봉 표 | 종목 목록 LATERAL 로만 묻는다 |
| 무거운 쿼리 | 10분마다. 나머지는 1분 |
| 조작 | 수집기를 다시 돌리거나 멈추는 기능이 없다 |

### 이력

| 항목 | 값 |
|---|---|
| 저장 | `data/` 의 하루 한 파일 JSONL(`ticks-*`, `facts-*`). git 제외 |
| 내용 | 매분 판정, 위치, 로그에서 읽은 사실 |
| 보관 | 30일 |
| 서비스 DB | 쓰지 않는다 |

### 로그와 원장

| 신호 | 원천 |
|---|---|
| 수집 회차, 백필 위치와 남은 양, 중복 실행 | 실행 원장 |
| KIS 10분 한도, 3종 결함, 맥 수면, 이벤트 루프 막힘, BFF 워커 오류 | 로그 끝부분 |

---

## Changelog

- **2026-12-21**: 깬 직후 유예를 잠이 만든 밀림에만(판정 규칙은 OPS-006-02 · 근거 `OPS-010`)
- 구현: `ops/collect-monitor/src/judge.mjs`
- **2026-12-18**: 화면을 디자인 시스템(`@repo/ui`) React 앱으로 다시 만듦 — 소스 `salt-microFe/apps/ops-monitor` · 빌드 한 HTML 을 `public/` 에(서버 그대로). 판정은 맥 수면을 안다(OPS-008)

- **2026-12-07**: done — 장중 실화면(13:51~) 국내 줄 쉼 → 정상 · K7 · K13 실값 확인. 남은 확인(`up` 전체 · 7일 그림 · 수면 묶음 알림)은 체크리스트 미검증 표
- 구현: `requirements/specs/done/OPS-006-*` · `salt-forecast/requirements/specs/in-progress/FC-REQ-030-target-weight-late-bar-ledger.md` · `salt-forecast/requirements/specs/in-progress/FC-REQ-060-source-status.md`
- **2026-12-07**: 백필 위치 이력 합치기 — 원장 구간은 원장만(B1 위치 후퇴 오판, OPS-006-03)
- 구현: `ops/collect-monitor/src/judge.mjs`(`mergeBackfillPoints`) · `ops/collect-monitor/src/collect.mjs` · `ops/collect-monitor/test/judge.test.mjs`
- **2026-12-07**: 업비트 원천 문턱을 봉 길이별 키로(OPS-006-02)
- 구현: `ops/collect-monitor/collectors.json` · `ops/collect-monitor/test/judge.test.mjs`
- **2026-12-07**: 운영 대시보드 — 추이 경로 `/api/trend` · 디자인 토큰 원본 읽기(OPS-006-14) · 화면(OPS-006-04 · 08~16)
- 구현: `ops/collect-monitor/src/server.mjs` · `ops/collect-monitor/src/trend.mjs` · `ops/collect-monitor/src/tokens.mjs` · `ops/collect-monitor/public/index.html`
- **2026-12-07**: 화면 다시 짬(OPS-006-04 · 05 · 08~13) · 판정 이유 문장과 사람 말(OPS-006-02) — 실행 · 읽기 · 이력 동작은 그대로
- 구현: `ops/collect-monitor/public/index.html` · `ops/collect-monitor/src/cli.mjs` · `ops/collect-monitor/src/words.mjs`
- **2026-12-02**: 국내 5분봉 큰 백필의 남은 양을 원장의 `kr-minute-bars` 행에서도 읽는다(B4). 예약 이름 행만 보면 남은 양이 비어 `보고 전 ?` 로 남았다
- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FR-1·6·7·8·11·12 이 파일 · FR-3·4 OPS-006-02 · FR-5 OPS-006-03 · FR-9 OPS-006-04, OPS-006-05 · FR-10 OPS-006-06 · FR-2 OPS-006-07
- **2026-12-02**: 신규, `feat/ops-006-collect-monitor` 구현. 백필 모니터 초안에서 전체 수집기로 확장. 관련 REQ 는 OPS-007(로그 회전), SRV-REQ-066(원장), SRV-REQ-069. 임의 시간 범위, 패널 편집, 로그 검색, 원격 접근은 두지 않는다. 장중 실화면 확인이 남음
