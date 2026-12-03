---
id: BFF-REQ-046
feature: F015
area: bff
kind: API
title: "공통 > 홈 > 요약 카드 API 정의 · 연동"
priority: high
labels: [API 정의, API 연동, 공통]
created: 2026-10-30
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-015-shell-onboarding-feature.md
---

## Summary

홈 화면의 요약 API를 정의한다.

도메인마다 카드 한 장을 만들고, 최근 기록과 다가오는 일을 함께 내려준다. 숫자는 서버 값을 보기 좋게 바꾼 것이다.

---

## API Specs

### GET /api/app/home

#### Response — 200

```json
{
  "cards": [{ "domain": "savings", "title": "저축 목표", "primary": { "label": "모은 돈", "value": "1,200,000원" }, "secondary": { "label": "진행 중인 목표", "value": "2개" }, "href": "/goals", "state": "ok", "updatedAt": "2026-12-03T01:00:00.000Z", "note": null, "preview": null, "action": null }],
  "order": ["savings", "household", "invest"],
  "hidden": [],
  "recent": [],
  "upcoming": []
}
```

| 필드 | 설명 |
|---|---|
| `cards[].domain` | `savings` · `household` · `invest` |
| `cards[].state` | `ok` · `empty` · `degraded`. `degraded`는 `primary`, `secondary`가 `null` |
| `cards[].preview` | `trend`(`points`, `caption`) · `bars`(`values`, `caption`) · `progress`(`items[].label` · `ratio` · `value`) 또는 `null` |
| `cards[].action` | 빈 카드의 첫 행동 이름. 그 밖에는 `null` |
| `recent[]` | `domain`, `title`, `category`, `detail`, `amount`, `date`, `href`. 최신순 6건 |
| `upcoming[]` | `domain`, `title`, `detail`, `amount`, `date`, `href`. 가까운 순 5건 |
| `recent` · `upcoming` | 원천을 하나도 못 받으면 `null` |

#### Error

| 코드 | 경우 |
|---|---|
| 401 | 토큰이 없거나 거절 |

---

## API Integration

### 1. 요청 조건

| 호출 | 대기 시간 |
|---|---|
| 카드 하나, 홈 배치 | 800ms |
| 카드 미리보기 | 600ms |
| 최근 기록, 다가오는 일 | 700ms |

- 도메인을 동시에 읽는다.

### 2. 응답 → 화면 매핑

| 카드 | 값 | 둘째 값 | 미리보기 | 비었을 때 |
|---|---|---|---|---|
| 저축 목표 | 모은 돈 | 진행 중인 목표 `n개` | 진행 중 목표 3개의 진척 | `아직 없어요`, `첫 목표 만들기`, `/goals/new` |
| 가계부 | 이번 달 지출 | 예산 남은 금액, 없으면 월말 예상 범위 | 이번 달 날마다 쓴 돈 | `기록이 없어요`, `첫 지출 적기`, `/household/new` |
| 투자 | 보유 평가 | 손익률, 매입가를 숨겼으면 보유 종목 수 | 최근 1개월 보유 평가 흐름 | `기록이 없어요`, `보유 기록하러 가기`, `/portfolio` |

| 상태 | `note` |
|---|---|
| 저축에 미리보기가 없음 | 진척이 가장 큰 목표 `{이름} {n.n}%` |
| 매입가를 숨김 | `오늘 처음 본다면, 지금 값으로 이만큼 담을까요?` |
| 이번 주 적립 계획이 있음 | `이번 주 적립 계획 {금액}` |

- 서버가 보유 평가 합계를 주지 않으면 투자 카드의 금액 자리에 `-`를 보여 준다. `0원`으로 채우지 않는다.
- 투자 카드에 코치 판단은 싣지 않는다.
- 숨긴 도메인은 최근 기록과 다가오는 일에서 뺀다.

### 3. Empty / Error

| 상태 | 결과 |
|---|---|
| 카드 하나 실패나 시간 초과 | 그 카드만 `degraded`, 응답은 200 |
| 미리보기 실패 | `preview: null`, 카드는 그대로 |
| 어느 하나라도 401 | 전체 401 |

---

## Changelog

- **2026-12-03**: 보유 평가 합계가 없으면 투자 카드 금액 자리에 `-` (BFF-REQ-149)
  - 구현: `HOME_CARD_TEXT.invest.totalMissing`
- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~4 · 9 · 12 · 13 BFF-REQ-046 · FR-5 BFF-REQ-125 · FR-14 BFF-REQ-126 · FR-6 BFF-REQ-127 · FR-8 BFF-REQ-128 · FR-7 BFF-REQ-129 · FR-10 · 11 BFF-REQ-130
- **2026-11-26**: 홈 시장 영역 추가, 내 데이터 서비스에 `portfolio` 추가
- **2026-11-20**: 카드 미리보기, 빈 카드 첫 행동, 최근 기록, 다가오는 일 추가
- **2026-11-13**: 개인정보 화면과 사용 기록 API 추가
- **2026-11-12**: 내보내기와 계정 삭제 구현, 지워지는 범위를 BFF가 줌
- **2026-11-06**: 알림 설정, 홈 배치, 처음 시작 설정 구현. 옛 3단계 온보딩 410
- **2026-11-04**: 가계부 카드 추가
- **2026-11-02**: 홈을 카드 배열로 바꾸고 옛 홈 블록 응답 삭제
- 관련 문서: `FEATURE-015`, `ADR-005`, `FE-REQ-055`, `FE-REQ-048`, `SRV-REQ-045`, `SRV-REQ-048`, `BFF-REQ-027`, `BFF-REQ-045`
