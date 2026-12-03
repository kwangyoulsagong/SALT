---
id: SRV-REQ-215
split_from: SRV-REQ-051
feature: F016
area: server
kind: FUNC
title: "투자 > 왜 움직였나 > VI · 시장 조치 · 종목 상태 수집 기능 정의"
priority: high
labels: [기능 정의, 투자]
created: 2026-11-06
revised: 2026-12-03
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
---

## Summary

VI 발동, 서킷브레이커, 종목 상태 표시를 모으는 동작을 정의한다.

VI는 매분 시장 전체를 한 번 읽고, 서킷브레이커는 지수 움직임으로 추정한다.

---

## Feature Description

### VI

| 항목 | 동작 |
|---|---|
| 호출 | `FHPST01390000`, 시장 전체. 정규장과 종가 단일가에 매분 |
| 저장 | 발동, 해제 시각, 정적/동적, 발동가, 괴리율, 횟수 |
| 중복 | 같은 종목과 발동 시각은 한 행 |
| 원천 한계 | 최근 30건 한 쪽만 준다 |
| 보관 | 400일 |

### 서킷브레이커 추정

| 조건 | 결과 |
|---|---|
| 지수 값이 60초 이상 같고 전일 대비 -8, -15, -20% 이하 | `kind=circuit_breaker`, `source=inferred` |
| 14:50 뒤의 1, 2단계 | 만들지 않는다 |

- 사이드카는 추정하지 않는다.

### 종목 상태 표시

| 항목 | 값 |
|---|---|
| 원천 필드 | `vi_cls_code`, `ovtm_vi_cls_code`, `invt_caful_yn`, `mang_issu_cls_code`, `sltr_yn`, `short_over_yn` |
| 표시 | `paused`, `vi`, `attention`, `liquidation`, 관리, 단기과열 |
| 마지막 체결 시각 | 값이 멈춘 이유가 있을 때만 응답에 담는다 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: `SRV-REQ-051` 첫 파일의 대응 줄 참고
