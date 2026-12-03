---
id: FE-REQ-028
feature: F004
area: fe
kind: API
title: "투자 > 코치 리포트 > 조회 API 연동 정의"
priority: critical
labels: [API 연동, 투자]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

코치 리포트 조회의 API 연동을 정의한다.

리포트 화면은 한 번의 요청으로 추천, 위험, 청산 계획, 최근 행동을 받아 보여 준다.

---

## API Specs

### 코치 리포트 조회

- 코치 리포트 화면의 전체 내용을 준다.

`GET /api/app/coach/report`

Response — 200

```json
{ "success": true, "data": { "status": "ok", "generatedAt": "2026-11-26T00:00:00.000Z", "staleHours": 3, "regime": null, "recommendation": null, "risks": [], "exitPlans": [], "behaviorFacts": [], "excluded": [], "disclaimer": "…", "degradedFields": [] } }
```

| 필드 | 타입 | 설명 |
|---|---|---|
| `status` | `ok` \| `unavailable` | 서버 장애 · 계약 어긋남이면 `unavailable` |
| `generatedAt` | string \| null | 만든 시각 |
| `staleHours` | number \| null | 서버 시계 기준 지난 시간 |
| `recommendation` | object \| null | 추천 (타입 정의는 FE-REQ-028-07) |
| `risks`, `exitPlans`, `behaviorFacts` | array | 위험, 청산 계획, 행동 사실 |
| `excluded` | array | 추천에서 빠진 자산군과 이유 |
| `disclaimer` | string | 안내 문구 |
| `degradedFields` | string[] | 못 만든 항목 |

Error

| 코드 | 경우 |
|---|---|
| 401 | 로그인이 풀림 |

---

## API Integration

### 1. 요청 조건

| 항목 | 값 |
|---|---|
| 호출 위치 | 브라우저 |
| 인증 | httpOnly 쿠키. 토큰을 화면 코드나 브라우저 저장소에 두지 않는다 |
| 로그아웃 | 부르지 않고 로그인 안내 |

### 2. 응답 → 화면 매핑

| 응답 | 화면 |
|---|---|
| `status: unavailable` | 리포트를 불러올 수 없다는 상태 |
| `recommendation: null` | 추천 없음 |
| `staleHours` | 그대로 표시, 다시 계산하지 않는다 |

### 3. 조회 동작

| 항목 | 값 |
|---|---|
| 조회 키 | `["coach","report"]` |
| 유지 시간 | 60초 |
| 다시 시도 | 다시 불러 볼 만한 실패만 1회 |

### 4. Empty / Error

| 상황 | 동작 |
|---|---|
| 조회 실패 | 그 영역만 오류. 서버 원문은 보이지 않는다 |

### 5. 배치

| 위치 | 내용 |
|---|---|
| `/coach/report` | 코치 리포트 전체 |

### 6. 검증

- 화면이 여섯 곳을 따로 부르지 않고 리포트 요청 하나만 보낸다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 는 이 파일과 FE-REQ-028-03 · FR-20~27 FE-REQ-028-02 · FR-30~33 FE-REQ-028-06 · FR-40~43 FE-REQ-028-04 · FR-50~52 FE-REQ-028-05 · FR-60~65 각 파일의 Error · FR-70~75 · FR-89 FE-REQ-028-07 · FR-80~85 · FR-87 · FR-88 FE-REQ-028-03 · FR-10~15 · FR-86 · FR-86a FE-REQ-028-08
- **2026-11-26**: 지난 날 해설 조회 추가 (FE-REQ-079)
- **2026-11-17**: 쏠림 · 목표 비중 조회 삭제 (FE-REQ-064)
- **2026-11-13**: 패널 한 번 조회로 합치고 시나리오 · 해설 개별 조회 삭제 (FE-REQ-064, BFF-REQ-052)
- **2026-11-11**: 해설을 스트림 조회로 변경, 사기 전 점검 추가
- **2026-11-10**: 종목 판단을 숨기지 않고 꼬리표로 표시 (FEATURE-017, ADR-010), 국내 데이터 공개 (ADR-011)
- **2026-11-05**: httpOnly 쿠키 로그인 (FE-REQ-013)
- **2026-10-30**: 성향 설정 저장 구현
- **2026-09-23**: 리포트 조회 · 재생성 · 확인 반복 구현
- **2026-09-21**: 패널 · 종목 판단 요구 추가
- **2026-09-09**: 처음 정의
