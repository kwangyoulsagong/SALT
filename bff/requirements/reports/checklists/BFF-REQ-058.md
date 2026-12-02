# BFF-REQ-058 체크리스트 — 시세 null 가드

| 항목 | 결과 | 근거 |
|---|---|---|
| 경계 표 | 12/12 | `src/services/__tests__/upbit-ticker.test.ts` |
| 변이 | 4/4 잡음 | scratchpad 사본 — 가격 검사 · 등락률 검사 · 보내기 전 거름 · 시각 검사를 하나씩 지움 |
| `npm test` | 640/640 | |
| `npm run build` | 통과 | |
| 소비처 | 충족 | 캐시를 읽는 곳 — 시세 워커(`updateDatabase`) · REST `app-watchlist.service`(캐시 읽기) · WS 송신 · 봉 빌더. 모두 가드 뒤 값만 본다 |
| 페이로드 모양 | 그대로 | `price_update` 필드 같음 · `change24hAmount` 는 원래도 거래소 값 |

## 미검증 · 범위 밖

| 항목 | 사유 | 언제 닫히나 |
|---|---|---|
| 운영 실측(500 0) | `bff-worker` 재기동 전 · RITUAL 거래가 시작되면 원인이 저절로 사라져 재현이 어렵다 | 머지 뒤 `ops/salt.sh restart bff-worker` · 다음 신규 상장 때 수집 모니터 W1 |
| 서버 쪽 묶음 격리 | 서버 영역 | `SRV-REQ-067` |
| BFF eslint | 이 영역에 eslint 설정이 없다(기존) | 별도 |
