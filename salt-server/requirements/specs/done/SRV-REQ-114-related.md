---
id: SRV-REQ-114
split_from: SRV-REQ-055
feature: F000
area: backend
kind: API
title: "투자 > 검색 모달 > 관련 종목 조회 API 정의"
priority: medium
labels: [API 정의, 투자]
created: 2026-11-10
revised: 2026-12-03
source: "`FE-REQ-066` FR-8(2단계 포함) · 곁 칸 · 업종 이동"
---

## Summary

검색 결과에서 고른 종목이나 업종의 관련 종목 API를 정의한다.

국내 종목은 같은 업종 3개, 업종은 구성 종목 5개, 코인은 같은 기사에 함께 태그된 코인 3개를 준다.

---

## API Specs

### GET /api/investment/search/related

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `assetType` | `crypto` 또는 `kr_stock` | X | `symbol`과 함께 |
| `symbol` | 영숫자 1~15 | X | 국내는 6자리. 코인은 대문자로 바꾼다 |
| `sector` | 숫자 4자리 | X | 업종 코드 |

- `assetType`+`symbol` 또는 `sector` 중 하나만 보낸다.

#### Response — 200

```json
{
  "success": true,
  "message": "success",
  "data": { "basis": "none", "sector": null, "items": [] }
}
```

| 필드 | 설명 |
|---|---|
| `basis` | `sector`, `co_tagged`, `none` |
| `sector` | `code`, `name`, `changeRate` 또는 `null` |
| `items[]` | `assetType`, `symbol`, `name`, `logoUrl`, `currentPrice`, `changeRate` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | 둘 다 보내거나 둘 다 없음, 형식 오류 |

---

## API Integration

### 1. 응답 → 화면 매핑

| 대상 | 규칙 |
|---|---|
| 국내 종목 | 같은 지수업종(중분류 먼저)의 종목, 자기 제외, 등락률 높은 순 3 |
| 업종 | 구성 종목 5 |
| 코인 | 30일 안 기사에 함께 태그된 코인 3. 많이 함께 나온 순, 시세 표에 없는 태그는 건너뛴다 |

- 국내 제목에는 종목이 하나만 붙어 오므로 국내는 업종으로 묶는다.

### 2. 조회 동작

- 코인 태그 목록은 기사 300건까지 읽는다.

### 3. Empty / Error

| 상황 | 결과 |
|---|---|
| 업종 분류가 없는 종목, 순위에 없는 업종, 국내 키 꺼짐, 함께 태그 없음 | `basis: none`, 빈 목록 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-055` 첫 파일의 대응 줄 참고
