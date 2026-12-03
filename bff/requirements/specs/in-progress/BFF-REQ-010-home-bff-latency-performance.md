---
id: BFF-REQ-010
feature: F000
area: bff
kind: PERF
title: "공통 > 기본 화면 > BFF 지연 성능 정의"
priority: medium
labels: [성능 정의, bff]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

기본 화면 API의 응답 시간 목표를 정의한다.

---

## Requirements

### 응답 시간(p95)

| API | 목표 |
|---|---|
| `GET /api/investment/market/overview?limit=100` | 350ms |
| `GET /api/app/watchlist` | 200ms |
| `GET /api/app/news?limit=5` | 150ms |
| `GET /api/app/portfolio/summary` | 250ms |
| `GET /api/app/alerts` | 150ms |
| `POST /api/app/onboarding/invite` | 2.2s |
| 차트(5분봉 30개) | 250ms |
| `market-intelligence` 전달 | 350ms |
| `GET /api/app/search` | 200ms |
| 410 응답 | 5ms |
| BFF가 더하는 시간 | 20ms 이하 |

---

### 조회 규칙

- 새 캐시를 만들지 않는다. 뉴스, 관심 종목, 알림, 검색 결과는 캐시하지 않는다.
- 여러 조회는 병렬로 부르고 서버 호출마다 대기 시간을 둔다.
- 저장 요청은 다시 시도하지 않는다.
- 초대 코드 확인은 호출 제한을 둔다.
- 현재가 보정은 메모리 값 읽기이며 20ms 이내이고, 값이 없어도 서버를 다시 부르지 않는다.

---

### 측정

- 경로별 p95, 410 호출 수(1주), BFF가 더하는 시간, `priceStale` 발생률을 잰다.
- 성능을 고칠 때는 전후 수치를 남긴다.

---

## Changelog

- **2026-12-03**: BFF 린트(BFF-REQ-150)로 시장 개요(로그인 개요 · 코인 한 종목 화면을 서비스로 옮김) 요청 처리 함수의 반환을 한쪽으로 맞춤. 응답 · 상태 코드는 그대로
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-20~23 · FR-30~32 · FR-40 · FR-41 · FR-50~53 · FR-60~63 이 파일 · FR-1~5 · FR-10~15 BFF-REQ-106
- **2026-10-30**: 검색 실측 11~27ms
- **2026-09-21**: 검색 예산 추가, 시세 개요 p95 23.1ms
- **2026-09-09**: 초판. 관련: `BFF-REQ-007`~`009` · `SRV-REQ-011`
- 뉴스 북마크 예산(`isBookmarked` 170ms, 목록과 토글 150ms)은 기능을 만들 때 정한다
