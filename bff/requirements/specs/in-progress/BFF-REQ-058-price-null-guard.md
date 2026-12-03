---
id: BFF-REQ-058
feature: F000
area: bff
kind: worker
title: "투자 > 시세 > 빈 값 거르기 기능 정의"
priority: high
created: 2026-12-02
revised: 2026-12-03
status: in-progress
source: "수집 모니터(OPS-006) W1 — 2026-12-02 15:06 부터 BFF 시세 워커가 5초마다 서버 `/investment/internal/update-prices` 500. 서버 짝 `SRV-REQ-067`"
---

## Summary

거래 전인 신규 상장 종목처럼 가격이 빈 시세를 거르는 동작을 정의한다.

가격과 등락률이 유한한 숫자이고 가격이 0보다 클 때만 시세로 쓴다.

## Feature Description

### 받을 때 (FR-1)

| 상황 | 결과 |
|---|---|
| 조건에 맞음 | 저장하고 화면에 보내고 봉을 갱신한다 |
| 조건에 안 맞음 | 셋 다 건너뛴다 |

### 서버로 보낼 때 (FR-2)

- 시세 작업(워커)이 보내기 전에 한 번 더 거른다.
- 보낼 것이 없으면 서버를 부르지 않는다.

### 등락 금액 (FR-3)

- 비어 있으면 `null`이다. 0으로 채우지 않는다.
- 응답 모양은 바뀌지 않는다.

### 남은 확인

- 다시 켠 뒤 작업 로그에 `update-prices` 500이 없는지 확인한다.

## Changelog

- 관련 문서: `SRV-REQ-067` · `OPS-006` W1 · 루트 `F000-new-listing-null-price-slice.md`
- 구현: `services/upbit-ticker.ts` `toCryptoPrice` · `isSendablePrice` · `handlePriceUpdate`
  - 사유: 2026-12-02 거래 전 상장 종목의 빈 가격 때문에 서버 묶음 갱신이 5초마다 500
  - 시험 3개(경계 12), 변이 4/4
- **2026-12-03**: 새 스펙 형식으로 다시 씀. 현재 코드 기준
- **2026-12-02**: 신규(`fix/bff-req-058-price-null-guard`) — 순수 가드 · 워커 거름 · 시험 3(경계 12). 근거: 수집 모니터 W1 · 조사(서버 스택 `PrismaWatchlistRepository.ts:142`). 루트 `F000-new-listing-null-price-slice.md`
