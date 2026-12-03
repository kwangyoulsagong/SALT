---
id: SLICE-F006-ALERTS-SCREEN
title: 루트 > 알림 > 알림 벨·목록 화면 슬라이스
priority: medium
labels: [슬라이스, 루트]
created: 2026-11-18
status: in-progress
revised: 2026-12-03
---

## Summary

머리 알림 벨과 `/alerts` 목록 화면의 슬라이스를 정의한다.

벨은 모든 앱의 머리에 있고 목록은 셸의 한 화면이다. 서버는 알림을 코드, 인자, 갈 곳 코드로 주고 문장과 경로는 프론트 한 곳이 만든다.

---

## 범위

### 영역

| 영역 | 내용 |
|---|---|
| BFF | 목록(쪽, `nextPage`), 안 읽은 수, 읽음, 모두 읽음. 만드는 경로는 없다 (BFF-REQ-027, BFF-REQ-028, BFF-REQ-007) |
| 프론트 | 벨, 배지, 화면, 빈 상태 (FE-REQ-030), 읽음과 갈 곳 매핑 (FE-REQ-031), 첫 쪽 서버 렌더와 더 보기 (FE-REQ-032) |
| 기획 | FEATURE-006 |

### 동작

| 항목 | 값 |
|---|---|
| 갈 곳 코드 | `invest.symbol`, `invest.coach`, `savings.goals`, `household.board` |
| 경로 매핑 | `@repo/web-shared/config` `alertTargetHref` 한 곳 |
| 벨 위치 | 머리의 프로필 앞 |
| 이름표 | `@repo/core/labels` 한 벌 |
| 읽음 | 낙관적으로 반영하고 `keepalive` 로 보낸다 |
| 배지 다시 부르기 | 문서 이동, 셸 안 이동, 읽음 뒤. 폴링과 포커스 재요청은 없다 |
| 문장이 없는 코드 | 그 줄을 그리지 않는다 |
| 시각 | 서울 기준 날짜와 시각. 상대 시각은 쓰지 않는다 |
| 빈 상태 | `새 알림이 없어요` |

### 제외

| 대상 | 내용 |
|---|---|
| 목표 하나로 바로 가기 | 알림 인자에 목표 id 가 없어 목록으로 간다 |
| 판단 변화의 이전과 지금 행동 이름 | `바뀌었어요` 만 보이고 종목 화면으로 간다 |
| 종목 이름 | 알림 인자는 코드뿐이다 |
| 앱 푸시 | 없다. 휴대폰은 `/m` 웹이다 (ADR-012) |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - 관련 번호: FEATURE-006 FR-7·51~53 · BFF-REQ-027 FR-90~93 · BFF-REQ-028 FR-26·45·48 · FE-REQ-030 FR-80·81·110~113 · FE-REQ-031 FR-72·100~103 · FE-REQ-032 FR-64·65·68 이 파일
- **2026-11-18**: 신규. 빈 상태 문구, 갈 곳 코드, `nextPage` 정정. 로딩 자리표시, 대비, 회색 토큰(`text.tertiary`), 시험 추가. 검증 `requirements/reports/checklists/F006-alerts-screen.md`
