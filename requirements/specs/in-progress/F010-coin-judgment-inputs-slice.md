# 코인 판단 입력 셋 슬라이스 — 시세 · 대상 · 심리 (2026-12-02)

| 영역 | REQ | 내용 |
|---|---|---|
| 서버 | `SRV-REQ-067` | 시세 일괄 반영 입력 경계 — 숫자가 아닌 행만 건너뜀(관심 목록 · 보유 평가 두 내부 경로) |
| 서버 | `SRV-REQ-068` | 코인 판단 대상 고정 유니버스 — 거래대금 상위 30 · 일봉 ≥ 60 · UTC 날마다 고정, 관심 · 보유와 합침 |
| 서버 | `SRV-REQ-069` | 코인 시장 심리 매시 계산(판단 대상마다) · 120분보다 오래된 심리는 재료가 아님 |
| BFF · 프론트 · DB | — | 무변경(응답에 `skipped` 칸이 더해질 뿐 · 표 변경 0) |

왜 한 PR 인가: 셋 다 **코인 판단의 입력**이 12월 초에 동시에 끊긴 것이다 — 시세 반영 500(15:06~) · 판단 대상 0(11-20~) · 심리 멈춤(11-16~).
069 의 정기 계산 대상이 068 의 유니버스이고, 067 의 경계가 같은 시세 행을 다룬다. 커밋은 REQ 마다 하나(되돌리기 지점 셋).
사용자 결정 "베스트케이스로 · 고쳐야지"(2026-12-02 — 서버 변경 허락).

설정(서버 `env` 한 곳): `CRYPTO_JUDGMENT_UNIVERSE_TOP_N`(30) · `CRYPTO_JUDGMENT_MIN_DAILY_BARS`(60) · `SENTIMENT_MAX_AGE_MINUTES`(120).

검증 `requirements/reports/checklists/F010-coin-judgment-inputs.md` · 회고 `requirements/reports/retrospects/F010-coin-judgment-inputs.md`.
