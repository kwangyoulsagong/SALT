---
id: BFF-REQ-147
split_from: BFF-REQ-052
feature: F017
area: bff
kind: API
title: "투자 > 소식 > 측정 태그 API 연동"
priority: high
labels: [API 정의, API 연동, AI 코치]
created: 2026-11-09
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-017-stock-detail-coach-panel-feature.md
---

## Summary

소식에 붙는 측정 태그를 정의한다.

같은 종류의 소식 뒤에 가격이 어땠는지를 국내 소식, 코인 뉴스, 왜 움직였나 사실에 같은 모양으로 담는다.

---

## API Specs

| 필드(`tag`) | 설명 |
|---|---|
| `eventKind`, `eventKindText` | 소식 종류 |
| `label` | `up_usually` · `down_usually` · `mixed` · `few` |
| `reaction`, `reaction5d` | `days`(1 · 5), `sample`, `upRate`, `mean`, `baseUpRate` |
| `preMove5d` | 소식 전 5일 움직임 |

---

## API Integration

### 1. 응답 → 화면 매핑

| 상태 | 결과 |
|---|---|
| 모르는 `label`, 종류 없음, 1일 반응 없음 | `tag: null`. 소식 행은 보여준다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-6 · 8 · 4 BFF-REQ-052 · FR-2 · 7 BFF-REQ-144 · FR-3 BFF-REQ-145 · FR-0 · 1 BFF-REQ-146 · FR-5 BFF-REQ-147
- **2026-11-14**: 회사 사정을 사실 값(`brief`)으로 바꾸고 `recent` 추가
- **2026-11-13**: 한 장 패널, 해설 스트림, 내 기준 추가(평단 포함). 기간별로 따로 있던 `/scenario` · `/explanation`은 410
- **2026-11-12**: 소식 태그 추가, 코인 뉴스 서버 경로 변경, 주간 변동 범위(`/coach/forecast`) 삭제
- **2026-11-11**: 점검, 해설, 등급, 시나리오 추가. 즉석 해설 삭제
- **2026-11-10**: 판단을 막는 `renderable`을 없애고 꼬리표로 바꿈(`ADR-010`). 마지막 판단, 호가 `pending`, 소식 `scope` 추가
- 관련 문서: `FEATURE-017`, `SRV-REQ-053`, `FE-REQ-063`, `FE-REQ-064`, `BFF-REQ-023`, `BFF-REQ-039`, `BFF-REQ-040`, `BFF-REQ-051`, `BFF-REQ-057`
