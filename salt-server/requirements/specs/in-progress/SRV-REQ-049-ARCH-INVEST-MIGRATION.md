---
id: SRV-REQ-049
area: server
kind: ARCH
title: "플랫폼 > 투자 서비스 이전 > portfolio · market · coach 이전과 Express 종료 구조 정의"
labels: [구조 정의, 플랫폼]
priority: medium
created: 2026-10-30
revised: 2026-12-03
source: requirements/decisions/ADR-006-server-msa-kotlin.md
---

## Summary

투자 서비스를 Kotlin 으로 옮기고 Express 를 끝내는 구조를 정의한다.

기능은 더하지 않고 동작 그대로 옮기며, 옮긴 단계의 옛 코드는 바로 지운다. 지금은 밴드 적립만 Kotlin `portfolio` 로 옮겼다.

---

## Requirements

### 공통

- 같은 입력에 같은 JSON 이 나와야 한다. 그림자 실행으로 차이를 본다.
- 단계가 끝나면 옛 코드를 바로 지우고 지운 줄 수를 기록한다.

### portfolio

| 항목 | 내용 |
|---|---|
| 옮김 | 밴드 적립. `/api/plan` 다섯 경로의 응답 키, 순서, 오류 코드가 같다 |
| 남음 | 보유 재계산, 평가, 리스크 레이더 |
| 비교 | 평가금과 평단을 소수점까지 |
| 이벤트 | `TransactionRecorded` 발행 |

### market

| 항목 | 내용 |
|---|---|
| 범위 | 시세, 캔들, 검색, 관심 종목, 종목 뉴스, 휴장일 |
| 수집 | KIS 와 업비트 수집은 별도 프로세스 `market-ingest`. 수집이 죽어도 API 는 응답한다 |
| 호출 제한 | KIS 초당 2건. 재시도는 조회에만 |
| 주문 | 조회만 쓴다. 주문 코드는 없다 |
| 계약 | `DailyCandleClosed` 발행, 내보내기 뷰 (DB-REQ-036) |

### coach

- 유스케이스를 묶음별로 옮긴다.
- 판정 엔진은 같은 입력에 같은 출력인지 백테스트로 전부 비교한다.
- 근거 세 가지 조건, 바뀌지 않는 판정 원장, 소유자 전용 전망, 금지 표현 검사, LLM 비용 상한, 신선도 조건은 그대로 둔다.
- LLM 호출은 `CoachExplainer` 뒤에 두고 금액과 수량은 프롬프트에 넣지 않는다.
- 해설 스트림은 `SseEmitter` 로 옮기고 BFF 중계는 바꾸지 않는다.
- 팁 글의 법적 표현 검사와 코치 말투 검사를 한 모듈로 합친다.

### Express 종료

- `com.salt.server` 를 내리고 Compose 로 띄운다.
- 동면한 경로의 410 응답은 BFF 로 옮긴 뒤 옛 서버에서 지운다.
- `salt-server/src` 는 마지막 전환 1주 뒤에 지운다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~7
- **2026-11-26**: 밴드 적립 이전(S4a). 옛 `src/plan` 과 옛 표 삭제
- **2026-11-06**: coach 아웃박스 표만 먼저 만듦
- **2026-10-30**: 신규
