---
id: SRV-REQ-149
split_from: SRV-REQ-024
feature: F004
area: srv
kind: FUNC
title: "시세 > 수집 > 대형 체결 수집 기능 정의"
priority: critical
labels: [기능 정의, 코치]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

업비트의 큰 체결을 빠짐없이 모으는 동작을 정의한다.

5천만 원 이상 체결을 5분마다 저장한다.

---

## Feature Description

### 수집

| 항목 | 동작 |
|---|---|
| 대상 | 24시간 거래대금 상위 50과 관심 종목 |
| 주기 | 5분 |
| 범위 | 지난번에 훑은 마지막 체결 뒤부터 |
| 쪽 | 심볼당 10쪽. 넘으면 `truncated` |
| 기준 | 5천만 원 이상 전부 |
| 재기동 첫 회차 | 1시간까지만 거슬러 간다 |
| 중복 | 체결 번호로 막는다 |
| 조회 순서 | 체결 시각 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-024` 첫 파일의 대응 줄 참고
