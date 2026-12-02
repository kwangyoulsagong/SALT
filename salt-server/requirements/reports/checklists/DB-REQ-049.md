# DB-REQ-049 체크리스트 — kr_minute_day_mark

| 항목 | 결과 |
|---|---|
| 마이그레이션 파일 `20261202190000_kr_minute_day_mark` | [x] `CREATE TABLE` 하나 · 기본 키 `(code, trade_date)` |
| 스키마와 일치 | [x] `prisma migrate diff --from-schema-datamodel <main> --to-schema-datamodel <새>` 출력과 같다 |
| `npm run prisma:generate` · `build` | [x] 통과 |
| 읽기 · 쓰기 문장 | [x] `PrismaKrStockStore.minuteDayMarks`(기본 키 범위) · `saveMinuteDayMarks`(unnest 한 문장 `ON CONFLICT` + 창 밖 `DELETE`) — 행마다 쓰기 0(`noParallelRowWrites` 통과) |
| 사람 행 | 아님(user_id 없음) |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 적용(`npx prisma migrate deploy`) · 실 DB `EXPLAIN` | 작업 조건 — DB 쓰기 금지 | 머지 뒤 · 서버 재기동 전 |
| 마이그레이션 적용 | 충족 | 2026-12-02 머지 전 `prisma migrate deploy`(새 표 하나 — 옛 코드는 이 표를 읽지 않아 순서 문제 0). main 트리 `migrate status` up to date |
