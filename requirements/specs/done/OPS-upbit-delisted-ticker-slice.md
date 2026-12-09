---
id: OPS-upbit-delisted-ticker-slice
title: 루트 > 운영 > 코인 시세 갱신 상장 폐지 멈춤 슬라이스
labels: [슬라이스, 운영]
created: 2026-12-09
---

## Summary

거래소가 코인 하나를 내리자 코인 시세 갱신 전체가 멈췄던 것을 고치는 슬라이스를 정의한다.

서버는 여러 종목 시세 요청에서 거래소가 모르는 종목을 빼고 다시 부르고, 회차 끝에 상장 목록을 다시 맞춘다.

---

## 범위

| 영역 | 내용 |
|---|---|
| 서버 | 거래소가 내린 종목 건너뛰기 (SRV-REQ-258) |
| BFF | 바꾸지 않음 — 실시간 소켓은 모르는 종목을 무시한다 |
| 프론트 | 바꾸지 않음 — 코인 판단의 시세 오래됨 표시가 풀린다 |
| 운영 | 12-09 14:02 ~ 활성 코인 305 시세 멈춤 · `market-price-update` 매분 실패 |

---

## Changelog

- **2026-12-09**: 처음 작성 · done. 검증 `requirements/reports/checklists/OPS-upbit-delisted-ticker.md`, 회고 `requirements/reports/retrospects/OPS-upbit-delisted-ticker.md`
