# FE-REQ-428 회고 — 뉴스 북마크 UI

- 작성: 2026-12-04
- 체크리스트: `salt-microFe/requirements/reports/checklists/FE-REQ-428.md`

## 1. 무엇을 했나

뉴스 줄 · 뉴스 모달에 북마크 버튼을 끼우고(`features/toggle-news-bookmark`), 저장한 뉴스 화면(`/investments/bookmarks`)과 투자 머리 메뉴를 더했다. 스펙에 목록 자리가 없어 사용자가 새 화면을 골랐다.

## 2. 잘 된 것

- **엔티티는 기능을 모른 채 버튼 자리만 연다.** `NewsActionProvider`(엔티티 `lib`)로 위 레이어가 무엇을 그릴지 넘긴다. 뉴스 줄을 쓰는 다섯 곳에 prop 을 흘리지 않았고, 국내 상세 "오늘 소식"처럼 감싸지 않은 곳은 그대로다.
- **시세 화면 첫 로드를 지켰다.** `MarketBoard` 가 엔티티 배럴을 늦게 받는 결정(2026-11-10 153 → 165 kB 회귀)을 알고, 공급자를 표 청크 · 모달 청크 안에 두었다. main 과 나란히 빌드해 `/investments` 163 → 162 kB 를 확인했다.
- **휴대폰 이동 함정을 미리 막았다.** `/investments` prefix 이동이 `/investments/bookmarks` 를 `/m/investments/bookmarks`(종목 "bookmarks" 상세)로 보낼 뻔했다 — 레지스트리 예외와 시험 한 줄.

## 3. 틀렸던 것

- **prettier 를 레포 설정 밖에서 돌려 두 파일 전체가 다시 줄바꿈됐다.** 되돌리고 손으로 다시 적용했다. 이 레포 웹은 prettier 가 아니라 eslint 가 형식을 본다 — 형식 도구를 따로 돌리지 않는다.
- **스펙 버튼 크기(36 이상)를 디자인 시스템 크기(40)로 바꿨다.** 근거는 기존 `IconButton` md 이고 스펙 Changelog 에 적었다.

## 4. Action

- 없음 — 남은 둘(휴대폰 · 1,000건 상한)은 체크리스트 §5 에 닫히는 때와 함께 있다.
