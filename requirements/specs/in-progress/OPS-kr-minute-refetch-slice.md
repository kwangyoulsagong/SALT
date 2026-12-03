---
id: OPS-kr-minute-refetch-slice
title: 루트 > 국내 주식 > 5분봉 다시 받기 슬라이스
labels: [슬라이스, 루트]
created: 2026-12-02
revised: 2026-12-03
---

## Summary

국내 5분봉 보정이 원천을 끝까지 받은 종목과 날을 다시 받지 않게 하는 슬라이스를 정의한다.

서버는 끝까지 받은 종목과 날을 받음 표에 적고 다음 회차부터 건너뛴다. 다른 회차의 잠금을 빌려 도는 보정도 바깥 회차 행에 진척을 남겨 수집 모니터가 남은 양을 읽는다.

---

## 범위

| 영역 | 내용 |
|---|---|
| 서버 | 다시 받기 판단 (SRV-REQ-073), 5분봉 보정 (SRV-REQ-176), 빌린 잠금 회차의 진척 (SRV-REQ-066) |
| DB | 받음 표 `kr_minute_day_mark` (DB-REQ-049) |
| BFF, 프론트, 예측 | 바뀌지 않는다 |

- 실 DB 재생에서 첫 마감 회차 뒤 같은 날 회차가 고르는 종목과 날은 61에서 1로, 마감 뒤 하루 KIS 호출은 약 1,290에서 240으로 준다.
- 마이그레이션을 먼저 적용하고 서버를 재기동한다. 반대 순서면 보정 회차가 실패한다.

---

## Changelog

- **2026-12-03**: 새 형식으로 다시 씀. 로컬 DB 마이그레이션은 12-02 에 적용됨
- **2026-12-02**: 처음 작성. 마감 뒤 회차마다 같은 60 종목과 날, 약 231번의 KIS 호출을 다시 받아 한도 초과(SRV-REQ-071)에 보탰다. 검증 `requirements/reports/checklists/OPS-kr-minute-refetch.md`, 회고 `requirements/reports/retrospects/OPS-kr-minute-refetch.md`
