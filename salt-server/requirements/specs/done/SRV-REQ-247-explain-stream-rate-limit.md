---
id: SRV-REQ-247
feature: F017
area: srv
kind: FIX
title: "코치 > 해설 스트림 > 호출 제한 기능 정의"
priority: medium
labels: [기능 정의, 투자]
created: 2026-12-03
---

## Summary

해설 스트림(`GET /api/coach/explain/stream`)의 호출 제한을 정의한다.

지금은 로그인만 확인하고 호출 횟수 제한이 없다. 사람마다 일정 시간 안의 호출 수를 넘으면 `429`로 거절한다.

---

## Feature Description

### 호출 제한

| 항목 | 동작 |
|---|---|
| 단위 | 로그인한 사람마다 |
| 넘었을 때 | `429`, 다시 부를 수 있기까지 남은 초를 `Retry-After` 머리에 |
| 응답 시점 | 스트림을 열기 전에 거절한다 |
| 저장된 해설 | 제한 안이면 지금처럼 바로 보낸다 |

- 한도는 화면에서 종목을 연달아 넘겨 보는 속도를 막지 않는 값으로 정한다. 기본값은 1분에 30번이다.
- 종목과 모드마다 해설을 한 번만 만드는 지금 동작은 그대로다.
- 화면은 `429`를 받으면 저장된 해설이 없을 때의 표시를 보여 준다.

---

## Changelog

- **2026-12-04**: 구현 · done. 인증 없이 열린 경로는 지금처럼 다시 부를 시각을 알리지 않고, 로그인한 사람마다 세는 이 경로만 알린다. BFF 는 이미 `429` 와 `Retry-After` 를 그대로 옮기고 화면은 스트림 실패 때 패널이 받은 해설을 보여 줘 둘 다 바꾸지 않았다. 검증 `salt-server/requirements/reports/checklists/SRV-REQ-247.md`
- 구현: 서버 `salt-server/src/shared/presentation/rateLimit.ts`(`retryAfter` 선택) · `salt-server/src/coach/presentation/coachReport.routes.ts`, 테스트 `salt-server/src/shared/presentation/__tests__/rateLimit.test.ts` · `salt-server/src/coach/presentation/__tests__/explainStreamRateLimit.test.ts`
  - 관련 문서: `BFF-REQ-052` · `FE-REQ-064` · 루트 `requirements/specs/done/F017-explain-stream-rate-limit-slice.md`
- **2026-12-03**: 번호를 바꿈. 처음 매긴 `SRV-REQ-246`은 이미 다른 스펙이 쓰고 있었다
- **2026-12-03**: 새로 씀. 스펙 재작성 중 코드와 대조해 확인한 빈 곳
  - 관련 문서: `SRV-REQ-025` · `BFF-REQ-052` · `FE-REQ-064`
