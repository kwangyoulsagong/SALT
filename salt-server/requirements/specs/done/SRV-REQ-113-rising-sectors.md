---
id: SRV-REQ-113
split_from: SRV-REQ-055
feature: F000
area: backend
kind: API
title: "투자 > 검색 모달 > 뜨는 업종 조회 API 정의"
priority: medium
labels: [API 정의, 투자]
created: 2026-11-10
revised: 2026-12-03
source: "`FE-REQ-066` FR-8(2단계 포함) · 곁 칸 · 업종 이동"
---

## Summary

검색 모달 첫 화면의 뜨는 업종 목록 API를 정의한다.

가장 늦은 거래일의 업종을 등락률 높은 순으로 기본 5개 준다.

---

## API Specs

### GET /api/investment/search/rising-sectors

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `limit` | number | X | 1~20, 기본 5 |

#### Response — 200

```json
{
  "success": true,
  "message": "success",
  "data": {
    "asOf": "2026-11-10T06:30:00.000Z",
    "items": [{ "code": "0013", "name": "전기·전자", "changeRate": 2.1, "asOf": "2026-11-10T06:30:00.000Z" }]
  }
}
```

| 필드 | 설명 |
|---|---|
| `asOf` | 줄 값 중 가장 늦은 시각. 비면 `null` |
| `items[]` | `code`, `name`, `changeRate`, `asOf` |

#### Error

| 코드 | 경우 |
|---|---|
| 400 | `limit` 범위 밖 |

---

## API Integration

### 1. 요청 조건

- 사람과 게스트 토큰 모두 허용한다.

### 2. 응답 → 화면 매핑

| 규칙 | 내용 |
|---|---|
| 거래일 | 가장 늦은 거래일 값만. 지난 날에 멈춘 업종은 빠진다 |
| 이름 | 이름이 있는 업종만 |
| 순서 | 등락률 높은 순, 같으면 코드 순 |

### 3. Empty / Error

| 상황 | 결과 |
|---|---|
| 국내 시세 키 꺼짐 | `asOf: null`, `items: []`(404가 아니다) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-055` 첫 파일의 대응 줄 참고
