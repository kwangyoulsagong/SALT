---
id: OPS-007
title: "launchd 로그는 날짜 파일에 이어 쓴다 — 재기동마다 서버 로그가 지워지던 회전 결함"
priority: high
labels: [ops, local, logs, OPS-006]
created: 2026-12-02
status: done (2026-12-02 — FR-1~4, 뉴스 · 서버 재기동 실측)
source: OPS-006 딥리서치(수집기 전수 조사)에서 발견 → 사용자 "네"(로그 회전 결함부터 고치기, 2026-12-02)
---

## Summary

`ops/lib-run.sh` `run_supervised` 의 `rotatelogs -n 5 … 20M` 은 기준 파일이 20M 을 넘은 뒤로는 **시작할 때마다 `.1` 로 넘어가며 그 파일을 비웠다**
(scratchpad 재현: 20M 넘는 기준 파일 + 두 번 시작 → `.1` 에 두 번째 줄만). `salt-server.log` 는 11-20 16:05 에 멈췄고, 11-20 ~ 12-02 서버 로그는
재기동마다 지워져 남지 않았다. 이 로그를 판정 근거로 쓰는 `ops/salt.sh` 수집 점검(3종 결함 · KIS 한도 · 수면)과 `backfill.sh` 국내 백테스트 게이트가 그동안 눈이 멀어 있었다.
서버 · 뉴스 · BFF 셋이 같은 래퍼다.

## FR

| FR | 내용 | 상태 |
|---|---|---|
| FR-1 | 날짜 파일 `<이름>.log.YYYY-MM-DD` 에 이어 쓴다(`rotatelogs -l -f`, 자정 KST 회전). 재기동해도 append | done |
| FR-2 | `<이름>.log` 는 오늘 파일의 하드 링크(`-L`) — 기존 소비처(`salt.sh` `LOG` 표 · `ls -t …log*` · `backfill.sh` 의 `…log*` grep)가 그대로 읽는다. `salt.sh logs` 는 `tail -F`(자정에 링크가 바뀐다) | done |
| FR-3 | 옛 방식이 남긴 일반 기준 파일(링크 아님)은 링크가 덮기 전에 `<이름>.log.old-<시각>` 으로 보관 | done |
| FR-4 | 보관 14일 — 지난 날짜 파일 · 옛 순환 파일(`.1`~`.5`) · 보관본을 시작할 때 지운다 | done |

## Acceptance Criteria

- [x] `ops/lib-run.test.sh` 8/8 — 재기동 2회 뒤 앞 줄 남음 · 링크 = 오늘 파일 · 20M 옛 파일 보관 · 기간 지난 파일만 지움 · `ls -t` 가 오늘 줄
- [x] 변이 — 옛 `run_supervised`(main) 사본으로 같은 시험 → 6/8 실패
- [x] 실측 — 뉴스 두 번 재기동: 첫 기동 줄이 남은 채 이어 씀 · 옛 4 MB 보관. 서버 재기동: health 200 · 옛 20 MB(11-20) 보관 · 오늘 `.log.1` 그대로 · `status` 수집 점검 정상 출력

## Changelog

| 날짜 | 변경 |
|---|---|
| 2026-12-02 | 신규 · FR-1~4 구현 · 뉴스 · 서버 실측 → done |
