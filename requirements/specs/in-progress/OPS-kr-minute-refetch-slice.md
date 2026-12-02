# 국내 5분봉 다시 받기 슬라이스 — 원천을 끝까지 받은 종목·일은 다시 받지 않는다 (2026-12-02)

| 영역 | REQ | 내용 |
|---|---|---|
| 서버 | `SRV-REQ-073` | 받음 표 규칙(`policy/krMinuteRefetch.ts`) · 보정 고르기 · 빌린 락 회차 진척을 바깥 스케줄 행에도 |
| DB | `DB-REQ-049` | 새 표 `kr_minute_day_mark`(마이그레이션 파일 — **미적용**) |
| BFF · 프론트 · 예측 | — | 무변경(경로 · 응답 · 뷰 0) |

왜: 12-02 원장에서 마감 뒤 회차마다 같은 60 종목·일 · 약 231 KIS 호출을 다시 받았고(오늘 53 · 마감 분봉 없는 날 4 · 거래 정지 3), 합류 백필은 15분마다 오늘을 다시.
KIS 한도 초과(`SRV-REQ-071`)에 보태는 헛호출. 사용자 "베스트케이스로 · 결함 다 고치고 다 확인 · 다해줘"(서버 변경 허락).
결과(실 DB 재생): 첫 마감 회차 뒤 같은 날 회차 61 → 1 종목·일 · 마감 뒤 하루 KIS 약 1,290 → 240호출. 수집 모니터 B4 가 읽는 바깥 행 남은 양이 찬다.

적용 순서: `npx prisma migrate deploy` → `ops/salt.sh restart server`(표를 읽으므로 반대 순서면 보정 회차가 실패).

검증 `requirements/reports/checklists/OPS-kr-minute-refetch.md` · 회고 `requirements/reports/retrospects/OPS-kr-minute-refetch.md`.
