---
id: SRV-REQ-121
split_from: SRV-REQ-007
area: srv
kind: ARCH
title: "공통 > 서버 정리 > 동면 경로 API 정의"
priority: high
labels: [API 정의, 공통]
created: 2026-09-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-000-realtime-quote-table-feature.md (A절 FR-1~5, B절 FR-10~14)
---

## Summary

화면이 없는 경로를 끄고 코드와 모델은 남기는 동면 규칙을 정의한다.

동면 경로를 부르면 404가 아니라 410을 받고, 서버는 경로마다 한 번 로그를 남긴다.

---

## API Specs

### 동면 경로

- 메서드와 하위 경로에 상관없이 같은 응답이다.

| 경로 |
|---|
| `/api/missions` |
| `/api/users/points` |
| `/api/users/achievements` |
| `/api/users/dashboard` |
| `/api/dashboard` |
| `/api/feed` |
| `/api/investment-insight/top` |

#### Response — 410

```json
{ "success": false, "code": "ENDPOINT_DORMANT", "revivable": true, "message": "This endpoint is dormant" }
```

#### Error

| 코드 | 경우 |
|---|---|
| 410 `ENDPOINT_DORMANT` | 동면 경로 호출 |

---

## API Integration

### 1. 남기는 것

| 대상 | 상태 |
|---|---|
| `mission`, `feed`, `dashboard` 코드 | 남긴다 |
| 미션, 포인트, 업적, 심리, 고래 모델 | 남긴다 |
| 심리, 대량 체결 조회 | 계속 동작한다 |
| 알림 타입 | 새로 만드는 것은 `signal_update` 하나. 옛 행은 읽는다 |

### 2. 되살리기

- 목록에서 빼고 라우트를 다시 등록한다.
- `dashboard`, `feed`, `insight-ranking` 컨트롤러는 메서드를 묶지 않아 되살리면 500이므로 화살표 함수로 고친다.

### 3. 검증

- 라우트를 다시 등록해 200을 확인하고 되돌린다.

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-007` 첫 파일의 대응 줄 참고
