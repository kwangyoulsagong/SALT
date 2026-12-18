---
id: OPS-006-04
title: "운영 > 수집 모니터 > 화면 틀 UI 정의"
priority: high
labels: [UI 정의, 운영]
created: 2026-12-02
revised: 2026-12-18
status: done
---

## Summary

수집 모니터 화면의 틀(만드는 법 · 토큰 · 머리 · 격자 · 좁은 화면)을 정의한다.

화면은 SALT 디자인 시스템(`@repo/ui`)으로 짠 React 앱이다. 흰 머리 띠 아래 12열 격자에 위에서부터 요약 띠(괜찮은가) · 지표 칸 넷, 지금 볼 것 · 자동 점검(무엇을), 문제 수집기 수 · KIS 호출(언제부터), 전체 수집기, 과거 데이터 채우기 · 24시간 수집량을 놓는다.

---

## Layout Explanation

### 만드는 법

| 항목 | 값 |
|---|---|
| 소스 | `salt-microFe/apps/ops-monitor` — React 18 · TypeScript · Vite · vanilla-extract, FSD 레이어(`collector` · `filter-collectors` · `collect-overview` · `collector-board` · `collector-detail` · `collect-monitor`) |
| 부품 | `@repo/ui` — `Card` · `Table` · `SegmentedControl` · `SearchField` · `Tooltip` · `Banner` · `EmptyState` · `Sparkline` · `ProgressBar` · `Skeleton` · `Spinner` · `IconButton` · `Logo` · `useFocusTrap` · `useScrollLock`, 아이콘은 디자인 시스템과 같은 아이콘 묶음 |
| 모니터 전용 조각 | 상태 표지 · 24칸 띠 · 상태 분포 막대 · 진행 막대 · 추이 그래프 · 7일 그래프 — 토큰으로만 칠한다 |
| 빌드 | `pnpm --filter ops-monitor build` → `ops/collect-monitor/public/index.html` **한 파일**(JS · CSS 를 안에 넣는다 — 모니터 서버는 `/` 와 `/api/*` 만 내준다) |
| 외부 요청 | 0 — 웹 글꼴 · CDN 없음. 모니터 서버 `/api/*` 만 읽는다 |

### 토큰

| 쓰는 곳 | 디자인 토큰 |
|---|---|
| 바탕 | `colors.background.primary` |
| 패널 | `Card`(흰 면 · `border.light` 1px 선 · 모서리 `radius.xl` · 그림자 없음) |
| 옅은 면(시스템 칸 · 표 머리 · 수집량 타일) | `colors.neutral.50` |
| 글자 1단 · 2단 | `colors.desk.text1` · `colors.desk.text2` |
| 정상 · 지연 · 중단(멈춤) | 면 `colors.status.success` · `warning` · `error`, 표지 글자 `…Dark` · 표지 면 `…Light` |
| 모름 | 회색 `neutral.500` 빗금 |
| 쉼 · 대기 | 회색 `neutral.300`(표지는 회색 면 · `neutral.700` 글자 — 경보처럼 보이지 않게) |
| 끝 | `neutral.600` |
| 진행 · KIS 호출 · 선 그래프 | `colors.brand.primary` |
| 격자선 · 축 | `neutral.100` · `neutral.300` |
| 글꼴 | `fontFamily.base`(시스템 글꼴 한 줄) |

- 진한 상태색은 문제(중단 · 지연 · 멈춤)에만 쓴다. 상태는 늘 **아이콘 모양 + 글자**로 보인다 — 정상 동그라미 체크 · 지연 세모 느낌표 · 중단 팔각 엑스 · 멈춤 팔각 멈춤 · 모름 물음표 · 쉼 달 · 대기 시계 · 진행 재생 · 끝 체크.
- 디자인 시스템에 어두운 판이 없어 밝은 판 하나다.

### 글자

| 단 | 토큰 | 쓰는 곳 |
|---|---|---|
| 24/32 Bold | `deskType.price` | 지표 칸 큰 숫자 |
| 18/24 Bold | `deskType.title` | 화면 이름 · 판정 문장 · 서랍 제목 · 수집량 숫자 |
| 14/20 SB | `deskType.section` | 패널 제목 · 묶음 이름 · 시스템 값 · 자동 점검 값 |
| 13/20 | `deskType.body` | 표 본문 · 이름 · 판정 알약 |
| 12/16 Medium | `deskType.label` | 라벨 · 보조 · 축 · 표 머리 |

- 숫자는 고정폭 숫자. 고정폭 글꼴은 명령 · 경로 · SQL · 로그만.

### 머리

| Property | Value |
|---|---|
| Position | 상단 고정, 흰 바탕 + 아래 1px 선, 높이 60px, 좌우 24px |
| 왼쪽 | 로고 표지 + `수집 모니터` 18/24 Bold, 아래 `SALT 가 시세 · 뉴스 · 예측 데이터를 제때 모으고 있는지 1분마다 확인해요` 12/16 2단(1280 미만 숨김) |
| 판정 알약 | 28px 알약 — 가장 나쁜 상태의 아이콘 + `문제 5개` 또는 `모두 정상`, 면 · 글자는 그 상태의 옅은 면 · 진한 글자(모름만이면 회색). 읽기 전 · 첫 회차 전이면 회색 `읽는 중` |
| 오른쪽 | `12:01 갱신 · 1분마다`(판정이 묵으면 노란 `판정이 멈춤` 알약 — 올리면 이유 · 로그 명령) · 범위 세그먼트 `24시간` `7일` · 찾기 240 × 36px(`수집기 찾기`, 비었을 때 오른쪽 `/` 표지) |

### 격자

| Property | Value |
|---|---|
| Columns | 12열, 사이 12px, 가득 찬 폭, Padding 20px 24px 48px |
| 1줄 | 요약 띠 12열 |
| 2줄 | 지표 칸 넷(같은 폭) |
| 3줄 | 지금 볼 것 8열 · 자동 점검 4열 |
| 4줄 | 문제 수집기 수 8열 · KIS 호출 4열 |
| 5줄 | 전체 수집기 12열 |
| 6줄 | 과거 데이터 채우기 8열 · 24시간 수집량 4열 |
| 7줄 | 바닥 줄 |
| 패널 머리 | 높이 52px, Padding 12px 20px, 아래 1px 선 — 제목 14 SB + `i` 표지(올리거나 포커스하면 한 문장 설명) + 보조 12/16 2단 + 오른쪽 조작 |
| 같은 줄 | 패널은 위 끝을 맞추고 높이는 내용만큼 — 옆 패널에 맞춰 늘려 빈 자리를 만들지 않는다 |

- 첫 판정 전에는 요약 띠 · 지표 칸 넷 · 첫 줄 두 패널 자리에 같은 높이의 회색 자리(`Skeleton`)를 둔다.
- 모니터 서버에 닿지 않거나 판정 응답이 실패하면 격자 맨 위에 노란 안내 띠(`Banner`)를 두고 마지막 판정은 그대로 그린다(OPS-006-05).

### 좁은 화면

| 폭 | 변화 |
|---|---|
| 1280 미만 | 머리 설명 줄 숨김 |
| 1100 미만 | 8열 · 4열 패널은 12열로 쌓임, 지표 칸 2열, 요약 띠의 시스템 칸은 판정 아래 4열 |
| 1024 미만 | 표 `프로세스` 열 숨김 |
| 900 이하 | 머리 갱신 시각 숨김 · 찾기 180px · 시스템 칸 2열 · 표 칸 좌우 여백 8px. 가로 넘침 0(768 실측) |

- 화면 최소 폭 768px. 줄인 움직임 설정이면 서랍 등장 · 묶음 화살표 회전을 끈다. 계속 도는 애니메이션은 없다(로딩 표시 제외).

---

## Changelog

- **2026-12-18**: SALT 디자인 시스템 React 앱으로 다시 만듦 — 상태 분포 도넛 → 판정 문장 + 분포 막대 요약 띠, 시스템 사실을 띠 오른쪽 칸으로, 같은 줄 패널을 내용 높이로(전: 옆 패널 높이로 늘어 빈 자리), 줄 순서를 괜찮은가 → 무엇을 → 언제부터 → 전체 → 과거 데이터로, 상태 표지를 상태마다 다른 아이콘 모양으로, 쉼 · 대기를 회색으로. 판정 · 자료(API)는 그대로
  - 사유: 사용자 "모니터링 디자인도 진짜 실 제품 답게" · "리액트로" · "우리 DS 사용해야하고"
  - 전: 손으로 짠 HTML 한 파일(`public/index.html` 508줄) · 서버가 토큰 원본을 읽어 CSS 변수로 끼움 · 패널 모서리 12 · 최대 폭 1680
  - 구현: `salt-microFe/apps/ops-monitor/**` · `ops/collect-monitor/public/index.html`(빌드 결과) · `salt-microFe/packages/eslint-plugin-fsd/layer-rules.cjs` · `salt-microFe/.claude/rules/layered-architecture.md`(슬라이스 레지스트리)
- **2026-12-07**: 운영 대시보드 격자로 다시 짬 — 상태 분포 도넛 · 지표 칸 · 추이 그래프 · 쉬운 말 제목과 `i` 설명. 색 · 글꼴은 디자인 토큰 원본에서 읽음(전: 규칙 문서 값을 손으로 옮김)
  - 사유: 사용자 "AI 티가 난다 · 쓰기 어렵고 뭔지 모르겠다 · 완전 대시보드 느낌으로 · 도넛 차트 · 디자인 시스템 쓴 거 맞지"
- **2026-12-07**: 어두운 화면을 SALT 데스크톱 판으로 — 영역별 UI 를 나눔
- **2026-12-03**: OPS-006 에서 나눔
