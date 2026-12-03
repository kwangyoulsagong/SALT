---
id: FE-REQ-128
split_from: FE-REQ-008
area: fe
kind: ARCH
decision: requirements/decisions/ADR-001-microfrontend-replacement.md
title: "공통 > 스트리밍 SSR > 측정 · 판정 구조 정의"
priority: critical
labels: [구조 정의, 공통]
created: 2026-09-09
revised: 2026-12-03
---

## Summary

스트리밍을 쓸지 화면 단위로 판정하는 기준을 정의한다.

첫 블록 페인트와 마지막 블록 완료 시각을 재서 기준을 못 넘으면 한 번에 부르는 방식으로 되돌린다.

---

## Requirements

### 기준

| 항목 | 값 |
|---|---|
| 첫 블록 페인트 p95 | 300ms 이내 |
| 전체 완료 p95 | 1.5s 이내, 전보다 나빠지지 않음 |
| 미달 | 스트리밍을 쓰지 않고 1콜 집계 |
| 판정 단위 | 화면 |
| 기록 | `requirements/reports/checklists/FE-REQ-008.md` |

### 측정 도구

| 항목 | 값 |
|---|---|
| 프로브 | `/streaming-probe` — `STREAMING_PROBE=1` 일 때만, 기본 404 |
| 비교 | `?mode=blocking` 은 한 번에, `?fail=<블록>` 은 한 블록 실패 |
| 스크립트 | `scripts/measure-streaming.mjs` |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-30 ~ 32 (FE-REQ-008 에서 나눔)
