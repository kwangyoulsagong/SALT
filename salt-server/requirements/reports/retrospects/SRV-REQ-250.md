# SRV-REQ-250 회고

- 잘된 점: 이유 목록을 도메인 상수 한 곳에 두고 DTO enum 과 응답이 같은 배열을 읽는다 — 목록과 검증이 갈라질 수 없다. 옛 `action` 저장을 깨지 않게 둘 중 하나 규칙으로 넓혔다.
- 개선 필요: 피드백이 `payload` JSON 안에 있어 집계하려면 JSON 조건 조회가 된다(`performance-database.md` §4). 집계가 생기면 열로 올린다.
- Action: 집계 화면 REQ 가 생기면 `verdict` · `reason` 을 열로 올리는 마이그레이션부터 — low
