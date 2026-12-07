---
id: F010-market-warning-live-stats-slice
title: 루트 > 예측 > 거래 유의 · 주의 라이브 통계 슬라이스
labels: [슬라이스, 예측]
created: 2026-12-07
---

## Summary

업비트 거래 유의 · 주의가 켜진 뒤의 초과수익을 사전등록 `market-warning@1` 그대로 재는 슬라이스를 정의한다.

매일 배치 끝 단계가 쌓아 둔 스냅샷에서 켜짐 사건을 고르고, 켜진 뒤 1 · 7일 초과 로그수익(업비트 원화 동일가중 대비)을 날짜 블록 부트스트랩 CI 와 함께 리포트에 적는다. 사건이 30 미만인 칸은 값 대신 수와 이유를 적고, 통계는 기록만 한다.

---

## 범위

| 영역 | 내용 |
|---|---|
| 예측 | 거래 유의 · 주의 라이브 통계 (FC-REQ-062) · 업비트 봉 길이별 작업 이름 — 일봉 멈춤 결함 (FC-REQ-064) |
| 서버 | 바꾸지 않음 — 서버가 읽는 `v_market_warning` 은 그대로다 |
| BFF · 프론트 | 바꾸지 않음 — 결과는 리포트 파일에만 남고 화면으로 가지 않는다 |

---

## Changelog

- **2026-12-07**: FC-REQ-064 를 같은 슬라이스에 — 062 실데이터 검증에서 찾은 결함(사용자 결정 같은 브랜치)
- **2026-12-07**: 처음 작성 · done. 검증 `requirements/reports/checklists/F010-market-warning-live-stats.md`, 회고 `requirements/reports/retrospects/F010-market-warning-live-stats.md`
