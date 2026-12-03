---
id: FC-REQ-041
split_from: FC-REQ-027
title: 예측 > 등락 분해 > 설명 품질 주간 리포트 기능 정의
feature: F016
area: forecast
kind: DATA
priority: medium
created: 2026-11-06
source: pm/requirements/specs/in-progress/FEATURE-016-why-moved-decomposition-feature.md
labels: [기능 정의, forecast]
revised: 2026-12-03
---

## Summary

등락 설명의 품질을 주간 리포트로 남기는 동작을 정의한다.

지난 7일의 설명 시도를 모아 `reports/move-explain-<KST 날짜>.md` 를 만든다. 켜기 문턱이 아니라 끄기 판단에 쓰는 운영 모니터링이다.

---

## Feature Description

### 리포트

| 항목 | 내용 |
|---|---|
| 원천 | 뷰 `v_move_explanation_export` |
| 내용 | 게이트 분포, 걸린 사유, 인용 수, 인용 대 넣은 사실 비율, 나빠짐 판정, 사람 표시 양식 |
| 나빠짐 | 시도 10 이상이고 막은 비율 30% 초과 |
| 표시 양식 | 성공 문장 10개를 고르게 뽑는다(난수 없음) |
| 실행 | 매일 배치에서 마지막 성공 6.5일 뒤 |

---

## Changelog

- **2026-12-03**: 대상별로 나눠 다시 씀
  - FR: FR-1~3 이 파일 · FR-4~6 FC-REQ-041
