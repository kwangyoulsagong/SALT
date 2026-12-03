---
id: SLICE-FORECAST-DROP-EXTRA-SYMBOLS
title: "예측 > 설정 > 추가 종목 설정 삭제 슬라이스"
priority: low
labels: [슬라이스, 예측]
created: 2026-11-18
status: done
revised: 2026-12-03
---

## Summary

읽는 곳이 없는 설정을 지우는 슬라이스를 정의한다.

예측 설정 `FORECAST_EXTRA_SYMBOLS` 를 없앤다. 예측 대상은 업비트 원화 마켓 전체 그대로다.

---

## 범위

### 동작

| 항목 | 동작 |
|---|---|
| 삭제 | 설정 항목과 예시 환경 파일의 줄 |
| 유지 | `FORECAST_KR_EVENT_SYMBOLS` |
| 동작 변경 | 없음 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FC-REQ-007 이 파일
- **2026-11-18**: 신규 · done (FC-REQ-024 브랜치에서 함께)
