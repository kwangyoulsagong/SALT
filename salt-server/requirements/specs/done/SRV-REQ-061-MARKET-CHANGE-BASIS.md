---
id: SRV-REQ-061
feature: F008
area: backend
kind: FIX
title: "투자 > 시세 > 업비트 등락 기준 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-11-20
revised: 2026-12-03
status: done
source: "FE-REQ-074 검증 2회차에서 찾음"
---

## Summary

업비트 시세 값이 어느 기간의 값인지와 해설에서 쓰는 이름을 정의한다.

등락률과 고가, 저가는 한국 시각 오전 9시에 넘어가는 당일 값이고, 거래대금과 거래량만 24시간 누적이다.

---

## Feature Description

### 값의 기간

| 업비트 값 | 계약 필드 | 기간 |
|---|---|---|
| `signed_change_rate` | `change24h` | 전일 종가 대비 |
| `high_price`, `low_price` | `high24h`, `low24h` | 당일 고저 |
| `acc_trade_price_24h`, `acc_trade_volume_24h` | 거래대금, 거래량 | 24시간 누적 |

- 계약 필드 이름은 바꾸지 않는다.

### 해설에서 쓰는 문구

| 위치 | 문구 |
|---|---|
| 해설 프롬프트 줄 | `전일 대비 변동률` |
| 거래대금 줄 | `24시간 거래대금` |
| AI 입력 공개 | `현재가 · 전일 대비 변동률 · 24시간 거래대금` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1, FR-2, FR-4 이 파일 · FR-3 `SRV-REQ-061-02` · 짝 `FE-REQ-075`
- **2026-11-20**: 신규 · done
