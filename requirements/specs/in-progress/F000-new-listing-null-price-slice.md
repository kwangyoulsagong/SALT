# 신규 상장 null 가격 슬라이스 (2026-12-02)

| 영역 | REQ | 내용 |
|---|---|---|
| BFF | `BFF-REQ-058` | 티커 가드 — 가격 · 등락률이 유한한 수 · 가격 > 0 인 것만 캐시 · 송신 · 봉 · 서버 묶음에 |
| 서버 | `SRV-REQ-067` | 입력 경계 — 한 행이 묶음 전체를 500 으로 만들지 않게(별도 PR) |
| 프론트 | — | 무변경 |

왜: 12-02 15:06 RITUAL 상장 직후 BFF 시세 워커가 5초마다 서버 500(수집 모니터 W1). 거래 전 티커 가격이 null 이었다.
영역별로 나눈 이유: 계약(페이로드 모양)이 바뀌지 않는다(`pr-convention.md` §7).

검증 `requirements/reports/checklists/F000-new-listing-null-price.md` · 회고 `requirements/reports/retrospects/F000-new-listing-null-price.md`.
