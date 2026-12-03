---
id: SRV-REQ-143
split_from: SRV-REQ-024
feature: F004
area: srv
kind: FUNC
title: "코치 > 저장 추천 > 수동 재생성 쿨다운 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

추천을 손으로 다시 만들 때의 대기 시간을 정의한다.

기본 5분이며, 대기 중 요청은 429와 남은 시간을 받는다.

---

## Feature Description

### 규칙

| 항목 | 동작 |
|---|---|
| 시간 | `COACH_REGENERATE_COOLDOWN_SECONDS`, 기본 300초 |
| 기준 | 받아들인 마지막 수동 요청 |
| 거부 | 대기를 늘리지 않는다 |
| 실패한 생성 | 대기를 건다 |
| 초과 | 429와 남은 초(올림) |
| 워커 생성 | 대상이 아니다 |
| 기록 | 실패와 거부도 남긴다 |
| 오래 `running` | 10분 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-024` 첫 파일의 대응 줄 참고
