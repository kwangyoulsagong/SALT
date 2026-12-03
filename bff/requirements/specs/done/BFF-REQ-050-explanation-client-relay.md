---
id: BFF-REQ-050
area: bff
kind: API
title: "투자 > 해설 > 요청 클라이언트 전달 기능 정의"
priority: medium
labels: [기능 정의, 투자]
created: 2026-11-02
revised: 2026-12-03
source: salt-server/requirements/specs/to-do/SRV-REQ-050-explanation-polish-provider-routing.md
---

## Summary

해설을 읽을 때 요청한 곳(웹, 앱)을 서버에 알리지 않는 동작을 정의한다.

해설은 서버가 미리 만들어 저장한 것을 종목 패널(`BFF-REQ-052`)에서 읽는다. 어느 기기에서 열어도 같은 문장이다.

---

## Feature Description

### 해설 요청

| 항목 | 동작 |
|---|---|
| 요청 클라이언트 구분 | 하지 않는다 |
| `X-Salt-Client` 헤더 | 보내지 않는다 |
| 해설 읽기 | 종목 패널 API(`BFF-REQ-052`) |
| 해설 흘려 받기 | `GET /api/app/ai-coach/explain/stream`(`BFF-REQ-052`) |

- `POST /api/app/ai-coach/explain`과 `POST /api/app/ai-coach/explain/stream`은 없어졌고 404다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3 은 없어진 동작(Changelog). 이 파일
- **2026-11-13**: 해설 스트림을 `GET`으로 다시 둠(`BFF-REQ-052` FR-7)
- **2026-11-11**: `X-Salt-Client` 헤더를 없앰. POST 해설 API 삭제
- **2026-11-03**: BFF가 만든 `traceparent`가 함께 실림(`BFF-REQ-045` FR-7)
- **2026-11-02**: 작성과 완료. 짝: `SRV-REQ-050`. 관련: `BFF-REQ-037` · `FE-REQ-059`
