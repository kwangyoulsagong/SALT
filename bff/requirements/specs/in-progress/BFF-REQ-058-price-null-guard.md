---
id: BFF-REQ-058
feature: F000
area: bff
kind: worker
title: "시세 null 가드 — 거래 전 신규 상장 티커가 캐시 · 화면 · 서버 묶음에 들어가지 않는다"
priority: high
created: 2026-12-02
status: in-progress
source: "수집 모니터(OPS-006) W1 — 2026-12-02 15:06 부터 BFF 시세 워커가 5초마다 서버 `/investment/internal/update-prices` 500. 사용자 \"베스트케이스로 · 고쳐야지\". 서버 짝 `SRV-REQ-067`"
---

## 목적

업비트는 거래 시작 전 신규 상장 종목(12-02 RITUAL)의 티커 가격 칸을 비워 보낸다. BFF 가 그 값을 거르지 않고 캐시에 넣어
① 5초마다 서버 묶음 갱신 전체가 `Decimal(null)` 로 500 ② 화면 `price_update` · 봉 빌더에 null 가격이 흘렀다.
불변식: **가격 · 등락률이 유한한 수이고 가격 > 0 인 티커만 시세가 된다.** 금액은 계산하지 않는다(거래소 값을 옮기기만).

## FR

| FR | 내용 |
|---|---|
| FR-1 | `src/services/upbit-ticker.ts` `toCryptoPrice`(순수) — 위 불변식을 어기면 null. `handlePriceUpdate` 는 null 이면 캐시 · 송신 · 봉 갱신을 모두 건너뛴다 |
| FR-2 | 시세 워커는 보내기 전에 한 번 더 거른다(`isSendablePrice`) — 캐시에 이미 들어간 값 · 다른 경로. 보낼 것이 0 이면 호출하지 않는다 |
| FR-3 | 등락 금액이 비면 `null` 로 둔다(0 으로 접지 않는다). 응답 · 페이로드 모양은 그대로 |

## 수용 기준

- [x] 경계 표 시험 12(null · undefined · NaN · Infinity · 문자열 · 0 · 음수 · 등락률 null · 시각 없음 / 정상 · 등락 금액 없음 · 등락률 0) · 값 그대로 · 보내기 전 거름
- [x] 변이 4/4 잡음
- [x] `npm run build` · `npm test` 통과
- [ ] 재기동 뒤 워커 로그에 `update-prices 500` 0 (서버 짝 `SRV-REQ-067` 와 함께)

## Changelog

| 날짜 | 변경 |
|---|---|
| 2026-12-02 | 신규(`fix/bff-req-058-price-null-guard`) — 순수 가드 · 워커 거름 · 시험 3(경계 12). 근거: 수집 모니터 W1 · 조사(서버 스택 `PrismaWatchlistRepository.ts:142`). 루트 `F000-new-listing-null-price-slice.md` |
