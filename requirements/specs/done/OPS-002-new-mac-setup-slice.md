---
id: SLICE-OPS-002-NEW-MAC-SETUP
title: 루트 > 운영 > 새 맥 설치 슬라이스
priority: high
labels: [슬라이스, 루트]
created: 2026-11-16
status: done
revised: 2026-12-03
---

## Summary

새 맥에서 로컬 전체를 띄우는 설정의 슬라이스를 정의한다.

폴더의 버전 파일이 런타임을 정하고, launchd 는 실제 node 경로를 쓰며, RabbitMQ 는 brew 설치본이 있으면 그것을 쓴다. 맥이 잠든 동안 빈 데이터는 깨어난 뒤 메운다 (OPS-002).

---

## 범위

### 설정

| 대상 | 값 |
|---|---|
| node | 루트 `.node-version` 22.12.0. plist 에는 실제 경로를 넣는다 |
| Python | `salt-forecast/.python-version` 3.12 |
| RabbitMQ | brew 설치본(포트 55672)이 있으면 켜고 없으면 Compose |
| Compose 호스트 포트 | env 로 바꾼다. 기본값은 그대로 |
| identity | Compose 에 env 3개를 전달한다 |

### 잠든 맥

| 대상 | 동작 |
|---|---|
| 백필 | launchd `forecast-backfill` 이 매시 돈다 |
| FRED 날짜 | 미국 중부 날짜를 쓴다 |
| 업비트 증분 | 종목별 마지막 봉부터. 상한 30일 |
| 뉴스 빈 날 | Google 뉴스 날짜 검색. 최대 14일 (FC-REQ-016) |

### 한계

| 대상 | 내용 |
|---|---|
| 실행 환경 | 평일 업무 시간에만 켜는 맥이다. 클라우드 배포는 하지 않는다 |
| 메우지 않는 것 | 영어 매체 RSS, 유의 종목과 도미넌스 스냅샷, 라이브 예측, 국내 밤 작업 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: OPS-002 · SRV-REQ-043 · SRV-REQ-045 · SRV-REQ-048 이 파일
- **2026-11-16**: done. FRED 날짜 수정(PR #186). 검증 `requirements/reports/checklists/OPS-002-new-mac-setup.md`
