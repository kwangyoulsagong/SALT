---
id: OPS-006-04
title: "운영 > 수집 모니터 > 화면 UI 정의"
priority: high
labels: [UI 정의, 운영]
created: 2026-12-02
revised: 2026-12-03
status: in-progress
---

## Summary

수집 모니터 화면의 UI를 정의한다.

어두운 화면 위에서부터 머리, 판정 띠, 원인 칩, 수집기 표와 오른쪽 패널, 상세를 세로로 배치한다.

---

## Layout Explanation

### 색

| 이름 | 값 |
|---|---|
| 배경 | `#0b0c0e` |
| 패널 | `#181b1f` |
| 선 | `#2c3235` |
| 글자 / 보조 | `#d8d9da` / `#8e9297` |
| 정상, 진행 | `#5794f2` |
| 지연 | `#ff9830` |
| 중단, 멈춤 | `#f2495c` |
| 쉼, 대기 | `#5a5f66` |
| `?` | `#b877d9` |
| 끝 | `#73bf69` |

### 머리

| Property | Value |
|---|---|
| Position | 상단 고정 |
| Padding | 10px 14px |
| 제목 | `수집 모니터` 16px Bold, 보조 `127.0.0.1:4090 · OPS-006` 13px |
| 필터 | 너비 180px, 높이 34px, placeholder `이름 필터`, 옆에 `/` 키 표시 |
| 버튼 | `문제만` 과 `p` 키 표시, 높이 34px |

### 판정 띠

| Property | Value |
|---|---|
| Padding | 12px 16px |
| 배경 | 가장 나쁜 상태 색의 가로 그라데이션 |
| 숫자 | 22px |
| 읽은 시각 | 오른쪽 13px |

### 원인 칩

| Property | Value |
|---|---|
| Typography | 13px |
| Padding | 3px 10px |
| Radius | 999px |
| Gap | 8px |

### 본문

| Property | Value |
|---|---|
| Columns | 왼쪽 남은 폭, 오른쪽 320px |
| Gap / Padding | 12px / 12px |
| 패널 | 1px 선, Radius 4px |
| 표 글자 | 14px, 머리 12px |
| 회차 띠 | 24칸, 168 × 16px, 칸 사이 2px |
| 진행 막대 | 110 × 6px |
| 24시간 양 | 2열, 숫자 22px |

### 상세

| Property | Value |
|---|---|
| Columns | 1.4 : 1 |
| 그래프 높이 | 240px |
| 원문 상자 | 12px 고정폭, 최대 높이 260px |

### 좁은 화면

| 폭 | 변화 |
|---|---|
| 1000px 이하 | 본문과 상세가 한 열 |
| 720px 이하 | `프로세스`, `다음 기대` 열 숨김 |

---

## Changelog

- **2026-12-03**: OPS-006 에서 나눔
  - 관련 번호: FR-9(배치) 이 파일
