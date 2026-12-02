# KIS '인포스탁' 모음 원천 슬라이스 — 켜진 매체 덮임률 분모 바로잡기 (2026-12-02)

| 영역 | REQ | 내용 |
|---|---|---|
| 서버 | `SRV-REQ-070` | KIS 제공처 '인포스탁' 을 매체가 아니라 모음 원천으로 — 인포스탁데일리 RSS 에 있는 기사만 그 매체 행, 나머지는 매체 없이 unmatched |
| ops | `OPS-004`(파일만 걸침) | 패널 칸 점검 본문 덮임 줄에 `모음` 몫 · 주입 시험 1 |
| BFF · 프론트 · DB | — | 무변경 |

왜: 본문 덮임(켜진 매체)이 18%로 보였는데 80%가 그 매체 RSS 에 영영 없는 자동 속보였다. 빼면 국내 93% · 전체 90%.
사용자 결정 "베스트케이스로 · 고쳐야지"(2026-12-02 — 서버 변경 허락).

검증 `requirements/reports/checklists/F017-infostock-aggregate-source.md` · 회고 `requirements/reports/retrospects/F017-infostock-aggregate-source.md`.
