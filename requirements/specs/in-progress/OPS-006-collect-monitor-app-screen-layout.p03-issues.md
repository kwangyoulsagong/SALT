---
id: OPS-006-09
title: "운영 > 수집 모니터 > 지금 볼 것 UI 정의"
priority: high
labels: [UI 정의, 운영]
created: 2026-12-07
revised: 2026-12-07
status: in-progress
---

## Summary

수집 모니터 `지금 볼 것` 패널의 UI를 정의한다.

중단 · 지연 · 모름 수집기를 카드로 나쁜 순으로 깔고, 카드마다 상태 · 이름 · 마지막 데이터 · 기대 시각 · 판정 근거 · 할 일을 보인다.

---

## Layout Explanation

### 패널 머리

| Property | Value |
|---|---|
| 제목 | `지금 볼 것` |
| 보조 | `{n}개 · 나쁜 순` |

### 카드 격자

| Property | Value |
|---|---|
| Columns | 최소 340px 로 채움 |
| Gap | 12px |
| Padding | 16px 20px 20px |

### 카드

| Property | Value |
|---|---|
| Padding | 16px |
| Radius | 10px |
| 바탕 | 옅은 면, 호버 `#F2F4F6` |
| 왼쪽 띠 | 3px — 중단 빨강 · 지연 노랑 · 모름 회색 |
| 줄 사이 | 8px |

#### 머리 줄

| Property | Value |
|---|---|
| 상태 | 알약 24px 높이, Radius 6px, 상태 옅은 면 + 표지 + 글자 12 SB(상태 글자색) |
| 이름 | 14/20 SB |
| 번호 | `F3` 12/16 2단 |

#### 사실 줄

| Property | Value |
|---|---|
| 글자 | 12/16 2단, 값은 SB 1단 |
| 내용 | `마지막 데이터 65분 전` · `기대 11:00 지남` 또는 `다음 11:10`. 데이터가 없으면 `마지막 데이터 없음` |
| Gap | 16px |

#### 판정 근거

| Property | Value |
|---|---|
| 글자 | 13/20 2단, 두 줄 넘으면 말줄임 |
| 내용 | `원인: {공통 원인}` · 판정 설명 |

#### 할 일

| Property | Value |
|---|---|
| 이름 | `할 일` 12/16 2단 |
| 명령 | 고정폭 12/16, 흰 면 + 1px 선, Radius 4px, Padding 2px 6px — `ops/salt.sh sync` |
| 문장 | 본문 글꼴 1단 — `초과율 % — KIS 10분 줄(최근 1시간 합). 연속 실패면 중단` |

### 문제 없음

| 대상 | 표시 |
|---|---|
| 본문 | 정상 표지 + `지금 볼 것이 없어요. 정상 {n}개가 제때 들어오고 있어요.` |

---

## Changelog

- **2026-12-07**: 신규 — 문제 수집기를 표 위 카드로 먼저 보인다(OPS-006-04 에서 나눔)
  - 구현: `ops/collect-monitor/public/index.html`
