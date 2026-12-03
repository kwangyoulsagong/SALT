# FE-REQ-034 (F004 CHART) — 검증 체크리스트

- REQ: `salt-microFe/requirements/specs/in-progress/FE-REQ-034-coin-chart-ui.md`
- 브랜치: `feat/fe-detail-trading-chart` (base `main` `8a83072`) · 검증일: 2026-09-22
- 상태: **구현 완료 · in-progress 유지** — 판단이 열린 화면과 함께 보는 실데이터 검수 · 첫 페인트 예산이 서버 응답에 걸려 있다(§5)
- 환경: 로컬 서버 4000 · BFF 4001 · web dev 3000, 계정 `watchlist-check@local.test`. 성능은 **프로덕션 빌드**(git worktree + `next start`)

## 1. 요구사항

| FR | 판정 | 위치 · 근거 |
|---|---|---|
| FR-1 캔들 색 · 최소 1px | pass | `engine/drawBase.ts` — 색별로 꼬리 경로 1 · 몸통 경로 1 |
| FR-2 이동평균 5/20/60/120 · 앞부분 NaN | pass | `engine/indicators.ts` 누적합 O(n) · 단위 테스트 |
| FR-3 거래량 창 + 평균(20) | pass | 화면 확인 |
| FR-4 가격축 1·2·2.5·5×10ⁿ · K/M/B | pass | `niceStep` · `formatCompact` 단위 테스트 |
| FR-5 시간축 경계 · 최소 간격 | pass | 일봉 `6/20 · 7월 · 7/10 …` · 분봉 `12:00 · 13:00`. 단위 테스트(연도 경계 · 간격) |
| FR-6 현재가 점선 · 배지 | pass | 화면 확인 |
| FR-7 최고 · 최저 — % 없음 | pass | `117,600,000 (26.09.21)` 형식 |
| FR-8 범위 밖 가격선 = 가장자리 표시 · 캔들 안 납작 | pass · **개정** | 처음엔 오른쪽 위에 그려 최고가 표시와 겹쳤다 → 왼쪽 · 흰 바탕 · 그 줄 수만큼 창을 비움(1440 · 375 실측) |
| FR-9 범위 = 캔들만 | pass | `priceExtent` 단위 테스트 |
| FR-20 십자선 · 두 배지 | pass | 화면 확인 |
| FR-21 드래그 · 경계 | pass | 드래그 뒤 범례 `2026-08-19` · 경계 단위 테스트 |
| FR-22 휠 확대 · 고정점 · 차트 위에서만 | pass | 고정점 단위 테스트 · 휠 5회 페이지 스크롤 0 |
| FR-23 버튼 | pass · **개정** | 캔버스 위 → 범례 줄(좁으면 아래). 캔버스 위에서 최고가 표시를 가렸다 |
| FR-24 터치 | pass · **버그 수정** | 375 가로 스와이프 = 이동(다시 그리기 10~12 · 페이지 스크롤 0) · 세로 = 스크롤 210~504px · 탭 = 고정. **`pointercancel` 을 탭으로 처리해 세로 스크롤 뒤 십자선이 고정되던 것**을 실측으로 찾아 고쳤다 |
| FR-25 키보드 | pass | End `09-22` → ← `09-21` → Shift+← `09-11` → Home `03-07` → Esc `09-22` |
| FR-26 새 봉 따라가기 · 과거면 붙잡기 | pass (코드 · 단위 테스트) | `followAppend`. 과거를 보면서 새 봉이 붙는 순간은 화면으로 못 봤다(5분 대기 필요) |
| FR-27 기간 전환 = 기본 보기 | pass | `resetKey={timeframe}` |
| FR-40 범례 · 등락률 · 이동평균 값 | pass | 부호 문자 `−1.87%` + 색 |
| FR-41 거래량 범례 | pass | `거래량 474 · 평균(20) 991` |
| FR-42 `role=group` · 캔버스 `aria-hidden` | pass | `aria-label` "비트코인 1일 봉 차트. 좌우 화살표로…" |
| FR-43 요약 문장 · `aria-live` 0 | pass · **개정** | 요약은 불러온 전체 구간 기준. 차트 안 `aria-live` 0(페이지에 1건이 잡힌 적이 있는데 재조회 0 — Next 라우트 알림 요소가 전환 때 잠깐 생긴 것) |
| FR-44 문구 `messages.ts` | pass | `TradingChart/messages.ts`(차트 용어 기본값) · 앱 문구는 `entities/market/model/messages.ts` |
| FR-45 이동평균 토글 | pass | `aria-pressed=false` 후 선 안 그림 |
| FR-60 200봉 | pass | 서버 상한 확인(`count=500` → 200) |
| FR-61 KST 파싱 | pass | `TZ=America/New_York` 브라우저 · 노드 둘 다 봉 시각 동일 |
| FR-62 실시간 병합 | pass | 병합 11 단언(뉴욕 · 서울) · 5분봉 15초 틱 57회 → 봉 수 불변 |
| FR-63 프리뷰에도 적용 | pass · **버그 수정** | `/investments` 20초 candle 73건 · 22초 85건 → 프리뷰 시간축 라벨 · 봉 수 변화 0 |
| FR-64 실시간 아님 표시 | pass | 1일 탭 "실시간 아님" |
| FR-80 `lightweight-charts` 제거 | pass | 루트 · `apps/web` · `@repo/ui` 세 `package.json` · lockfile 0건 · import 0건 |
| FR-81 `PreviewChart` 유지 | pass | 패널은 그대로 SVG |

## 2. 성능 예산 (프로덕션 빌드, 1440px)

| 항목 | 예산 | 결과 |
|---|---|---|
| 포인터 이동 1회 스크립트 | ≤ 2ms | 200봉 **0.66ms** (전: SVG 60봉 0.81ms) · 1000봉 0.57ms(storybook `Dense`) |
| 십자선 이동 중 기본 캔버스 다시 그리기 | 0 | **0회**(200회 이동) |
| 드래그 · 휠 중 긴 작업 | 0 | 0 (3회 × 2스토리) |
| 기본 캔버스 다시 그리기 | 200봉 ≤ 4ms · 1000봉 ≤ 8ms | 2.4ms · 4.1ms (작업 시간/회) |
| 실시간 틱 → 다시 그리기 | ≤ 틱 수 | 틱 57 → 54회 |
| 번들 | 상세 지연 청크 +15 KB 이하 · 새 의존성 0 | 상세 전용 9.0 → 16.8 KB(**+7.8**) · 차트 엔진 청크 8.4 KB · 패널 청크 +0.5 KB · 의존성 −1(`lightweight-charts`) |
| 메모리 | 20회 왕복 뒤 캔버스 0 | **0**(힙 6.4 → 8.1MB, 10회 뒤 7.9 — 평탄). Playwright 로 클릭하면 2·4·6개가 남는데 도구가 요소 핸들을 쥔 것이었다(힙 경로 확인) |
| CLS | ≤ 0.01 | 0.001 |
| 응답 → 첫 그리기 | (보조 지표) | p50 88 → **29ms**, p95 337 → **40ms** — `next/dynamic`(Suspense)이 대체 화면을 걷을 때 최대 300ms 를 몰아 기다렸다. 청크를 직접 불러 해결 |

### 레이아웃 비용 기록

포인터 이동당 레이아웃 0.29~0.41ms(전 0.10~0.12ms). **강제 레이아웃(좌표 조회)은 캐시로 없앴고**, 남은 것은
DOM 범례 글자 리플로다 — 범례를 숨기면 0.12ms 로 돌아간다. `contain: layout paint` 는 측정상 이득이 없어 되돌렸다.
범례는 접근성 요구(FR-40 · 42)라 DOM 에 남긴다.

## 3. `canvas.md` 도입 보고

| 항목 | 내용 |
|---|---|
| 도입 전 병목 | SVG `PreviewChart` 60봉: DOM 노드 545 · 포인터 이동마다 React 가 캔들 · 거래량 노드 전체 재조정(스크립트 0.81ms/이동). 200봉이면 노드 ~600 추가 |
| 대안 | SVG 최적화(캔들 레이어 memo) — 십자선만 분리해도 봉 수에 비례하는 초기 · 이동/확대 재조정은 남는다. 외부 라이브러리 — `lightweight-charts` 는 사용처 없이 남아 있었고 제거 대상(요구: 자체 구현) |
| 선택 이유 | 이동 · 확대 · 실시간이 **매 프레임** 전체를 다시 그린다. 캔버스는 봉 수와 무관한 DOM 노드(323)와 O(1) 십자선을 준다 |
| 도입 후 검증 | 마운트/언마운트 20회 · 실시간 15~22초 · 창 크기(ResizeObserver) · 375/1440 · DPR 2 |

## 4. 게이트

| 항목 | 결과 |
|---|---|
| `pnpm check-types` · `pnpm lint` (monorepo 전체, turbo 6 태스크, `--max-warnings 0`) | pass |
| `@repo/ui` vitest unit | 43/43 (차트 엔진 21 추가) |
| `layer-check` 훅을 변경 파일 전부에 내용 실어 실행 · `pnpm test:layer-check` | 차단 0 · 8/5 |
| `next build` web · web-tax (worktree) | pass · `/investments/[symbol]` 133 kB · `/tax` 102 kB |
| `build-storybook` | pass · `TradingChart` 스토리 5(Default · Intraday · WithPriceLines · Empty · Dense) |
| 병합 · KST 파싱 | 일회성 스크립트 11 단언 × 2 시간대 — `apps/web` · `packages/core` 에 러너가 없다 |

## 5. 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 상세 첫 페인트 600ms(`FE-REQ-029` FR-74) | 프론트 몫(응답 → 그리기)은 p95 40ms. **서버 차트 응답이 0.02~2.9초로 요동친다**(봉 수와 무관 — 업비트 호출 간격 조절로 보임). 빠른 회차 차트 표시 ≈0.36초 | 서버 차트 응답 캐시 · 간격 조절 정리(서버 후속, `salt-server` 명시 필요) |
| 과거를 보는 중 새 봉이 붙는 순간 | 5분 기다려야 한다 — 코드 · 단위 테스트만 | 다음 상세 차트 작업 때 1분봉으로 |
| `candleTime` 병합 · 파싱의 상시 테스트 | 앱에 테스트 러너가 없다 | **닫힘(2026-09-22)** — `FE-REQ-035` 가 `@repo/core/market` 으로 옮기고 vitest 11건 |
| 200봉 이전 불러오기 · 주/월/년 봉 | 서버 차트에 `to` · `week` 없음 | 서버 후속. **주봉은 닫힘(2026-10-30, F004 슬라이스 19)** — 남은 것 `to` · 월/년 봉 |
| 핀치 확대 | `pan-y` 와 충돌 — 버튼으로 대체(FR-23) | 필요가 관측되면 |
| 이동평균 프론트 계산(Open Question) | 공통 수용 기준 3 해석 — 표시용 가격 변환으로 봤다 | PM 확인 |
| 판단이 열린 상세 화면 실데이터 | 표본 0 | 판단 유형당 표본 20건 |

## 2026-10-28 — F000 웹 API 에러 정규화 (파일만 걸침)

| 항목 | 결과 |
|---|---|
| `entities/market/ui/MarketDetailChart.tsx` | `spec.period === "minute"` → `ChartPeriod.Minute`. 상세 차트 4xx 가 전역 기본값에서 두 번 더 불리던 것이 멎었다(실측 요청 4 → 2) |
| 검증 | check-types · lint · web · web-tax build · layer-check pass. 재시도 실측은 루트 `requirements/reports/checklists/F000-api-error-normalize.md` §2 |

미검증: 없음 — 판단 · 화면 무변경

## 2026-10-29 REQ 전수 조사

- 머리 정정 블록: 병합 · 파싱 테스트는 일회성이 아니다 — `packages/core/src/market/candleTime.test.ts`(vitest, FE-REQ-035 F

## 2026-10-30 — F004 슬라이스 19 차트 1주 탭

- 주봉 200개 그리기 · 날짜 축(연 · 월 라벨) · 이동평균 4 · 거래량 — 1440 · 390 실화면. FR-64 "실시간 아님" 표시
- 미검증 · 범위 밖: 월 · 년 봉(서버에 없음 — 소비 화면이 생길 때 `SRV-REQ-008` FR-50) · 200봉 이전 과거 이동(서버 `to`, Open Questions)

## 2026-11-02 — MONEY-F1(`FE-REQ-053`) 투자 zone 분리 · 홈 카드

- MONEY-F1(`FE-REQ-053`) 에서 이 REQ 가 걸렸다 — shared 레이어 → `@repo/web-shared`(import 경로 치환)(`20971abf`) · 투자 화면 `apps/web/src` → `packages/domain-invest/src`(내용 무변경) · 투자 zone 조립(`b00b0cea`). 파일 3개(경로 이동 내용 무변경 1 · 수정 2 · 추가 0 · 삭제 0). 계약 · 동작 무변경
- 확인: 모노레포 check-types · lint · test · zone 5 빌드 · layer-check · 훅 사후 실행(바뀐 TS 전부) · 실화면 — `salt-microFe/requirements/reports/checklists/FE-REQ-053.md` §2

## 2026-11-19 FR 대조 정리 (`WEB-perf-req-close-slice.md`, `feat/web-perf-close`)

- 상태: **in-progress → done**. 코드 변경 0 — 문서 정리
- 수용 기준 마지막 줄 충족: 엔진 vitest 21(`packages/ui/src/TradingChart/engine/engine.test.ts`) · 병합 · KST 파싱 vitest 11(`packages/core/src/market/candleTime.test.ts`, `FE-REQ-035` FR-7)
- §5 정리: 첫 페인트 600ms → `FE-REQ-029`(예산 표 · FR-74 수용 기준)로 범위 이동 — 이 REQ 몫 응답 → 그리기 p95 40ms 통과 · 판단이 열린 화면 → v2 로 대체(`ADR-010` v2) ·
  과거 보는 중 새 봉 붙기는 `followAppend` 단위 테스트로 FR-26 pass 유지 · 200봉 이전 · 월/년 봉 · 핀치 · 이동평균 위치는 Open Questions(FR 아님)
- 미충족: 없음

## 2026-11-19 — `FE-REQ-049` 상세 재설계 걸침

- `FE-REQ-049` 상세 재설계가 걸침 — 차트 확대 · 축소 · 되돌리기 버튼 폭 30 → 32(FR-10). 높이 28 은 기간 칩과 한 줄
- 확인: `pnpm check-types` · `lint` · `test` · zone 5 운영 빌드 · 실화면 1920 · 1440 · 1280 · 1024 · 390 앱 UA(임시 소유자 계정) — 본문 `FE-REQ-049` 체크리스트 같은 날 절 · 루트 `requirements/specs/done/F000-detail-redesign-slice.md`
- 미검증: 없음(이 REQ 몫)

## 2026-11-26 `FE-REQ-062` 걸침

- [x] 차트 처음 그리기 드러남 — `TradingChart` 기본 캔버스가 0.9초 동안 그림 칸 오른쪽을 덜 지우며 rAF(실측 첫 1초 그리기 9 → 56 뒤 멈춤 · 십자선은 오버레이만 그대로), `PreviewChart` 는 바깥 `<svg>` `clip-path` 를 넓힘(종목을 바꾸면 다시) — 실화면 1440 15화면 · 390 4화면 · 줄인 모션 — 측정은 `checklists/FE-REQ-062.md`
