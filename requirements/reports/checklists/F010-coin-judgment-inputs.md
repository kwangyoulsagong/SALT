# 코인 판단 입력 셋 체크리스트 (2026-12-02)

| 항목 | 결과 | 근거 |
|---|---|---|
| 서버 전체 | 통과 | `npm run prisma:generate` · `build`(에러 0) · `lint` · `npm test` 2073/2073 · `test:layer-check`(차단 10 · 통과 6) |
| done-checklist §1 가드 | 통과 | `noParallelRowWrites`(심리 저장 한 문장) · `scheduler.test` · `swagger.test`(failOnErrors) — 전부 `npm test` 안 |
| 067 실측 | 충족 | 임시 포트 앱에 RITUAL null 배치 → 200 · `skipped` · 빈 본문 400 |
| 068 실데이터 | 충족 | 유니버스 30종목 19ms · 재료 가격 30/30 |
| 069 실DB · 드라이런 | 충족 | 신선도 경계 정확(9시간 시간대 결함 고침) · EXPLAIN 인덱스 · 30행 계산(저장 가로챔) |
| BFF · 프론트 | 무변경 | 응답 칸 더함만 |
| 스키마 | 변경 0 | Prisma 마이그레이션 없음 |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 운영 서버 반영(500 멈춤 · 원장 코인 행 · 매시 심리) | launchd 재기동 · 운영 DB 쓰기는 이 작업에서 금지 | 머지 뒤 `ops/salt.sh restart server` → 다음 UTC 날 원장 코인 행 · `collector_run` |
| 11-21 ~ 12-02 원장 빈 날 | 원장 불변 · 그날 재료로만 | 닫히지 않음 |
| 수집 모니터에 새 작업 줄 | `ops/` 범위 밖 | `collectors.json` 에 `crypto-sentiment-refresh` 후속 |
| BFF null 거르기 | `bff/**` 다른 작업 | BFF 쪽 |
