---
id: SRV-REQ-218
split_from: SRV-REQ-051
feature: F016
area: server
kind: FUNC
title: "투자 > 왜 움직였나 > 조회 API 정의"
priority: high
labels: [API 정의, 투자]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

국내 종목과 코인의 오늘 움직임 이유 API를 정의한다.

등락 분해, 같은 날 사실 목록, 카드를 세울지 여부를 저장된 값으로 준다.

---

## API Specs

### GET /api/market/kr/{code}/why-moved

#### Path Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `code` | 6자리 | O | 국내 종목 |

### GET /api/investment/crypto/{symbol}/why-moved

- 사람과 게스트 토큰을 허용한다.

#### Path Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 코인 심볼 |

#### Response — 200

```json
{
  "date": "2026-11-09",
  "show": false,
  "reasons": [],
  "usualRate": 1.8,
  "split": { "total": 1.2, "market": 0.4, "sector": 0.3, "idio": 0.5, "method": "regression", "marketIndex": "0001", "sectorIndex": "0013", "sectorName": "전기·전자" },
  "facts": [],
  "unavailable": []
}
```

| 필드 | 설명 |
|---|---|
| `show` | 분해가 있고 이유가 있을 때 `true` |
| `reasons` | 카드 이유 |
| `usualRate` | 평소 하루 변동(%) 또는 `null` |
| `split` | 소수 2자리 %p. 지수를 못 읽으면 `null` |
| `facts[]` | `id`, `kind`, `at`, `source`, `title`, `value`, `tag` |
| `unavailable` | 못 읽은 사실 종류 |
| `cause` | 원인, 근거, 결과(`SRV-REQ-053`) |
| `symbol` | 코인 응답에만 |

#### Error

| 코드 | 경우 |
|---|---|
| 404 | 없는 종목 |

---

## API Integration

### 1. 응답 → 화면 매핑

| `kind` | 내용 |
|---|---|
| `news`, `disclosure` | 국내 시황, 공시 |
| `vi` | 최근 VI 하나 |
| `market_action`, `halt`, `warning` | 시장 조치, 정지, 경보 |
| `flow` | 프로그램 순매수(원) |
| `crypto_news`, `crypto_warning` | 그날 09:00(한국) 뒤 코인 기사, 거래소 유의/주의 |

- 사실 `id`는 원천 키로 만들어 같은 날 바뀌지 않는다. 프로그램 매매는 종목과 거래일이다.
- 사실은 시각순 최대 30건이다.
- 코인 경보는 `forecast.v_market_warning`(2일 안)을 쓴다. 거래소 공지는 쓰지 않는다.

### 2. Empty / Error

| 상황 | 결과 |
|---|---|
| 원천 하나 실패 | 그 `kind`만 `unavailable` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-051` 첫 파일의 대응 줄 참고
