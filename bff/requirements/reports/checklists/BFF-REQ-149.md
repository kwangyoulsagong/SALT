# BFF-REQ-149 체크리스트 — 보유 요약 총액을 못 구했을 때

| 항목 | 결과 | 근거 |
|---|---|---|
| 서버가 총액을 주면 그대로 | 충족 | `portfolio.viewmodel.test.ts` 경계 `1,000,000 → 1,000,000` |
| 보유가 없고 서버가 `0` | 충족 | 경계 `0 → 0`, 실데이터(보유 없는 임시 사용자) `{"items":[],"totalKrw":0,...}` |
| 서버 응답에 총액이 없음 | 충족 | 경계 `undefined → null` · `null → null` · 응답 자체가 비면 `null` |
| BFF가 종목 금액을 더하지 않음 | 충족 | 종목 `currentValue: 500` 이 있어도 총액이 없으면 `null` (같은 경계 표) |
| 홈 투자 카드 | 충족 | `plan.viewmodel.test.ts` — `null` → `-`, `1000` → `1,000원`. 실화면: 서버(4000) 앞에 `/api/portfolio/summary` 의 `totalKrw` 만 빼는 프록시를 두고 이 브랜치 BFF(4011)를 그 뒤에 띄움 → `totalKrw: null` · 카드 `보유 평가 -`(정상 BFF 는 `79,850원`). 1440 셸 홈(홈 응답을 4011 로 보냄) · 390 앱 웹뷰 UA `/m` 홈(`web-mobile` 을 `BFF_INTERNAL_URL=4011` 로 띄움, 서버 렌더) 둘 다 금액 자리 `-` · 손익률 그대로 · 넘침 0 · 콘솔 오류 0. 임시 사용자 · 거래 · 보유 · 프로필 행은 지움 |
| 투자 화면 내 보유 합계 | 충족 | 실화면 1440 `/portfolio`, 임시 사용자 로그인 · 요약 응답만 Playwright `route` 로 바꿈: `합계 -` · `합계 1,234,567 원` · 콘솔 오류 0. 임시 사용자 · 초대 코드는 지움 |
| 테스트가 결함을 잡는가(변이) | 3/4 | scratchpad 사본으로 되돌림. `?? 0` 복귀 → 3건 실패 · 종목 합으로 채움 → 2건 실패 · 카드 `0원` → 1건 실패. `?? null` 은 서버 타입(`number \| null \| undefined`)에서 같은 결과라 살아남는다 |
| main 과 나란히(소비처 전부) | 같음 | 소비처는 `portfolio.controller` · `app-home.service`(`toInvestCard`) 둘. 보유 2종목 임시 사용자로 main BFF(별도 worktree, 4011)와 이 브랜치(4001)의 `/api/app/portfolio/summary` · `/api/app/home` 응답이 같다(투자 카드 `478,850원`). 임시 사용자 · 거래 · 보유 · 프로필 행은 지움 |
| 영역 검증 | 통과 | BFF `tsc` · `npm test` 645 · `npm run build`, `salt-microFe` 전체 `pnpm check-types` · `lint` · `test`, `web-investment` 빌드, 레이어 훅 사후 실행 3파일 |

## 미검증 · 범위 밖

없음. 투자 화면 내 보유 합계는 데스크톱 `/portfolio` 에만 있다 — 390 은 데스크톱 안내가 덮고 모바일 `/m/*` 에는 이 합계가 없다. 모바일에서 총액이 보이는 곳(홈 투자 줄)은 위에서 확인했다
