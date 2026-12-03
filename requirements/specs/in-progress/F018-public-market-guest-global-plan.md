---
id: GLOBAL-F018-PUBLIC-MARKET-GUEST
title: "F018 로그인 없이 시세 보기 — 게스트 토큰 · 국내 공개 · 로그인 칸 유리막 전 영역 계획"
priority: high
labels: [F018, server, bff, fe, invest]
created: 2026-11-10
---

## Summary

사용자 요청(2026-11-10) — 시세 · 실시간은 로그인 없이, 브라우저엔 임시 토큰만, 로그인 칸은 유리막. 국내 공개는 KRX 약관을 알린 뒤 결정(비상업 · 본인 키).
**투자 동결 위 사용자 요청**이고 `FEATURE-011` §정책(비회원 · 비소유자 국내 0건)을 뒤집는다(`ADR-011`).

| 읽을 것 | 위치 |
|---|---|
| 결정 | `requirements/decisions/ADR-011-public-market-guest-token.md` |
| 기획서 | `pm/requirements/specs/in-progress/FEATURE-018-public-market-guest.md` |

## REQ 지도

| 영역 | REQ | 몫 |
|---|---|---|
| 서버 | `SRV-REQ-056` | 게스트 발급 · 읽는 사람 판정 · 시장 경로 교체 · 국내 소유자 판정 → 전망만 · 관리 수집 경로 |
| BFF | `BFF-REQ-055` | 쿠키 순서(사람 → 게스트) · 시장 경로 헤더 검사 해제 · 사람 칸 `null` · 게스트 실시간 상한 |
| FE | `FE-REQ-070` | 셸 발급 경로 · 세션 갱신 분기 · 공개 경로 · 시장 훅 조건 · 국내 노출 · `SignInGlass` |
| DB · 예측 · RN | 없음 | 토큰은 상태 0 · 앱 웹뷰는 늘 로그인 |

## 순서

```
서버(SRV-056) → BFF(BFF-055) → FE(FE-070) — 한 브랜치, 영역별 커밋
```

- **done 2026-11-10**(`F018-public-market-guest-slice.md`) — 셋 다 done. BFF 경로는 그대로(정정) · 실화면 중 본 장중 504 는 원인(봉 다시 쓰기 · 예측 트랜잭션 8시간)까지 고침

- 계약 변경이 세 영역에 걸쳐 한 PR(`pr-convention.md` §7 — 계약 변경이 있을 때만 정당)
- 서버는 Express(auth S3b · market S5 전) — 이전을 막는 새 의존 0. 게스트 발급은 S3b 에 identity 로 옮길 것(`msa-services.md` §2)

## 판단 — 리뷰가 볼 곳

1. **게스트 토큰은 사람 경로를 못 지난다** — 코드가 아니라 서명 비밀로(파생 비밀 · `aud`). 경계 표 테스트가 고정
2. **국내 = 코인** — 자산군으로 공개 범위를 가르지 않는다. 소유자 판정은 전망(`ADR-003`)에만 남긴다
3. **AI 는 로그인 뒤** — 왜 움직였나 ①② 는 LLM 0 이라 시장 데이터, ③(단계 D)은 로그인
4. **유리막 아래 실데이터 0** — 흐림은 모양만, 값은 응답에 없다

## 결정

- 2026-11-10
