# SRV-REQ-073 체크리스트 — 국내 5분봉 다시 받기 · 빌린 락 회차 진척

## 원인 실측 (2026-12-02, 읽기 전용 — `default_transaction_read_only=on` 연결 · 저장소 쓰기 막음)

| 무엇 | 결과 |
|---|---|
| 원장 `kr-minute-bars` 오늘 | 15:14 7 종목·일 304봉(재기동 — 마감 전이라 지난 날만) · 15:40 60 · 4332 · 16:20 60 · 4385 · 17:27 60 · 4385 |
| 원장 `kr-universe-joiners` 오늘 | 15:37 ~ 17:22 9회 · 각 1 종목·일 · 76 ~ 77봉 |
| 원장 `kr-minute-backfill-after-close` 16:20 | rows · remaining NULL(진척이 안쪽 `kr-minute-bars` 행에만) |
| 실제 `SyncKrMinuteBars` 재현(18:00 KST, 유니버스 스냅샷 54) | 61 종목·일 = 오늘 54 + 11-30 4종목(76봉 · 15:15 끝) + 010120 04-08 · 09 · 10(봉 0). 15:14 회차의 7 과 같은 지난 날 |

## FR

| FR | 위치 | 결과 |
|---|---|---|
| FR-1 받음 표 | `prisma/migrations/20261202190000_kr_minute_day_mark` · `PrismaKrStockStore.minuteDayMarks` · `saveMinuteDayMarks`(unnest 한 문장) · `SyncKrMinuteBars` `exhausted` | [x] |
| FR-2 규칙 한 곳 | `market/domain/policy/krMinuteRefetch.ts` · 시험 `domain/__tests__/krMinuteRefetch.test.ts` 허용 8 · 거절 7 · 마감 분 2 | [x] |
| FR-3 건너뜀 수 | 로그 줄 끝 · 원장 메모 · 결과 `settled` | [x] |
| FR-4 회차 안의 회차 | `shared/infrastructure/runLedger.ts` · 시험 `runLedger.test.ts` 3 | [x] |

경계 시험(유스케이스 `syncKrMinuteBars.test.ts` 6): 거래 정지 0봉 한 번 받고 건너뜀 · 오늘 마감 분 있으면 다음 회차 0 · 없으면 다시 · 다시 받아 원천이 더 주면 덮음 ·
DB 가 표보다 적으면 다시 · 최근 종가 봉 없는 날(같은 날 표 = 다시 · 뒤 날 표 = 건너뜀) · 실패 · 쪽 상한 잘림은 적지 않음.
변이: 규칙 4/4(뒤 날 조건 · DB 봉 조건 · 마감 분 무시 · 마감 분 판정 넓힘) · 원장 3/3 — 모두 시험이 잡음(scratchpad 사본으로 되돌림).

## 전후 (실 DB 재생 — 가짜 KIS 가 저장된 5분봉을 1분봉으로 돌려줌, 15:25 버킷 = 15:30 마감 분)

| 회차(12-02 KST) | 전(지금 코드 — 원장) | 후(재생) |
|---|---|---|
| 15:40 첫 마감 회차 | 60 종목·일 · KIS 약 231호출 | 61 종목·일(같다 — 오늘 원천 덮기는 필요) |
| 16:20 큰 백필 · 17:27 재기동 · 20:40 · 22:00 | 회차마다 60 · 약 231호출 | 회차마다 **1** 종목·일(오늘 봉 0 인 유니버스 종목 — 마감 분 없는 같은 날 받기라 다시) · 약 1호출 |
| 합류 백필(15분마다, 마감 뒤 약 34회) | 회차마다 약 4호출 | 첫 회차 뒤 0 |

하루 마감 뒤 KIS 호출(오늘 기준 — 회차 15:40 · 16:20 · 20:40 · 22:00 + 재기동 1 · 합류 34회): 전 약 231 × 5 + 4 × 34 ≈ **1,290** → 후 약 231 + 4 × 1 + 4 ≈ **240**(약 81% 감소).
지난 날 7 종목·일(회차당 약 19호출)은 한 번 더 받고 끝난다.

## 검증

| 검증 | 결과 |
|---|---|
| `npm run prisma:generate` | 통과 |
| `npm run build` | 통과(오류 0) |
| `npm run lint` | 통과 |
| `npm test` | 2,176 / 2,176(`noParallelRowWrites` · `scheduler` · `upsertCreateKeys` · `noBlindCandleRewrite` 포함) |
| `npm run test:layer-check` | 통과(차단 10 · 통과 6) · Bash 로 쓴 파일 훅 사후 실행 exit 0 |
| 마이그레이션 SQL = 스키마 diff | `prisma migrate diff`(main 스키마 → 새 스키마) 출력과 같은 `CREATE TABLE` 하나 |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 실 서버 회차 호출 감소 | 실행 중 서버는 main 코드다(머지 전) | 머지 뒤 재기동, 다음 개장일 16:20 회차 로그 "받음 표로 건너뜀" · `KIS 10분` 호출 수 |
| 원장 바깥 행 남은 양 · 수집 모니터 B4 | 실행 중 서버는 main 코드다(머지 전) | 재기동 뒤 16:20 `kr-minute-backfill-after-close` 행 `remaining` |
| 원천이 0봉을 성공으로 잘못 준 날 | 재현 불가 — KIS 오류는 예외로 온다(실패는 적지 않음) | 의심 사례가 나오면 그 행 지움으로 다시 받음 |
| 독립 재검증 | 충족 | 서버 2176/2176 · 타입 · lint · check-done(브랜치 작업 트리에서 다시 돌림) · 마이그레이션 SQL 확인(`CREATE TABLE` 하나) |

## 2026-12-03 — main 머지 · 새 형식 · 실 DB

- [x] main 머지(#254 스펙 분할) — 옛 스펙 넷의 Changelog 를 나뉜 파일로, 겹친 번호는 main 쪽을 옮김(프로필 `SRV-REQ-248` · 인덱스 `DB-REQ-135`). 머지 뒤 서버 타입 · lint · 테스트 2176/2176 · check-done
- [x] 스펙을 새 형식으로 다시 씀. 빌린 잠금 회차 진척(FR-4)은 `SRV-REQ-066` 본문으로
- [x] 마이그레이션은 12-02 에 로컬 DB 적용됨, 쓰기 · 읽기 · 지우기 문장을 실제 DB 에서 실행(`DB-REQ-049` 체크리스트)
