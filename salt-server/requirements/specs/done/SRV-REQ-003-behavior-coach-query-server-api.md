---
id: SRV-REQ-003
title: Investment Coach Server > 행동 코치 > 조회 API 정의
priority: medium
labels: [API 정의, 코치]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

행동 코치 조회 API를 정의한다.

로그인한 사용자의 거래에서 잦은 거래, 급하게 판 거래, 따라 산 거래를 요청할 때마다 계산해 경고와 권장 규칙을 함께 내려준다. 결과는 저장하지 않는다.

---

## API Specs

### GET /api/behavior-coach

- 내 거래를 읽어 반복 행동을 찾아 준다.

```
GET /api/behavior-coach
```

- 파라미터는 없다. 로그인 토큰이 필요하다.

#### Response — 200 (`data`)

```json
{
  "status": "active",
  "tags": ["over_trading"],
  "warnings": [
    {
      "id": "…",
      "title": "…",
      "message": "…",
      "severity": 3,
      "confidence": 0.7,
      "payload": { "kind": "over_trading" },
      "factCode": "…",
      "params": {}
    }
  ],
  "recommendedRules": ["…"],
  "evidence": { "transactionCount": 12, "insightCount": 1 }
}
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `status` | `insufficient_data` \| `active` \| `stable` | 거래 부족, 감지 있음, 감지 없음 |
| `tags` | string[] | 감지한 행동 종류. `warnings` 와 같은 순서다 |
| `warnings[].id` | string | 같은 판정은 같은 값이다 |
| `warnings[].title` · `message` | string | 이전 응답과 맞추려고 남긴 문장 |
| `warnings[].severity` | number | 큰 것부터 온다 |
| `warnings[].confidence` | number \| null | 확신도 |
| `warnings[].payload` | object \| null | 판정에 쓴 값. `kind` 를 담는다 |
| `warnings[].factCode` · `params` | string \| null · object | 화면이 문장을 만들 때 쓰는 코드와 값(SRV-REQ-025). 못 읽으면 `null` 과 `{}` |
| `recommendedRules` | string[] | 감지한 종류에 맞춘 권장 규칙 |
| `evidence.transactionCount` | number | 내 거래 수 |
| `evidence.minimumRequired` | number | `insufficient_data` 일 때만 `3` |
| `evidence.insightCount` | number | 그 밖의 상태에서 감지한 수 |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 로그인 토큰이 없거나 틀림 |

---

## API Integration

### 1. 요청 조건

| 항목 | 내용 |
|---|---|
| 대상 거래 | 로그인한 사용자의 거래만 |
| 거래 수 상한 | 판정 기간 안의 거래 최대 200건 |
| 판정 기간 | 세 판정의 기간 중 가장 긴 것 |

### 2. 응답 → 화면 매핑

| 상태 | 화면에 주는 것 |
|---|---|
| `insufficient_data` | `warnings` 는 비어 있고 권장 규칙 두 개를 준다 |
| `active` | 경고를 심각도 순으로 준다 |
| `stable` | 경고 없이 준다 |

- 거래 3건 미만일 때 권장 규칙은 `거래 전 진입가 · 손절가 · 익절 구간을 적어 두면 계획 대비 실행을 비교할 수 있습니다.` 와 `외부 앱에서 주문한 뒤 SALT에 결과를 기록하세요.` 다.

### 3. 조회 동작

- 요청할 때마다 계산한다. 방금 기록한 거래도 바로 반영된다.
- 파는 거래의 현재가와 사는 거래의 최근 최고 종가는 종목 목록으로 한 번씩 읽는다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 이 파일 하나(FR 번호 없음, 저장 제거는 `SRV-REQ-038` FR-13)
- **2026-10-29**: 판정 저장을 없애고 요청 때 계산하는 방식으로 바꿈(`SRV-REQ-038` FR-13)
- **2026-05-25**: 처음 작성
