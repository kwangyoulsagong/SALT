# SRV-REQ-255 체크리스트 — 죽은 영문 뉴스 원천 빼기

- REQ: `salt-server/requirements/specs/done/SRV-REQ-255-drop-dead-news-source.md` · 브랜치 `fix/collect-findings-1208` · 2026-12-08
- 상태: **완료**(머지 뒤 뉴스 워커 재기동 확인 1건 남음 — 마지막 행)
- 루트 슬라이스: `requirements/specs/done/OPS-collect-findings-1208-slice.md`

| 행 | 결과 | 근거 |
|---|---|---|
| 원인 | 확인 | 호출 주소가 자리표시 토큰 `auth_token=free` · 응답 403 · `news_articles` 그 출처 0행 |
| 실데이터 | 충족 | 이 브랜치 `EnglishNewsFeed.fetchAllNews()` 실제 호출(tsx, scratchpad 스크립트) → 55건 `{"coindesk":25,"cointelegraph":20,"cryptoslate":10}` · 집계 API 오류 줄 0 |
| main 대조 | 충족 | 떠 있는 뉴스 워커(main 코드로 기동, 손대지 않음)와 나란히 — 오늘 로그 집계 API 403 50번 · 이 브랜치 호출 0 |
| 실패 | 확인 | 남은 RSS 하나가 실패하면 그 원천만 빈 배열(전과 같은 `catch`) — 바꾸지 않음 |
| 로그아웃 | 해당 없음 — 배치 수집, 토큰 · 게스트 경로 없음 |
| 화면 | 해당 없음 — 그 출처 행이 원래 0건이라 뉴스 목록 · 상세가 받는 값이 같다. Swagger `source` 설명만 바뀜 |
| 버그 검증 | 결함 0 | 소비처: `fetchCryptoPanicNews` · 투표 감성 함수는 이 파일 안에서만(grep) · `fetchAllNews` 는 `RssNewsFeed` 하나. 남은 이름: `schema.prisma` 주석 · `newsSource.test.ts`(영문 출처 분류 — 옛 행이 와도 영문) · 2026-09 조사 문서 — 동작 무관이라 둠 |
| 검증 명령 | 통과 | `npm run build` · `lint` · `npm test` 2212 통과 · `test:layer-check` 통과 |
| 레이어 훅 사후 실행 | 통과 | Bash 로 고친 두 파일을 `.claude/hooks/layer-check.mjs` 에 쓰기 입력(JSON 파일)으로 → rc 0. 1회차는 zsh `echo` 가 JSON 안 `\n` 을 풀어 입력이 깨졌고 훅이 파싱 실패로 0 을 돌려 무효였다 — 일부러 넣은 위반(`domain` → `infrastructure`)이 rc 2 로 막히는 것을 먼저 보고 다시 돌림 |
| 머지 뒤 | 남음 | `ops/salt.sh restart news` → 뉴스 로그에 집계 API 403 0 |

## 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 집계 API 되살리기 | 발급 키 · 요금 · 약관 결정 | 사용자 결정 시 |
