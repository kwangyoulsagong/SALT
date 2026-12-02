# SRV-REQ-067 체크리스트 — 시세 일괄 반영 입력 경계

| 항목 | 결과 | 근거 |
|---|---|---|
| 경계 시험 | 5/5 | `src/shared/presentation/__tests__/livePriceBatch.test.ts`(17칸 표 · 사고 모양 · 400) · `market/presentation/__tests__/livePriceRows.test.ts` · `portfolio/presentation/__tests__/livePriceRows.test.ts` |
| 같은 원인 호출처 | 충족 | `router.post(.../internal/...)` grep — 시세 배열을 받는 경로는 관심 목록 · 보유 평가 둘뿐. 둘 다 같은 경계 |
| 서버 전체 | 통과 | `npm test` 2073 · `lint` · `build` · `prisma:generate` · `test:layer-check` · `swagger.test`(failOnErrors) 포함 |
| 실측 | 충족 | 이 브랜치 앱을 임시 포트로 띄워(워커 없음) RITUAL null 포함 배치 → 관심 목록 200 `{"updated":1,"skipped":["RITUAL"]}` · 보유 200 `skipped:["RITUAL"]` · 빈 본문 400 `VALIDATION_ERROR`. UPDATE 대상 0행(관심 목록 코인 0 · 코인 보유 0) |
| 계약 | 더함만 | 응답에 `skipped` 칸 추가 · 배열 아님은 500 → 400. BFF 무변경 |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 운영 서버에서 500 멈춤 | launchd 재기동은 사용자 몫(이 작업은 재기동 금지) | 머지 뒤 `ops/salt.sh restart server` → 서버 로그에서 `DecimalError` 0 |
| BFF 가 null 을 거르기 | `bff/**` 는 다른 작업이 고친다 | BFF 쪽 작업 |
