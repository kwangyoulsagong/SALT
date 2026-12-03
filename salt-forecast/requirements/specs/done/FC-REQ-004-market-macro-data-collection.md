---
id: FC-REQ-004
title: 예측 > 시장 데이터 > 파생, 스테이블코인, 거시 수집 기능 정의
feature: F008
area: forecast
kind: DATA
priority: high
created: 2026-09-23
source: pm/requirements/specs/in-progress/FEATURE-008-forecast-scoring-feature.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

바이낸스 파생, 스테이블코인, FRED 거시 데이터 수집 동작을 정의한다.

매일 배치가 원천별로 새 값을 `forecast.series_point` 등에 쌓는다. 바이낸스 미결제약정은 최근 30일만 주므로 매일 받아야 이력이 남는다.

---

## Feature Description

### 수집 대상

| 원천 | 값 | 범위 |
|---|---|---|
| 바이낸스 선물 | 미결제약정(USD, 1시간) | 업비트 원화와 바이낸스 USDT 무기한에 둘 다 있는 종목 |
| 바이낸스 선물 | 펀딩비 | 2022-09 부터 전체 이력, 이후 증분 |
| 바이낸스 현물 | USDT 일봉 | 김치 프리미엄 분모. 현물 거래 중인 종목만(FC-REQ-030) |
| DefiLlama | 스테이블코인 총 발행량 | `available_at` 은 다음 날 |
| FRED | 금리, 환율, 지수, VIX, CPI 등 9종 | ALFRED 빈티지. `available_at` 은 빈티지 시작 다음 날 |

---

### 공통 호출

| 항목 | 동작 |
|---|---|
| 타임아웃과 재시도 | 429, 5xx 는 다시 부른다 |
| 호출 간격 | pacer 로 조절한다. 바이낸스는 초당 5 요청 |
| 오류 메시지 | 키를 싣지 않는다 |
| 끊긴 실행 | `ok = null` 로 6시간 넘게 남은 실행은 `interrupted` 로 정리한다 |

- 실행: `ops/daily.sh` 의 `ingest_market` 단계.
- 원/달러는 FRED `DEXKOUS` 외에 ECB 환율을 쓴다(FC-REQ-007).

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~6, FR-8 이 파일 · FR-7 FC-REQ-034
- **2026-10-30**: `TRACKED_ASSET_LIMIT` 추가는 배치 설정과 무관
- **2026-10-29**: 매일 배치 연결 확인
- **2026-09-23**: 작성
