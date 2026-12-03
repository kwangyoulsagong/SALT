---
id: BFF-REQ-050
area: bff
kind: API
title: "투자 > 해설 > 요청 클라이언트 전달 기능 정의"
priority: medium
created: 2026-11-02
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-050-F008-EXPLAIN-LLM-ROUTING.md
---

## Summary

해설을 만들 때 요청한 곳(웹, 앱)을 서버에 알려주던 기능이다.

지금은 쓰지 않는다. 해설은 미리 만들어 둔 것을 읽는다.

## Feature Description

### 지금 동작 (FR-1~3)

| 항목 | 동작 |
|---|---|
| 요청 중 해설 생성 | 없다 |
| `X-Salt-Client` 헤더 | 보내지 않는다 |
| 해설 읽기 | 종목 패널 API(`BFF-REQ-052`) |

- 해설 스트림 API(`/api/app/ai-coach/explain`, `/explain/stream`)는 지웠고 404다.

## Changelog

- 관련 문서: `SRV-REQ-050` · `BFF-REQ-037` · `BFF-REQ-045` · `BFF-REQ-052` · `FE-REQ-059` · `SRV-REQ-053` · `FE-REQ-064` · 검증 `reports/checklists/BFF-REQ-050.md`
- 이전(2026-11-02 ~ 11-11): FR-1 UA `SALTApp/` 이면 `mobile`, 아니면 `web` 을 `X-Salt-Client` 로 보냄(클라이언트가 보낸 값은 버림), FR-2 `provider` 칸 통과, FR-3 `@repo/core` `ExplainStreamEvent` 에 `provider`. `client-kind.util` 삭제
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-11-11**: `X-Salt-Client` 헤더 은퇴 — 해설이 요청 경로에서 빠져 공급자를 요청마다 고를 일이 없다(배치는 공용 문장 하나 — `SRV-REQ-050` 배치 표지). `client-kind.util` 삭제 — F017 v2 단계 3(`feat/f017-s3-explain-always`)
- **2026-11-03**: S0(`feat/srv-req-043-s0-platform`, 루트 `MONEY-S0-platform-slice.md`) — `proxyAuthRequest` 의 `headers`(BFF 가 정한 것만)에 BFF 가 만든 `traceparent` 가 하나 더 실린다(`BFF-REQ-045` FR-7). 해설 공급자 헤더 동작 무변경
- **2026-11-03**: 커밋 대조 — 걸친 파일 `backend-api.service.ts`: `4bc746f1`(인터셉터) · `cc184c3a`(녹화 주소 · 그림자 상한)
- **2026-11-02**: 작성 — `SRV-REQ-050` 짝
- **2026-11-02**: 완료 — UA 판별은 BFF 유틸(`@repo/core` `isAppWebView` 와 같은 정규식, BFF 는 core 를 import 하지 않는다). FR-3 타입은 `@repo/core/coach` `ExplainProvider` · `message.step.provider`(스트림 시작에 공급자, `SRV-REQ-050` FR-13)
