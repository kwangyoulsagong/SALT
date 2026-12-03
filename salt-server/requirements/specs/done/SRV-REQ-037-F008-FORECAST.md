---
id: SRV-REQ-037
feature: F008
area: server
kind: API
title: "코치 > 주요 사건 API 정의"
priority: high
labels: [API 정의, API 연동, 코치]
created: 2026-09-24
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-intelligence.md
---

## Summary

종목의 다가오는 주요 일정과 과거 반응, 실적 공시 일정을 주는 API를 정의한다.

소유자만 읽을 수 있고, 일정마다 기간별 가격 움직임 분포를 근거가 다 있을 때만 준다.

---

## API Specs

### GET /api/coach/events

- 사건 뒤 과거 가격이 움직인 분포를 준다. 호재, 악재 판정은 없다.

#### Query Parameter

| 이름 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `symbol` | string | O | 1~20자 영문과 숫자 |

#### Response — 200

```json
{
  "symbol": "BTC",
  "events": [
    { "kind": "…", "scope": "…", "region": "…", "eventAt": "…", "announcedAt": "…", "source": "…", "horizons": [] }
  ],
  "earnings": null,
  "label": "주요 사건 (호재 · 악재 판정 아님)",
  "disclaimer": "과거 같은 일정 뒤 가격이 움직인 분포입니다. 이번에도 같다는 뜻이 아니며 투자 판단과 손실 책임은 본인에게 있습니다."
}
```

| 필드 | 설명 |
|---|---|
| `events[]` | 종목 사건이 먼저, 시장 일정이 뒤 |
| `events[].horizons[]` | `horizonDays`, `renderable`, `blockedReason`, 분포 |
| `earnings` | 국내 종목의 다음 실적 공시. 코인과 자료 없음은 null |

#### Error

| 코드 | 경우 |
|---|---|
| 404 | 소유자가 아니다 |

---

## API Integration

### 1. 요청 조건

- `FORECAST_OWNER_EMAILS` 의 소유자만. 아니면 존재를 알리지 않는다(`ADR-003`).

### 2. 응답 → 화면 매핑

| 상황 | `blockedReason` |
|---|---|
| 표본 부족 | `insufficient_sample` |
| 분포 값이 빠짐 | `contract_incomplete` |
| 빗나간 사례 없음 | `failure_cases_missing` |

- 표본, 이번 분포와 평소 분포, 빗나간 때 셋이 다 있어야 분포를 준다.

### 3. 조회 동작

- `forecast` 스키마 뷰만 읽는다.

### 4. Empty / Error

| 상태 | 결과 |
|---|---|
| 계약에 어긋난 행 | 버린다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-2, FR-10 이 파일. FR-11 SRV-REQ-037-02. FR-7, 7a, 12~17 SRV-REQ-037-03. FR-1, 3~6, 8, 9 은퇴
- **2026-11-20**: 업비트 등락 이름표를 전일 대비로(`SRV-REQ-061`)
- **2026-11-18**: 해설 허용 숫자에 도구 사실(`SRV-REQ-059`), 원인 줄 규칙(`SRV-REQ-060`)
- **2026-11-17**: 사건 응답에 `earnings` 추가
- **2026-11-12**: `GET /api/coach/forecast` 삭제. FR-1, 3~6, 9 은퇴
- **2026-11-11**: FR-8 해설 스트림과 FR-16 스위치의 스트림 경로 은퇴(`SRV-REQ-053`)
- **2026-11-10**: 국내 소유자 판정 걷기(`ADR-011`). 전망 계열만 소유자 전용
- **2026-11-02**: FR-12~17 구현
- **2026-09-27**: FR-11 쏠림 신호
- **2026-09-24**: 신규, FR-7a, FR-10
