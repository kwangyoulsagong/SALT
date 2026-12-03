---
id: SLICE-F011-5E-KR-STATUS-SUPPRESSION
title: "F011 슬라이스 5e — 국내 종목 상태 억제(정리매매 · 거래정지 · 관리종목 · 투자경고/위험)"
priority: high
labels: [F011, slice, forecast, server, db, fe]
created: 2026-10-23
---

## Summary

(2026-10-23) → 다음 후보 셋(FR-8 상폐 평가 · FR-9 상태 억제 · 슬라이스 7) 중 **FR-9** 선택.
FR-8 은 상폐 종목 시세 원천(KRX 스크랩 · 권리 KRX)과 약관 해석이 먼저 정해져야 하고, FR-9 는 서버가 이미 받는 KIS 마스터로 된다.

리서치 권고 10: 정리매매(가격제한 없이 무너짐) · 거래정지(재개 첫 수익률 점프) · 관리종목 · 투자경고/위험(폐지 · 정지 위험)은 과거 변동성으로
만든 범위가 모르는 위험이다 → 그 종목은 범위 대신 상태를 보인다.

| 질문 | 결정 |
|---|---|
| 원천 | 서버 `kr_stock_master`(KIS 마스터, 매일 07:30). 정리매매 칸이 없어 파서 · 컬럼 추가(거래정지 다음 칸, 실파일 3종목 대조) |
| 어디서 판정 | 예측 `kr_daily` 게이트(`domain/kr_status` → `scoring/pooled_gate.with_status`). 서버 · 화면은 사유를 옮기고 그리기만 |
| 과거에도 거나 | **아니다** — 마스터는 지금 상태뿐(이력 없음). 동기화 시각(`synced_at`)을 available_at 으로 보고 그 뒤 3일 안의 as_of 에만 · 백테스트 · 채점은 그대로(채점에서 빼면 아래 꼬리가 좋아 보인다) |
| 겹치면 | 무거운 것 하나 — 정리매매 > 거래정지 > 관리종목 > 투자경고 · 위험. 상태가 표본 · 신선도 사유보다 먼저 |
| 빠진 것 | 상장 60거래일 미만 — 유니버스 `kr-universe@1` 250봉이 이미 예측을 막는다. 투자주의(01) — 권고는 경고부터. 이전상장은 상장일이 새로 찍혀 상장일 규칙이 오판했을 것 |

| 영역 | REQ | 몫 |
|---|---|---|
| 예측 | `salt-forecast/requirements/specs/in-progress/FC-REQ-020-F011-KR-FORECAST-ACCURACY.md` FR-9 | 판정 · 게이트 두 열 |
| 서버 | `SRV-REQ-040` FR-10 · `SRV-REQ-037` | 마스터 정리매매 칸 · 사유 4개 통과 |
| DB | `DB-REQ-033` | `kr_stock_master.is_liquidation`(추가만) |
| 프론트 | `FE-REQ-041` · `FE-REQ-038`(카드 주인) | 문구 4개 |
| 기획 · 결정 | FEATURE-011 슬라이스 표 5e · ADR-003 §8 추가 | — |
| 짝(변경 없음) | `BFF-REQ-040` — 사유 문자열 통과 | Changelog |

## 판단 — 리뷰가 볼 곳

1. **오늘 게이트에만** — 상태 이력이 없는데 백테스트에 지금 상태를 쓰면 미래 정보다. 대신 채점 표본은 그대로 남긴다
2. **상태가 다른 사유를 덮는다** — "표본이 쌓이는 중"보다 "거래정지 중"이 사실에 가깝다. 성적 지표 칸은 지우지 않는다
3. **판정을 예측 쪽에 둔 것** — 서버가 마스터를 직접 보면 더 신선하지만(정지는 장중에도 생긴다) 판정이 두 곳이 된다. 5b 원칙(판정은 한 곳)을 따랐고 최대 하루 늦다

## 배포 순서

상시 서버(launchd)는 작업 트리의 `src` 를 tsx 로 돌린다 — 2026-10-23 13:28 이 브랜치로 재시작해 지금 머지 뒤와 같은 코드다. **작업 트리를 다른 브랜치로 바꾸면 다음 재시작부터 그 코드가 돈다.**
재시작 중 찾은 `server.ts` listen 오류 무시를 같이 고쳤다(`acb66bf`).

## 검증 · 미검증

`requirements/reports/checklists/F011-slice5e-kr-status-suppression.md` · 회고 `requirements/reports/retrospects/F011-slice5e-kr-status-suppression.md`.
