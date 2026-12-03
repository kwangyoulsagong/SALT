---
id: BFF-REQ-003
title: 행동 코치 > 조회 API 정의 · 연동
priority: medium
labels: [API 정의, API 연동, 투자]
created: 2026-05-25
revised: 2026-12-03
---

## Summary

행동 코치 API의 정의와 연동을 정의한다.

최근 거래에서 찾은 과다 거래, 패닉 셀, 추격 매수를 경고 카드와 추천 규칙으로 돌려준다.

---

## API Specs

### GET /api/app/behavior-coach

- 내 거래 행동 분석을 돌려준다. 로그인이 필요하다.

#### Response — 200

```json
{
  "success": true,
  "data": {
    "status": "active",
    "tags": ["over_trading"],
    "cards": [
      {
        "id": "overtrading:24h",
        "title": "과다 거래 경고",
        "message": "최근 24시간 동안 15회 거래가 감지되었습니다. (기준 12회)",
        "severity": "warning",
        "confidence": 0.75,
        "factCode": "over_trading",
        "params": { "windowHours": 24, "trades": 15, "threshold": 12 }
      }
    ],
    "recommendedRules": ["오늘 거래가 잦았습니다 — 같은 종목 재진입 사이에 간격이 있으면 계획한 거래와 충동 거래를 나눠 볼 수 있습니다."],
    "evidence": { "transactionCount": 15, "insightCount": 1 }
  }
}
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `status` | string | `insufficient_data` · `active` · `stable` |
| `tags` | string[] | `over_trading` · `panic_sell` · `chasing_high` |
| `cards[].id` · `title` · `message` · `confidence` | | 서버 `warnings[]` 값 |
| `cards[].severity` | string | `danger` · `warning` |
| `cards[].factCode` | string \| null | 판정 코드 |
| `cards[].params` | object | 문장에 넣을 수치. 없으면 `{}` |
| `recommendedRules` | string[] | 서버 문장 |
| `evidence` | object | `transactionCount`, 부족할 때 `minimumRequired`, 그 외 `insightCount` |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 토큰이 없다 |

---

## API Integration

### 1. 요청 조건

- 받은 토큰으로 서버 `GET /behavior-coach`를 부른다.

### 2. 응답 → 화면 매핑

| 서버 `warnings[].severity` | 화면 |
|---|---|
| 80 이상 | `danger` |
| 80 미만 | `warning` |

### 3. Empty / Error

| 상태 | 결과 |
|---|---|
| 거래 3건 미만 | `status: insufficient_data`, `cards`는 빈 배열, 기록 습관 규칙 2개 |
| 걸린 패턴 없음 | `status: stable`, 규칙 1개 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: 조회 이 파일
- **2026-05-25**: 최초 작성
